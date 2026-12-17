from __future__ import annotations

import json
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier, Lock
from unittest.mock import Mock

import pytest
from botocore.exceptions import ClientError

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.models.operations import ApprovePlanInput
from sheltergraph_backend.repositories.serialization import deserialize_item, serialize_item
from sheltergraph_backend.services.approval import approve_plan
from sheltergraph_backend.services.mutations import MutationStore

ACTOR = Actor("coordinator", "demo", "COORDINATOR")
PAYLOAD = ApprovePlanInput(assignmentIds=["candidate"], expectedPlanVersion=1, snapshotVersion=5)


@pytest.fixture
def storage(monkeypatch: pytest.MonkeyPatch) -> tuple[Mock, dict[str, dict[str, object]]]:
    client = Mock()
    rows: dict[str, dict[str, object]] = {
        "plan": {
            "id": "plan",
            "version": 1,
            "snapshotVersion": 5,
            "status": "PROPOSED",
            "assignments": [
                {
                    "id": "candidate",
                    "requestId": "request",
                    "shelterId": "shelter",
                    "teamId": "team",
                    "mode": "ASSISTED",
                }
            ],
        },
        "request": {
            "id": "request",
            "version": 1,
            "status": "VERIFIED",
            "groupSize": 3,
            "approvedMode": "ASSISTED",
            "requirements": ["family"],
        },
        "shelter": {
            "id": "shelter",
            "version": 1,
            "name": "Synthetic",
            "coordinates": {"lat": 1, "lng": 2},
            "status": "OPEN",
            "capacity": 10,
            "occupied": 7,
            "reserved": 0,
            "available": 3,
            "suitability": ["family"],
            "updatedAt": "2026-12-17T00:00:00Z",
        },
        "team": {"id": "team", "version": 1, "availability": "AVAILABLE", "seats": 3},
    }
    for table in ("PLANS", "REQUESTS", "SHELTERS", "TEAMS", "ASSIGNMENTS"):
        monkeypatch.setenv(f"{table}_TABLE", table.lower())
    monkeypatch.setattr(
        "sheltergraph_backend.services.approval.load_operational", lambda _t, _w, key: rows[key]
    )
    monkeypatch.setattr(
        MutationStore,
        "from_environment",
        lambda: MutationStore(client, "revision", "receipts", "events"),
    )
    client.get_item.side_effect = lambda **kw: (
        {"Item": serialize_item({"revision": 5})} if kw["TableName"] == "revision" else {}
    )
    return client, rows


def test_approval_composes_capacity_team_request_and_receipt_writes(
    storage: tuple[Mock, dict],
) -> None:
    client, _ = storage
    response = approve_plan({"headers": {"Idempotency-Key": "new"}}, ACTOR, "plan", PAYLOAD)
    result = json.loads(response["body"])
    assert result["workspaceRevision"] == 6
    actions = client.transact_write_items.call_args.kwargs["TransactItems"]
    assert len(actions) == 8
    assert "#available >= :size" in actions[0]["Put"]["ConditionExpression"]
    assert deserialize_item(actions[0]["Put"]["Item"])["available"] == 0
    assert (
        deserialize_item(actions[2]["Put"]["Item"])["activeAssignmentId"]
        == result["committedAssignmentIds"][0]
    )
    assert actions[-2]["Put"]["TableName"] == "receipts"


def test_stale_proposal_never_writes(storage: tuple[Mock, dict]) -> None:
    client, _ = storage
    with pytest.raises(ApiProblem) as problem:
        approve_plan(
            {"headers": {"Idempotency-Key": "new"}},
            ACTOR,
            "plan",
            PAYLOAD.model_copy(update={"snapshotVersion": 4}),
        )
    assert problem.value.status == 409
    client.transact_write_items.assert_not_called()


def test_competing_approvals_have_one_winner_in_atomic_database_simulation(
    storage: tuple[Mock, dict],
) -> None:
    client, _ = storage
    ready = Barrier(2)
    lock = Lock()
    applied = []

    def atomic_write(**kwargs: object) -> None:
        ready.wait(timeout=5)
        with lock:
            if applied:
                raise ClientError(
                    {
                        "Error": {"Code": "TransactionCanceledException"},
                        "CancellationReasons": [{"Code": "ConditionalCheckFailed"}],
                    },
                    "TransactWriteItems",
                )
            applied.append(kwargs["TransactItems"])

    def run(key: str) -> int:
        try:
            return approve_plan({"headers": {"Idempotency-Key": key}}, ACTOR, "plan", PAYLOAD)[
                "statusCode"
            ]
        except ApiProblem as error:
            return error.status

    client.transact_write_items.side_effect = atomic_write
    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(run, ["worker-a", "worker-b"])) == [200, 409]
    assert len(applied) == 1


def test_transient_contention_retries_the_same_actions(storage: tuple[Mock, dict]) -> None:
    client, _ = storage
    client.transact_write_items.side_effect = [
        ClientError(
            {
                "Error": {"Code": "TransactionCanceledException"},
                "CancellationReasons": [{"Code": "TransactionConflict"}],
            },
            "TransactWriteItems",
        ),
        {},
    ]
    assert (
        approve_plan({"headers": {"Idempotency-Key": "recover"}}, ACTOR, "plan", PAYLOAD)[
            "statusCode"
        ]
        == 200
    )
    first, second = client.transact_write_items.call_args_list
    assert first.kwargs == second.kwargs
