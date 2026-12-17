"""Compose distinct optimistic writes for one DynamoDB transaction."""

from __future__ import annotations

from collections.abc import Mapping
from datetime import datetime
from typing import Any, Protocol
from uuid import uuid4

from sheltergraph_backend.repositories.serialization import serialize_item
from sheltergraph_backend.services.idempotency import Operation, receipt_item


class TransactionClient(Protocol):
    def transact_write_items(self, **kwargs: Any) -> dict[str, Any]: ...


class Transaction:
    def __init__(self) -> None:
        self.actions: list[dict[str, Any]] = []
        self._targets: set[tuple[str, tuple[tuple[str, Any], ...]]] = set()

    def add(self, kind: str, table: str, key: Mapping[str, str], **properties: Any) -> None:
        target = (table, tuple(sorted(key.items())))
        if target in self._targets or len(self.actions) >= 100:
            raise ValueError("Transactions require at most 100 distinct item targets")
        self._targets.add(target)
        if kind != "Put":
            properties["Key"] = serialize_item(key)
        self.actions.append({kind: {"TableName": table, **properties}})

    def create(self, table: str, key: Mapping[str, str], item: Mapping[str, Any]) -> None:
        self.add(
            "Put",
            table,
            key,
            Item=serialize_item({**item, **key}),
            ConditionExpression="attribute_not_exists(#key)",
            ExpressionAttributeNames={"#key": next(iter(key))},
        )

    def commit(self, client: TransactionClient) -> None:
        client.transact_write_items(TransactItems=self.actions)


def record_mutation(
    txn: Transaction,
    *,
    revisions_table: str,
    receipts_table: str,
    events_table: str,
    operation: Operation,
    revision: int,
    event_type: str,
    entity_id: str,
    correlation_id: str,
    response: dict[str, Any],
    now: datetime,
) -> None:
    workspace_id = operation.actor.workspace_id
    timestamp = now.isoformat().replace("+00:00", "Z")
    txn.add(
        "Update",
        revisions_table,
        {"workspaceId": workspace_id},
        UpdateExpression="SET #revision = :next, updatedAt = :timestamp",
        ConditionExpression="#revision = :expected",
        ExpressionAttributeNames={"#revision": "revision"},
        ExpressionAttributeValues=serialize_item(
            {":next": revision + 1, ":expected": revision, ":timestamp": timestamp}
        ),
    )
    txn.create(receipts_table, operation.key(), receipt_item(operation, response, now))
    txn.create(
        events_table,
        {
            "workspaceId": workspace_id,
            "eventKey": f"{timestamp}#{uuid4()}",
        },
        {
            "actorId": operation.actor.id,
            "type": event_type,
            "entityId": entity_id,
            "requestId": correlation_id,
            "revision": revision + 1,
            "timestamp": timestamp,
        },
    )
