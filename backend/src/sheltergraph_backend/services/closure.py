"""Close a shelter and preserve the commitments affected by the closure."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.handlers._common import json_response
from sheltergraph_backend.handlers.http import request_id
from sheltergraph_backend.models.operations import CloseShelterInput
from sheltergraph_backend.runtime import setting, workspace_repository
from sheltergraph_backend.services.approval import load_operational
from sheltergraph_backend.services.assignments import ACTIVE
from sheltergraph_backend.services.idempotency import operation
from sheltergraph_backend.services.mutations import MutationStore
from sheltergraph_backend.services.snapshot import read_workspace
from sheltergraph_backend.transactions.common import Transaction
from sheltergraph_backend.transactions.versioned import replace_versioned


def close_shelter(
    event: dict[str, Any],
    actor: Actor,
    shelter_id: str,
    payload: CloseShelterInput,
) -> dict[str, Any]:
    actor.require_role("COORDINATOR")
    attempt = operation(
        event, actor, f"POST /shelters/{shelter_id}/closure", payload.model_dump(mode="json")
    )
    store = MutationStore.from_environment()
    if (previous := store.receipts.replay(attempt)) is not None:
        return previous
    workspace = actor.workspace_id
    revision = store.revision(attempt)
    shelter = load_operational("SHELTERS_TABLE", workspace, shelter_id)
    if shelter["status"] != "OPEN" or shelter["version"] != payload.expectedVersion:
        raise ApiProblem(409, "STALE_SHELTER", "Refresh the shelter before closing it.")
    affected = [
        row
        for row in read_workspace(
            workspace_repository("ASSIGNMENTS_TABLE", workspace), max_records=2000
        )
        if row["shelterId"] == shelter_id and row["status"] in ACTIVE
    ]
    txn = Transaction()
    now = datetime.now(UTC)
    timestamp = now.isoformat().replace("+00:00", "Z")
    closed = replace_versioned(
        txn,
        setting("SHELTERS_TABLE"),
        workspace,
        shelter,
        {"status": "CLOSED", "updatedAt": timestamp},
        guard="#status = :open",
        names={"#status": "status"},
        values={":open": "OPEN"},
    )
    pending_flags = [row for row in affected if row["status"] != "NEEDS_REVIEW"]
    # Four slots are used by closure, revision, receipt and audit. Larger cases
    # derive review status from the authoritative shelter on each visible read.
    if len(pending_flags) <= 96:
        for row in pending_flags:
            replace_versioned(
                txn,
                setting("ASSIGNMENTS_TABLE"),
                workspace,
                row,
                {"status": "NEEDS_REVIEW", "previousStatus": row["status"], "updatedAt": timestamp},
                guard="#status = :status",
                names={"#status": "status"},
                values={":status": row["status"]},
            )
    return store.commit(
        txn,
        attempt,
        revision,
        event_type="SHELTER_CLOSED",
        entity_id=shelter_id,
        correlation_id=request_id(event),
        response=json_response(
            200,
            {
                "shelterId": shelter_id,
                "status": "CLOSED",
                "version": closed["version"],
                "workspaceRevision": revision + 1,
                "affectedAssignmentIds": [row["id"] for row in affected],
            },
        ),
        now=now,
    )
