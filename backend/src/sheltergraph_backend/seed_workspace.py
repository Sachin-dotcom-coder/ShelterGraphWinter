"""Explicit synthetic fixture seeding. The CLI defaults to dry-run."""

from __future__ import annotations

import argparse
import json
import re
from collections.abc import Mapping
from pathlib import Path
from typing import Any, Protocol

import boto3

from sheltergraph_backend.repositories.serialization import serialize_item


class SeedClient(Protocol):
    def transact_write_items(self, **kwargs: Any) -> dict[str, Any]: ...


def seed_actions(
    fixture: Mapping[str, Any], workspace_id: str, environment: str
) -> list[dict[str, Any]]:
    if not re.fullmatch(r"demo-[a-z0-9-]{1,48}", workspace_id):
        raise ValueError("Use an isolated demo workspace ID")
    if environment not in {"dev", "staging"}:
        raise ValueError("Synthetic seeding is available in dev or staging")
    prefix = f"sheltergraph-{environment}-"
    actions: list[dict[str, Any]] = []

    def insert(table: str, item: dict[str, Any], unique_attribute: str) -> None:
        actions.append(
            {
                "Put": {
                    "TableName": prefix + table,
                    "Item": serialize_item(item),
                    "ConditionExpression": "attribute_not_exists(#key)",
                    "ExpressionAttributeNames": {"#key": unique_attribute},
                }
            }
        )

    insert("workspace-state", {"workspaceId": workspace_id, "revision": 0}, "workspaceId")
    for table in ("shelters", "teams", "users"):
        for source in fixture[table]:
            item = {**source, "workspaceId": workspace_id}
            if table == "users":
                item.update(id=f"{workspace_id}#{item['id']}", active=True)
            if table == "teams":
                item["memberIds"] = [
                    f"{workspace_id}#{member}" for member in item.get("memberIds", [])
                ]
            insert(table if table == "users" else f"{table}-v2", item, "id")
    if len(actions) > 100:
        raise ValueError("The seed must fit in one DynamoDB transaction")
    targets = {
        (action["Put"]["TableName"], action["Put"]["Item"].get("id", {}).get("S"))
        for action in actions
    }
    if len(targets) != len(actions):
        raise ValueError("Seed IDs must be unique within a table")
    return actions


def write_seed(client: SeedClient, actions: list[dict[str, Any]]) -> None:
    client.transact_write_items(TransactItems=actions)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workspace-id", required=True)
    parser.add_argument("--environment", choices=["dev", "staging"], default="dev")
    parser.add_argument(
        "--fixture", type=Path, default=Path("contracts/examples/demo-workspace.json")
    )
    parser.add_argument(
        "--apply", action="store_true", help="Write to the selected AWS environment"
    )
    args = parser.parse_args()
    actions = seed_actions(
        json.loads(args.fixture.read_text(encoding="utf-8")), args.workspace_id, args.environment
    )
    if args.apply:
        write_seed(boto3.client("dynamodb"), actions)
    print(f"{'Applied' if args.apply else 'Dry run'}: {len(actions)} synthetic items.")
    print("Synthetic membership IDs do not create Cognito users.")


if __name__ == "__main__":
    main()
