"""Read the workspace revision used to detect concurrent updates."""

from __future__ import annotations

from decimal import Decimal

from sheltergraph_backend.repositories.dynamodb import DynamoDBClient
from sheltergraph_backend.repositories.serialization import deserialize_item


class WorkspaceRevisionStore:
    def __init__(self, client: DynamoDBClient, table_name: str) -> None:
        self._client = client
        self._table_name = table_name

    def read(self, workspace_id: str) -> int | None:
        response = self._client.get_item(
            TableName=self._table_name,
            Key={"workspaceId": {"S": workspace_id}},
            ConsistentRead=True,
        )
        item = response.get("Item")
        if item is None:
            return None
        revision = deserialize_item(item).get("revision")
        if (
            not isinstance(revision, Decimal)
            or not revision.is_finite()
            or revision < 0
            or revision != revision.to_integral_value()
        ):
            raise ValueError("Invalid workspace revision")
        return int(revision)
