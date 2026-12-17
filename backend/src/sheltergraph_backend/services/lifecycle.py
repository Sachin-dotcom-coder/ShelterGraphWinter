"""Apply authorized assignment transitions and preserve shelter counters."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.handlers._common import json_response
from sheltergraph_backend.handlers.http import request_id
from sheltergraph_backend.models.operations import UpdateAssignmentInput
from sheltergraph_backend.models.shelters import ShelterRecord
from sheltergraph_backend.runtime import setting
from sheltergraph_backend.services.approval import load_operational
from sheltergraph_backend.services.idempotency import operation
from sheltergraph_backend.services.mutations import MutationStore
from sheltergraph_backend.services.projections import assignment_view
from sheltergraph_backend.transactions.common import Transaction
from sheltergraph_backend.transactions.versioned import replace_versioned


def invalid_transition() -> ApiProblem:
    return ApiProblem(
        409, "INVALID_ASSIGNMENT_TRANSITION", "Refresh the assignment and review its status."
    )


def transition(
    event: dict[str, Any],
    actor: Actor,
    assignment_id: str,
    payload: UpdateAssignmentInput,
) -> dict[str, Any]:
    actor.require_role("RESPONDER", "COORDINATOR")
    attempt = operation(
        event, actor, f"PATCH /assignments/{assignment_id}", payload.model_dump(mode="json")
    )
    store = MutationStore.from_environment()
    if (previous := store.receipts.replay(attempt)) is not None:
        return previous
    revision = store.revision(attempt)
    workspace = actor.workspace_id
    row = load_operational("ASSIGNMENTS_TABLE", workspace, assignment_id)
    if actor.role == "RESPONDER" and (not actor.team_id or row["teamId"] != actor.team_id):
        raise ApiProblem(404, "RESOURCE_NOT_FOUND", "The operational record was not found.")
    if row["version"] != payload.expectedVersion:
        raise ApiProblem(409, "STALE_ASSIGNMENT", "Refresh the assignment before changing it.")
    shelter_row = load_operational("SHELTERS_TABLE", workspace, row["shelterId"])
    shelter = ShelterRecord.model_validate(shelter_row)
    state = row.get("previousStatus") if row["status"] == "NEEDS_REVIEW" else row["status"]
    target = payload.status
    if target == "CANCELLED":
        actor.require_role("COORDINATOR")
        if state != "RESERVED":
            raise invalid_transition()
    else:
        if shelter.status != "OPEN" or row["status"] == "NEEDS_REVIEW":
            raise ApiProblem(
                409, "ASSIGNMENT_REVIEW_REQUIRED", "This commitment needs coordinator review."
            )
        if row["mode"] == "ASSISTED":
            actor.require_role("RESPONDER")
            if not actor.team_id or actor.team_id != row["teamId"]:
                raise ApiProblem(403, "FORBIDDEN", "Only the assigned team may confirm progress.")
            if (target == "PICKED_UP" and state != "RESERVED") or (
                target == "ADMITTED" and state != "PICKED_UP"
            ):
                raise invalid_transition()
        else:
            actor.require_role("COORDINATOR")
            if (
                row["mode"] != "SELF_TRAVEL"
                or row["teamId"] is not None
                or target != "ADMITTED"
                or state != "RESERVED"
            ):
                raise invalid_transition()

    assistance = load_operational("REQUESTS_TABLE", workspace, row["requestId"])
    group = int(row["groupSize"])
    if (
        assistance.get("activeAssignmentId") != assignment_id
        or assistance["status"] != state
        or assistance["groupSize"] != group
        or group < 1
    ):
        raise invalid_transition()
    if row["mode"] == "ASSISTED" and not row.get("teamId"):
        raise invalid_transition()
    txn = Transaction()
    now = datetime.now(UTC)
    timestamp = now.isoformat().replace("+00:00", "Z")
    assignment = replace_versioned(
        txn,
        setting("ASSIGNMENTS_TABLE"),
        workspace,
        row,
        {"status": target, "updatedAt": timestamp},
        guard="#status = :current",
        names={"#status": "status"},
        values={":current": row["status"]},
        remove=("previousStatus",),
    )
    terminal = target in {"ADMITTED", "CANCELLED"}
    replace_versioned(
        txn,
        setting("REQUESTS_TABLE"),
        workspace,
        assistance,
        {"status": target},
        guard="#status = :current AND activeAssignmentId = :assignment",
        names={"#status": "status"},
        values={":current": state, ":assignment": assignment_id},
        remove=("activeAssignmentId",) if terminal else (),
    )
    if terminal:
        if shelter.reserved < group:
            raise invalid_transition()
        replace_versioned(
            txn,
            setting("SHELTERS_TABLE"),
            workspace,
            shelter_row,
            {
                "reserved": shelter.reserved - group,
                "updatedAt": timestamp,
                "available": shelter.available + (group if target == "CANCELLED" else 0),
                "occupied": shelter.occupied + (group if target == "ADMITTED" else 0),
            },
            guard="#reserved >= :group",
            names={"#reserved": "reserved"},
            values={":group": group},
        )
    if row["teamId"]:
        team = load_operational("TEAMS_TABLE", workspace, row["teamId"])
        if team.get("activeAssignmentId") != assignment_id:
            raise invalid_transition()
        if terminal:
            replace_versioned(
                txn,
                setting("TEAMS_TABLE"),
                workspace,
                team,
                {"availability": "OFFLINE" if team["availability"] == "OFFLINE" else "AVAILABLE"},
                guard="activeAssignmentId = :assignment",
                values={":assignment": assignment_id},
                remove=("activeAssignmentId",),
            )
    return store.commit(
        txn,
        attempt,
        revision,
        event_type=f"ASSIGNMENT_{target}",
        entity_id=assignment_id,
        correlation_id=request_id(event),
        response=json_response(200, assignment_view(assignment)),
        now=now,
    )
