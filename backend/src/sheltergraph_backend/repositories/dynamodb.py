"""Workspace-bound access to the DynamoDB operational tables."""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass
from typing import Any, Protocol

from botocore.exceptions import ClientError

from sheltergraph_backend.repositories.serialization import deserialize_item, serialize_item


class DynamoDBClient(Protocol):
    """Low-level DynamoDB operations used by the repository."""

    def get_item(self, **kwargs: Any) -> dict[str, Any]: ...

    def put_item(self, **kwargs: Any) -> dict[str, Any]: ...

    def query(self, **kwargs: Any) -> dict[str, Any]: ...


class ItemAlreadyExistsError(Exception):
    """An item already exists at the requested workspace and entity key."""


@dataclass(frozen=True)
class WorkspacePage:
    items: list[dict[str, Any]]
    next_id: str | None


class WorkspaceRepository:
    """Query one operational table in the workspace resolved by authorization."""

    def __init__(self, client: DynamoDBClient, table_name: str, workspace_id: str) -> None:
        if not table_name.strip() or not workspace_id.strip():
            raise ValueError("Table name and workspace ID are required")
        self._client = client
        self._table_name = table_name
        self._workspace_id = workspace_id

    def _key(self, entity_id: str) -> dict[str, Any]:
        if not entity_id.strip():
            raise ValueError("Entity ID is required")
        return {"workspaceId": {"S": self._workspace_id}, "id": {"S": entity_id}}

    def get(self, entity_id: str, *, consistent_read: bool = True) -> dict[str, Any] | None:
        """Read one entity under the repository's workspace keys."""
        response = self._client.get_item(
            TableName=self._table_name, Key=self._key(entity_id), ConsistentRead=consistent_read
        )
        item = response.get("Item")
        return deserialize_item(item) if item is not None else None

    def create(self, entity_id: str, attributes: Mapping[str, Any]) -> None:
        """Insert a new item. The condition protects against concurrent overwrites."""
        if "workspaceId" in attributes or "id" in attributes:
            raise ValueError("Supply the entity ID and workspace through the repository")
        item = {**self._key(entity_id), **serialize_item(attributes)}
        try:
            self._client.put_item(
                TableName=self._table_name,
                Item=item,
                ConditionExpression="attribute_not_exists(#entityId)",
                ExpressionAttributeNames={"#entityId": "id"},
            )
        except ClientError as exc:
            if exc.response.get("Error", {}).get("Code") != "ConditionalCheckFailedException":
                raise
            raise ItemAlreadyExistsError("An item already exists at this key") from exc

    def list_page(
        self, *, after_id: str | None = None, limit: int = 100, consistent_read: bool = True
    ) -> WorkspacePage:
        """Read one Query page. Rebuild the continuation key in the current workspace."""
        if not isinstance(limit, int) or isinstance(limit, bool) or limit < 1:
            raise ValueError("Page limit must be a positive integer")
        arguments: dict[str, Any] = {
            "TableName": self._table_name,
            "KeyConditionExpression": "#workspace = :workspace",
            "ExpressionAttributeNames": {"#workspace": "workspaceId"},
            "ExpressionAttributeValues": {":workspace": {"S": self._workspace_id}},
            "Limit": limit,
            "ConsistentRead": consistent_read,
        }
        if after_id is not None:
            arguments["ExclusiveStartKey"] = self._key(after_id)
        response = self._client.query(**arguments)
        last_key = response.get("LastEvaluatedKey")
        return WorkspacePage(
            items=[deserialize_item(item) for item in response.get("Items", [])],
            next_id=last_key["id"]["S"] if last_key else None,
        )
