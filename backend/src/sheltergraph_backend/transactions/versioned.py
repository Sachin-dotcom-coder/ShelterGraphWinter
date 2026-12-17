"""Compare-and-replace primitives for operational items."""

from __future__ import annotations

from typing import Any

from sheltergraph_backend.repositories.serialization import serialize_item
from sheltergraph_backend.transactions.common import Transaction


def replace_versioned(
    txn: Transaction,
    table: str,
    workspace: str,
    before: dict[str, Any],
    updates: dict[str, Any],
    *,
    guard: str = "",
    names: dict[str, str] | None = None,
    values: dict[str, Any] | None = None,
    remove: tuple[str, ...] = (),
) -> dict[str, Any]:
    version = int(before["version"])
    key = {"workspaceId": workspace, "id": before["id"]}
    after = {**before, **updates, **key, "version": version + 1}
    for field in remove:
        after.pop(field, None)
    txn.add(
        "Put",
        table,
        key,
        Item=serialize_item(after),
        ConditionExpression="#version = :old" + (f" AND ({guard})" if guard else ""),
        ExpressionAttributeNames={"#version": "version", **(names or {})},
        ExpressionAttributeValues=serialize_item({":old": version, **(values or {})}),
    )
    return after
