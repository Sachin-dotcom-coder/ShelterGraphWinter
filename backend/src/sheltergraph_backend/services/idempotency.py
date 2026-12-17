"""Stable operation fingerprints and strong reads of committed receipts."""

from __future__ import annotations

import hashlib
import hmac
import json
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.handlers.http import header
from sheltergraph_backend.repositories.dynamodb import DynamoDBClient
from sheltergraph_backend.repositories.serialization import deserialize_item

RECEIPT_SECONDS = 24 * 60 * 60


def _digest(value: Any) -> str:
    encoded = json.dumps(value, sort_keys=True, separators=(",", ":"), allow_nan=False)
    return hashlib.sha256(encoded.encode()).hexdigest()


@dataclass(frozen=True)
class Operation:
    actor: Actor
    actor_key: str
    payload_hash: str

    def key(self) -> dict[str, str]:
        return {"workspaceId": self.actor.workspace_id, "actorKey": self.actor_key}


def operation(event: dict[str, Any], actor: Actor, target: str, payload: Any) -> Operation:
    key = header(event, "Idempotency-Key")
    if (
        not key
        or len(key) > 128
        or not key.isascii()
        or any(not char.isprintable() or char in " ," for char in key)
    ):
        raise ApiProblem(400, "IDEMPOTENCY_KEY_REQUIRED", "Supply a valid Idempotency-Key.")
    return Operation(actor, _digest([actor.id, key]), _digest([target, payload]))


class ReceiptStore:
    def __init__(self, client: DynamoDBClient, table: str) -> None:
        self.client = client
        self.table = table

    def replay(self, attempt: Operation, *, now: int | None = None) -> dict[str, Any] | None:
        key = {name: {"S": value} for name, value in attempt.key().items()}
        item = self.client.get_item(TableName=self.table, Key=key, ConsistentRead=True).get("Item")
        if item is None:
            return None
        stored = deserialize_item(item)
        if not hmac.compare_digest(str(stored["payloadHash"]), attempt.payload_hash):
            raise ApiProblem(409, "IDEMPOTENCY_KEY_REUSED", "Use a new key for a different action.")
        if int(stored["expiresAt"]) <= (
            now if now is not None else int(datetime.now(UTC).timestamp())
        ):
            raise ApiProblem(409, "IDEMPOTENCY_KEY_EXPIRED", "This operation key has expired.")
        value: dict[str, Any] = json.loads(stored["response"])
        return value


def receipt_item(attempt: Operation, response: dict[str, Any], now: datetime) -> dict[str, Any]:
    return {
        **attempt.key(),
        "payloadHash": attempt.payload_hash,
        "response": json.dumps(response, separators=(",", ":"), allow_nan=False),
        "expiresAt": int(now.timestamp()) + RECEIPT_SECONDS,
    }
