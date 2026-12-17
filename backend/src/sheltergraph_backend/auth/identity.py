"""Resolve trusted JWT subjects against live membership records."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.repositories.dynamodb import DynamoDBClient
from sheltergraph_backend.repositories.serialization import deserialize_item
from sheltergraph_backend.runtime import dynamodb, setting

ROLES = frozenset({"COMMUNITY", "COORDINATOR", "RESPONDER"})


@dataclass(frozen=True)
class Actor:
    id: str
    workspace_id: str
    role: str
    team_id: str | None = None

    def require_role(self, *roles: str) -> None:
        if self.role not in roles:
            raise ApiProblem(403, "FORBIDDEN", "This action is unavailable to your role.")


def resolve_actor(event: dict[str, Any], client: DynamoDBClient, table_name: str) -> Actor:
    request = event.get("requestContext") or {}
    claims = ((request.get("authorizer") or {}).get("jwt") or {}).get("claims") or {}
    subject = claims.get("sub")
    if not isinstance(subject, str) or not subject or claims.get("token_use") != "access":
        raise ApiProblem(401, "UNAUTHENTICATED", "Sign in with a valid access token.")
    response = client.get_item(
        TableName=table_name, Key={"id": {"S": subject}}, ConsistentRead=True
    )
    membership = deserialize_item(response.get("Item") or {})
    if membership.get("active") is not True or membership.get("role") not in ROLES:
        raise ApiProblem(403, "MEMBERSHIP_REQUIRED", "An active workspace membership is required.")
    workspace = membership.get("workspaceId")
    team = membership.get("teamId")
    if not isinstance(workspace, str) or not workspace:
        raise ApiProblem(403, "MEMBERSHIP_REQUIRED", "An active workspace membership is required.")
    return Actor(subject, workspace, membership["role"], team if isinstance(team, str) else None)


def get_actor(event: dict[str, Any]) -> Actor:
    return resolve_actor(event, dynamodb(), setting("USERS_TABLE"))
