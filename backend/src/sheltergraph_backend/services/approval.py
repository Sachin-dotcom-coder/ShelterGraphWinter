"""Validate a proposal and commit one capacity-safe assignment."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.handlers._common import json_response
from sheltergraph_backend.handlers.http import request_id
from sheltergraph_backend.models.operations import ApprovePlanInput
from sheltergraph_backend.models.shelters import ShelterRecord
from sheltergraph_backend.runtime import setting, workspace_repository
from sheltergraph_backend.services.idempotency import operation
from sheltergraph_backend.services.mutations import MutationStore
from sheltergraph_backend.transactions.common import Transaction
from sheltergraph_backend.transactions.versioned import replace_versioned


def load_operational(table: str, workspace: str, entity_id: str) -> dict[str, Any]:
    row = workspace_repository(table, workspace).get(entity_id)
    if row is None:
        raise ApiProblem(404, "RESOURCE_NOT_FOUND", "The operational record was not found.")
    return row


def conflict(message: str) -> ApiProblem:
    return ApiProblem(409, "STALE_PLAN", message)


def approve_plan(
    event: dict[str, Any], actor: Actor, plan_id: str, payload: ApprovePlanInput
) -> dict[str, Any]:
    actor.require_role("COORDINATOR")
    attempt = operation(
        event, actor, f"POST /plans/{plan_id}/approve", payload.model_dump(mode="json")
    )
    store = MutationStore.from_environment()
    if (previous := store.receipts.replay(attempt)) is not None:
        return previous
    workspace = actor.workspace_id
    revision = store.revision(attempt)
    plan = load_operational("PLANS_TABLE", workspace, plan_id)
    if (
        plan["status"] != "PROPOSED"
        or plan["version"] != payload.expectedPlanVersion
        or plan["snapshotVersion"] != payload.snapshotVersion
        or revision != payload.snapshotVersion
    ):
        raise conflict("Generate a fresh plan before approving.")
    candidate_id = payload.assignmentIds[0]
    candidates = [candidate for candidate in plan["assignments"] if candidate["id"] == candidate_id]
    if len(candidates) != 1:
        raise ApiProblem(400, "INVALID_CANDIDATE", "Select a candidate from this plan.")
    candidate = candidates[0]
    request = load_operational("REQUESTS_TABLE", workspace, candidate["requestId"])
    mode = candidate["mode"]
    if request["status"] != "VERIFIED" or request.get("approvedMode") != mode:
        raise conflict("The request is no longer eligible.")
    shelter_row = load_operational("SHELTERS_TABLE", workspace, candidate["shelterId"])
    shelter = ShelterRecord.model_validate(shelter_row)
    group = int(request["groupSize"])
    if (
        group <= 0
        or shelter.status != "OPEN"
        or shelter.available < group
        or not set(request["requirements"]).issubset(shelter.suitability)
    ):
        raise conflict("Shelter capacity or suitability changed.")
    team_id = candidate.get("teamId")
    team = None
    if mode == "ASSISTED" and isinstance(team_id, str) and team_id:
        team = load_operational("TEAMS_TABLE", workspace, team_id)
        if (
            team["availability"] != "AVAILABLE"
            or team.get("activeAssignmentId")
            or team["seats"] < group
        ):
            raise conflict("The responder team is no longer available.")
    elif mode != "SELF_TRAVEL" or team_id is not None:
        raise conflict("The candidate has no eligible transport.")

    txn = Transaction()
    assignment_id = str(uuid4())
    now = datetime.now(UTC)
    timestamp = now.isoformat().replace("+00:00", "Z")
    replace_versioned(
        txn,
        setting("SHELTERS_TABLE"),
        workspace,
        shelter_row,
        {
            "reserved": shelter.reserved + group,
            "available": shelter.available - group,
            "updatedAt": timestamp,
        },
        guard="#status = :open AND #available >= :size",
        names={"#status": "status", "#available": "available"},
        values={":open": "OPEN", ":size": group},
    )
    replace_versioned(
        txn,
        setting("REQUESTS_TABLE"),
        workspace,
        request,
        {"status": "RESERVED", "activeAssignmentId": assignment_id},
        guard="#status = :verified AND attribute_not_exists(activeAssignmentId)",
        names={"#status": "status"},
        values={":verified": "VERIFIED"},
    )
    if team is not None:
        replace_versioned(
            txn,
            setting("TEAMS_TABLE"),
            workspace,
            team,
            {"availability": "BUSY", "activeAssignmentId": assignment_id},
            guard=(
                "#availability = :available AND attribute_not_exists(activeAssignmentId) "
                "AND seats >= :size"
            ),
            names={"#availability": "availability"},
            values={":available": "AVAILABLE", ":size": group},
        )
    txn.create(
        setting("ASSIGNMENTS_TABLE"),
        {"workspaceId": workspace, "id": assignment_id},
        {
            "requestId": request["id"],
            "planId": plan_id,
            "shelterId": shelter.id,
            "teamId": team_id,
            "mode": mode,
            "groupSize": group,
            "status": "RESERVED",
            "version": 1,
            "createdAt": timestamp,
            "updatedAt": timestamp,
        },
    )
    status = "APPROVED" if len(plan["assignments"]) == 1 else "PARTIALLY_APPROVED"
    replace_versioned(
        txn,
        setting("PLANS_TABLE"),
        workspace,
        plan,
        {"status": status},
        guard="#status = :proposed AND snapshotVersion = :snapshot",
        names={"#status": "status"},
        values={":proposed": "PROPOSED", ":snapshot": revision},
    )
    return store.commit(
        txn,
        attempt,
        revision,
        event_type="SHELTER_RESERVED",
        entity_id=assignment_id,
        correlation_id=request_id(event),
        now=now,
        response=json_response(
            200,
            {
                "planId": plan_id,
                "planVersion": payload.expectedPlanVersion + 1,
                "status": status,
                "committedAssignmentIds": [assignment_id],
                "workspaceRevision": revision + 1,
            },
        ),
    )
