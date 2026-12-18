"""Read a consistent authorization snapshot before revealing private pickup."""

from datetime import UTC, datetime
from typing import Any

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.handlers._common import json_response
from sheltergraph_backend.repositories.serialization import deserialize_item, serialize_item
from sheltergraph_backend.runtime import dynamodb, setting, workspace_repository
from sheltergraph_backend.services.coordinator_state import json_numbers
from sheltergraph_backend.services.location_privacy import pickup_for_actor


def get_pickup(actor: Actor, request_id: str) -> dict[str, Any]:
    actor.require_role("COMMUNITY", "COORDINATOR", "RESPONDER")
    keys = [
        ("REQUESTS_TABLE", {"workspaceId": actor.workspace_id, "id": request_id}),
        ("PRIVATE_PICKUPS_TABLE", {"workspaceId": actor.workspace_id, "requestId": request_id}),
    ]
    assignment_id = None
    if actor.role == "RESPONDER":
        team = (
            workspace_repository("TEAMS_TABLE", actor.workspace_id).get(actor.team_id)
            if actor.team_id
            else None
        )
        assignment_id = team.get("activeAssignmentId") if team else None
        if not assignment_id:
            raise ApiProblem(404, "PICKUP_UNAVAILABLE", "Pickup information is unavailable.")
        keys.extend(
            [
                ("TEAMS_TABLE", {"workspaceId": actor.workspace_id, "id": actor.team_id or ""}),
                ("ASSIGNMENTS_TABLE", {"workspaceId": actor.workspace_id, "id": assignment_id}),
            ]
        )
    result = dynamodb().transact_get_items(
        TransactItems=[
            {"Get": {"TableName": setting(table), "Key": serialize_item(key)}}
            for table, key in keys
        ],
    )
    rows = [deserialize_item(item.get("Item") or {}) for item in result["Responses"]]
    request, pickup = rows[:2]
    assignment = None
    if actor.role == "RESPONDER":
        current_team, assignment = rows[2:]
        if (
            current_team.get("activeAssignmentId") != assignment_id
            or request.get("activeAssignmentId") != assignment_id
            or request.get("status") != assignment.get("status")
            or assignment.get("id") != assignment_id
        ):
            raise ApiProblem(404, "PICKUP_UNAVAILABLE", "Pickup information is unavailable.")
    if (
        not request
        or request.get("status") in {"ADMITTED", "CANCELLED"}
        or pickup.get("revokedAt")
        or pickup.get("revoked") is True
    ):
        raise ApiProblem(404, "PICKUP_UNAVAILABLE", "Pickup information is unavailable.")
    view = pickup_for_actor(
        actor, request, pickup or None, datetime.now(UTC), assignment=assignment
    )
    if view is None:
        raise ApiProblem(404, "PICKUP_UNAVAILABLE", "Pickup information is unavailable.")
    return json_response(200, json_numbers({**view, "expiresAt": int(pickup["expiresAt"])}))
