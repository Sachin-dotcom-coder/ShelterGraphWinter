"""An atomic fixed-window request intake limit per actor."""

from __future__ import annotations

import hashlib
from datetime import datetime

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.repositories.serialization import serialize_item
from sheltergraph_backend.transactions.common import Transaction

REQUESTS_PER_MINUTE = 5


def add_intake_limit(txn: Transaction, table: str, actor: Actor, now: datetime) -> int:
    window = int(now.timestamp()) // 60
    actor_hash = hashlib.sha256(f"{actor.workspace_id}\0{actor.id}".encode()).hexdigest()
    index = len(txn.actions)
    txn.add(
        "Update",
        table,
        {"actorWindow": f"{actor_hash}#{window}"},
        UpdateExpression="SET expiresAt = :expiry ADD #count :one",
        ConditionExpression="attribute_not_exists(#count) OR #count < :limit",
        ExpressionAttributeNames={"#count": "count"},
        ExpressionAttributeValues=serialize_item(
            {
                ":expiry": (window + 2) * 60,
                ":one": 1,
                ":limit": REQUESTS_PER_MINUTE,
            }
        ),
    )
    return index
