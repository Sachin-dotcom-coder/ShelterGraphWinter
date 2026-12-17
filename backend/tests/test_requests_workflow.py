from __future__ import annotations

import json
from datetime import UTC, datetime, timedelta
from unittest.mock import Mock

import pytest
from botocore.exceptions import ReadTimeoutError

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.models.requests import VerifyRequestInput, request_input
from sheltergraph_backend.repositories.serialization import deserialize_item, serialize_item
from sheltergraph_backend.services.location_privacy import pickup_for_actor
from sheltergraph_backend.services.mutations import MutationStore
from sheltergraph_backend.services.requests import create_request, get_request, verify_request

COMMUNITY = Actor("owner", "demo-test", "COMMUNITY")
COORDINATOR = Actor("coord", "demo-test", "COORDINATOR")
EVENT = {"headers": {"Idempotency-Key": "key"}}
ROW = {
    "id": "r1",
    "workspaceId": "demo-test",
    "createdBy": "owner",
    "source": "SELF",
    "transportPreference": "SELF_TRAVEL",
    "groupSize": 2,
    "requirements": ["family"],
    "status": "PENDING_VERIFICATION",
    "version": 1,
    "createdAt": "2026-12-17T00:00:00Z",
}


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch) -> Mock:
    mocked = Mock()
    mocked.get_item.side_effect = lambda **params: (
        {"Item": serialize_item({"revision": 3})} if params["TableName"] == "revisions" else {}
    )
    monkeypatch.setenv("REQUESTS_TABLE", "requests")
    monkeypatch.setenv("PRIVATE_PICKUPS_TABLE", "pickups")
    monkeypatch.setenv("REQUEST_LIMITS_TABLE", "limits")
    monkeypatch.setattr(
        MutationStore,
        "from_environment",
        lambda: MutationStore(mocked, "revisions", "receipts", "events"),
    )
    return mocked


def test_create_writes_precise_pickup_separately_and_recovers_after_timeout(client: Mock) -> None:
    now = datetime.now(UTC).isoformat()
    payload = request_input.validate_python(
        {
            "source": "SELF",
            "groupSize": 2,
            "requirements": ["family"],
            "coarseCoordinates": {"lat": 28.6, "lng": 77.2},
            "pickup": {
                "preciseCoordinates": {"lat": 28.61236, "lng": 77.21232},
                "capturedAt": now,
                "consentAt": now,
            },
        }
    )
    receipt = {}

    def lose_response(**params: object) -> None:
        actions = params["TransactItems"]
        receipt.update(actions[-2]["Put"]["Item"])
        raise ReadTimeoutError(endpoint_url="https://dynamodb.example")

    client.transact_write_items.side_effect = lose_response
    client.get_item.side_effect = lambda **params: (
        {"Item": serialize_item({"revision": 3})}
        if params["TableName"] == "revisions"
        else {"Item": receipt}
        if receipt
        else {}
    )
    response = create_request(EVENT, COMMUNITY, payload)
    assert response["statusCode"] == 201
    assert create_request(EVENT, COMMUNITY, payload) == response
    client.transact_write_items.assert_called_once()
    actions = client.transact_write_items.call_args.kwargs["TransactItems"]
    row = deserialize_item(actions[0]["Put"]["Item"])
    assert row["status"] == "PENDING_VERIFICATION"
    assert "preciseCoordinates" not in str(row)
    assert actions[1]["Put"]["TableName"] == "pickups"
    assert "preciseCoordinates" not in response["body"]


def test_verify_rejects_stale_version_and_advances_request(
    client: Mock,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    row = Mock()
    row.get.return_value = ROW
    monkeypatch.setattr(
        "sheltergraph_backend.services.requests.workspace_repository", lambda *_: row
    )
    with pytest.raises(ApiProblem) as exc:
        verify_request(
            EVENT,
            COORDINATOR,
            "r1",
            VerifyRequestInput(
                urgency=4,
                approvedMode="SELF_TRAVEL",
                expectedVersion=2,
            ),
        )
    assert exc.value.status == 409
    result = verify_request(
        EVENT,
        COORDINATOR,
        "r1",
        VerifyRequestInput(
            urgency=4,
            approvedMode="SELF_TRAVEL",
            expectedVersion=1,
        ),
    )
    assert json.loads(result["body"])["status"] == "VERIFIED"
    assert client.transact_write_items.call_args.kwargs["TransactItems"][0]["Put"][
        "ConditionExpression"
    ].endswith("#status = :pending")
    with pytest.raises(ApiProblem):
        get_request(Actor("other", "demo-test", "COMMUNITY"), "r1")
    assert get_request(COMMUNITY, "r1")["statusCode"] == 200


def test_pickup_hides_expired_and_unassigned_records() -> None:
    now = datetime.now(UTC)
    pickup = {
        "workspaceId": "demo-test",
        "requestId": "r1",
        "consentAt": now.isoformat(),
        "expiresAt": int((now + timedelta(hours=1)).timestamp()),
        "preciseCoordinates": {"lat": 28.61111, "lng": 77.21111},
    }
    assert pickup_for_actor(COMMUNITY, ROW, pickup, now)
    assert pickup_for_actor(Actor("r", "demo-test", "RESPONDER", "t"), ROW, pickup, now) is None
    assert pickup_for_actor(COORDINATOR, ROW, pickup, now + timedelta(hours=2)) is None
    assert pickup_for_actor(Actor("c", "other", "COORDINATOR"), ROW, pickup, now) is None
