"""Community request intake, role-aware reads and coordinator verification."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.handlers._common import json_response
from sheltergraph_backend.handlers.http import request_id
from sheltergraph_backend.models.requests import RequestInput, SelfRequestInput, VerifyRequestInput
from sheltergraph_backend.repositories.serialization import serialize_item
from sheltergraph_backend.runtime import setting, workspace_repository
from sheltergraph_backend.services.idempotency import operation
from sheltergraph_backend.services.location_privacy import coarse_coordinates, private_pickup
from sheltergraph_backend.services.mutations import MutationStore
from sheltergraph_backend.services.request_limits import add_intake_limit
from sheltergraph_backend.transactions.common import Transaction


def status_view(row: dict[str, Any], *, staff: bool = False) -> dict[str, Any]:
    fields = ("id", "source", "requirements", "status", "createdAt")
    result = {field: row[field] for field in fields}
    result.update(groupSize=int(row["groupSize"]), version=int(row["version"]))
    if staff and "urgency" in row:
        result["urgency"] = int(row["urgency"])
    if "approvedMode" in row:
        result["approvedMode"] = row["approvedMode"]
    return result


def create_request(event: dict[str, Any], actor: Actor, payload: RequestInput) -> dict[str, Any]:
    actor.require_role("COMMUNITY")
    attempt = operation(
        event, actor, "POST /requests", payload.model_dump(mode="json", exclude_none=True)
    )
    store = MutationStore.from_environment()
    if (previous := store.receipts.replay(attempt)) is not None:
        return previous
    revision = store.revision(attempt)
    now = datetime.now(UTC)
    entity_id = str(uuid4())
    pickup = payload.pickup if isinstance(payload, SelfRequestInput) else None
    row = {
        "id": entity_id,
        "workspaceId": actor.workspace_id,
        "createdBy": actor.id,
        "source": payload.source,
        "groupSize": payload.groupSize,
        "requirements": payload.requirements,
        "coarseCoordinates": coarse_coordinates(
            pickup.preciseCoordinates if pickup is not None else payload.coarseCoordinates
        ),
        "status": "PENDING_VERIFICATION",
        "version": 1,
        "createdAt": now.isoformat().replace("+00:00", "Z"),
    }
    if isinstance(payload, SelfRequestInput) and payload.transportPreference:
        row["transportPreference"] = payload.transportPreference
    txn = Transaction()
    txn.create(setting("REQUESTS_TABLE"), {"workspaceId": actor.workspace_id, "id": entity_id}, row)
    if pickup is not None:
        txn.create(
            setting("PRIVATE_PICKUPS_TABLE"),
            {"workspaceId": actor.workspace_id, "requestId": entity_id},
            private_pickup(pickup, now),
        )
    quota_index = add_intake_limit(txn, setting("REQUEST_LIMITS_TABLE"), actor, now)
    return store.commit(
        txn,
        attempt,
        revision,
        event_type="REQUEST_CREATED",
        entity_id=entity_id,
        correlation_id=request_id(event),
        response=json_response(201, status_view(row)),
        now=now,
        conditional_problems={
            quota_index: ApiProblem(
                429,
                "REQUEST_RATE_LIMIT",
                "Too many requests. Try again in a minute.",
                retryable=True,
            )
        },
    )


def _request(actor: Actor, entity_id: str) -> dict[str, Any]:
    row = workspace_repository("REQUESTS_TABLE", actor.workspace_id).get(entity_id)
    if row is None:
        raise ApiProblem(404, "REQUEST_NOT_FOUND", "Request not found.")
    return row


def _assigned(actor: Actor, entity_id: str) -> bool:
    if actor.role != "RESPONDER" or not actor.team_id:
        return False
    team = workspace_repository("TEAMS_TABLE", actor.workspace_id).get(actor.team_id)
    assignment_id = team.get("activeAssignmentId") if team else None
    if not assignment_id:
        return False
    assignment = workspace_repository("ASSIGNMENTS_TABLE", actor.workspace_id).get(assignment_id)
    return bool(
        assignment
        and assignment["requestId"] == entity_id
        and assignment["teamId"] == actor.team_id
        and assignment["status"] in {"RESERVED", "PICKED_UP", "NEEDS_REVIEW"}
    )


def get_request(actor: Actor, entity_id: str) -> dict[str, Any]:
    row = _request(actor, entity_id)
    staff = actor.role == "COORDINATOR" or _assigned(actor, entity_id)
    if row["createdBy"] != actor.id and not staff:
        raise ApiProblem(404, "REQUEST_NOT_FOUND", "Request not found.")
    return json_response(200, status_view(row, staff=staff))


def verify_request(
    event: dict[str, Any],
    actor: Actor,
    entity_id: str,
    payload: VerifyRequestInput,
) -> dict[str, Any]:
    actor.require_role("COORDINATOR")
    attempt = operation(
        event, actor, f"POST /requests/{entity_id}/verify", payload.model_dump(mode="json")
    )
    store = MutationStore.from_environment()
    if (previous := store.receipts.replay(attempt)) is not None:
        return previous
    revision = store.revision(attempt)
    row = _request(actor, entity_id)
    if row["status"] != "PENDING_VERIFICATION" or row["version"] != payload.expectedVersion:
        raise ApiProblem(409, "STALE_REQUEST", "Refresh the request before verifying it.")
    if payload.approvedMode == "SELF_TRAVEL" and (
        row["source"] != "SELF" or row.get("transportPreference") != "SELF_TRAVEL"
    ):
        raise ApiProblem(
            400, "SELF_TRAVEL_NOT_REQUESTED", "The requester did not select self-travel."
        )
    updated = {
        **row,
        "status": "VERIFIED",
        "urgency": payload.urgency,
        "approvedMode": payload.approvedMode,
        "version": payload.expectedVersion + 1,
    }
    txn = Transaction()
    txn.add(
        "Put",
        setting("REQUESTS_TABLE"),
        {"workspaceId": actor.workspace_id, "id": entity_id},
        Item=serialize_item(updated),
        ConditionExpression="#version = :version AND #status = :pending",
        ExpressionAttributeNames={"#version": "version", "#status": "status"},
        ExpressionAttributeValues=serialize_item(
            {
                ":version": payload.expectedVersion,
                ":pending": "PENDING_VERIFICATION",
            }
        ),
    )
    return store.commit(
        txn,
        attempt,
        revision,
        event_type="REQUEST_VERIFIED",
        entity_id=entity_id,
        correlation_id=request_id(event),
        response=json_response(200, status_view(updated, staff=True)),
    )
