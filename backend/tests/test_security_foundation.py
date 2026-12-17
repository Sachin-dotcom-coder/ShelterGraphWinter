from __future__ import annotations

from datetime import UTC, datetime
from unittest.mock import Mock

import pytest

from sheltergraph_backend.auth.identity import Actor, resolve_actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.handlers.get_shelters import handler
from sheltergraph_backend.repositories.dynamodb import WorkspacePage
from sheltergraph_backend.repositories.serialization import serialize_item
from sheltergraph_backend.services.idempotency import ReceiptStore, operation, receipt_item
from sheltergraph_backend.transactions.common import Transaction, record_mutation


def test_only_gateway_claims_and_active_membership_determine_identity() -> None:
    client = Mock()
    client.get_item.return_value = {
        "Item": serialize_item(
            {
                "id": "sub",
                "role": "COMMUNITY",
                "workspaceId": "demo-test",
                "active": True,
            }
        )
    }
    event = {
        "role": "COORDINATOR",
        "requestContext": {
            "authorizer": {"jwt": {"claims": {"sub": "sub", "token_use": "access"}}},
        },
    }
    actor = resolve_actor(event, client, "users")
    assert actor == Actor("sub", "demo-test", "COMMUNITY")
    assert client.get_item.call_args.kwargs["ConsistentRead"] is True
    with pytest.raises(ApiProblem, match="unavailable"):
        actor.require_role("COORDINATOR")
    with pytest.raises(ApiProblem) as auth:
        resolve_actor({"headers": {"Authorization": "Bearer fake"}}, client, "users")
    assert auth.value.status == 401
    client.get_item.return_value = {}
    with pytest.raises(ApiProblem) as disabled:
        resolve_actor(event, client, "users")
    assert disabled.value.status == 403


def test_receipts_are_actor_scoped_and_detect_mismatches() -> None:
    from datetime import timedelta

    event = {"headers": {"idempotency-key": "operation-1"}}
    actor = Actor("sub", "demo-test", "COMMUNITY")
    original = operation(event, actor, "POST /requests", {"a": 1, "b": 2})
    retry = operation(event, actor, "POST /requests", {"b": 2, "a": 1})
    assert original == retry
    assert (
        operation(event, Actor("other", actor.workspace_id, actor.role), "x", {}).actor_key
        != original.actor_key
    )
    now = datetime.now(UTC)
    stored = receipt_item(original, {"statusCode": 201, "body": "{}"}, now)
    client = Mock()
    client.get_item.return_value = {"Item": serialize_item(stored)}
    store = ReceiptStore(client, "receipts")
    assert store.replay(retry, now=int(now.timestamp()))["statusCode"] == 201
    with pytest.raises(ApiProblem, match="different action"):
        store.replay(operation(event, actor, "POST /other", {"a": 1, "b": 2}))
    with pytest.raises(ApiProblem, match="expired"):
        store.replay(retry, now=int((now + timedelta(days=2)).timestamp()))


def test_transaction_contains_one_revision_receipt_and_event() -> None:
    actor = Actor("sub", "demo-test", "COMMUNITY")
    attempt = operation({"headers": {"Idempotency-Key": "key"}}, actor, "x", {})
    txn = Transaction()
    record_mutation(
        txn,
        revisions_table="revisions",
        receipts_table="receipts",
        events_table="events",
        operation=attempt,
        revision=4,
        event_type="CREATE",
        entity_id="r1",
        correlation_id="req1",
        response={"body": "{}"},
        now=datetime.now(UTC),
    )
    assert txn.actions[0]["Update"]["ExpressionAttributeValues"][":expected"] == {"N": "4"}
    assert txn.actions[1]["Put"]["TableName"] == "receipts"
    assert txn.actions[2]["Put"]["Item"]["revision"] == {"N": "5"}
    with pytest.raises(ValueError, match="distinct"):
        txn.add("Update", "revisions", {"workspaceId": actor.workspace_id})


def test_public_shelter_never_serializes_a_private_column(monkeypatch: pytest.MonkeyPatch) -> None:
    import json

    monkeypatch.setenv("PUBLIC_WORKSPACE_ID", "demo-public")
    repository = Mock()
    repository.list_page.return_value = WorkspacePage(
        [
            {
                "id": "s1",
                "name": "Shelter",
                "coordinates": {"lat": 1, "lng": 2},
                "capacity": 5,
                "occupied": 1,
                "reserved": 1,
                "available": 3,
                "status": "OPEN",
                "suitability": ["family"],
                "updatedAt": "2026-12-17T00:00:00Z",
                "version": 1,
                "preciseCoordinates": {"lat": 1.12345, "lng": 2.12345},
            }
        ],
        None,
    )
    mocked_factory = Mock(return_value=repository)
    monkeypatch.setattr(
        "sheltergraph_backend.handlers.get_shelters.workspace_repository", mocked_factory
    )
    response = handler({"workspaceId": "other"}, None)
    assert response["statusCode"] == 200
    row = json.loads(response["body"])[0]
    assert row["availableBeds"] == 3
    assert "preciseCoordinates" not in row
    mocked_factory.assert_called_once_with("SHELTERS_TABLE", "demo-public")
