from __future__ import annotations

import json
from typing import Any
from unittest.mock import Mock

import pytest

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.models.operations import CloseShelterInput, UpdateAssignmentInput
from sheltergraph_backend.repositories.serialization import deserialize_item, serialize_item
from sheltergraph_backend.services.closure import close_shelter
from sheltergraph_backend.services.lifecycle import transition
from sheltergraph_backend.services.mutations import MutationStore

COORD = Actor("coord", "demo-test", "COORDINATOR")
RESPONDER = Actor("responder", "demo-test", "RESPONDER", "t")
EVENT = {"headers": {"Idempotency-Key": "operation"}}


@pytest.fixture
def workspace(monkeypatch: pytest.MonkeyPatch) -> tuple[Mock, dict[str, dict[str, Any]]]:
    rows = {
        "a": {
            "id": "a",
            "version": 1,
            "requestId": "r",
            "planId": "p",
            "shelterId": "s",
            "teamId": "t",
            "mode": "ASSISTED",
            "groupSize": 3,
            "status": "RESERVED",
        },
        "r": {
            "id": "r",
            "version": 1,
            "status": "RESERVED",
            "groupSize": 3,
            "activeAssignmentId": "a",
        },
        "t": {
            "id": "t",
            "version": 1,
            "seats": 3,
            "availability": "BUSY",
            "activeAssignmentId": "a",
        },
        "s": {
            "id": "s",
            "version": 1,
            "status": "OPEN",
            "name": "Synthetic",
            "capacity": 10,
            "occupied": 7,
            "reserved": 3,
            "available": 0,
            "coordinates": {"lat": 1, "lng": 2},
            "suitability": ["family"],
            "updatedAt": "2026-12-17T00:00:00Z",
        },
    }
    for name in ("ASSIGNMENTS", "REQUESTS", "TEAMS", "SHELTERS"):
        monkeypatch.setenv(f"{name}_TABLE", name.lower())
    for module in ("lifecycle", "closure"):
        monkeypatch.setattr(
            f"sheltergraph_backend.services.{module}.load_operational",
            lambda *_args: rows[_args[-1]],
        )
    monkeypatch.setattr(
        "sheltergraph_backend.services.closure.workspace_repository", lambda *_: Mock()
    )
    monkeypatch.setattr(
        "sheltergraph_backend.services.closure.read_workspace", lambda *_, **_kw: [rows["a"]]
    )
    client = Mock()
    client.get_item.side_effect = lambda **params: (
        {"Item": serialize_item({"revision": 7})} if params["TableName"] == "revision" else {}
    )
    monkeypatch.setattr(
        MutationStore,
        "from_environment",
        lambda: MutationStore(client, "revision", "receipts", "events"),
    )

    def apply_subset(**params: Any) -> None:
        for action in params["TransactItems"]:
            put = action.get("Put")
            if put:
                row = deserialize_item(put["Item"])
                if "id" in row:
                    rows[row["id"]] = row

    client.transact_write_items.side_effect = apply_subset
    return client, rows


def test_pickup_then_admission_preserves_capacity_until_admit(
    workspace: tuple[Mock, dict[str, Any]],
) -> None:
    client, rows = workspace
    assert (
        transition(
            EVENT, RESPONDER, "a", UpdateAssignmentInput(status="PICKED_UP", expectedVersion=1)
        )["statusCode"]
        == 200
    )
    assert rows["s"]["reserved"] == 3 and rows["s"]["occupied"] == 7
    assert rows["r"]["status"] == "PICKED_UP"
    assert (
        transition(
            EVENT, RESPONDER, "a", UpdateAssignmentInput(status="ADMITTED", expectedVersion=2)
        )["statusCode"]
        == 200
    )
    assert (rows["s"]["occupied"], rows["s"]["reserved"], rows["s"]["available"]) == (10, 0, 0)
    assert rows["t"]["availability"] == "AVAILABLE" and "activeAssignmentId" not in rows["t"]
    assert rows["r"]["status"] == "ADMITTED"
    assert client.transact_write_items.call_count == 2


def test_cancellation_requires_coordinator_and_releases_once(
    workspace: tuple[Mock, dict[str, Any]],
) -> None:
    client, rows = workspace
    cancellation = UpdateAssignmentInput(status="CANCELLED", expectedVersion=1)
    with pytest.raises(ApiProblem) as denied:
        transition(EVENT, RESPONDER, "a", cancellation)
    assert denied.value.status == 403
    transition(EVENT, COORD, "a", cancellation)
    assert (rows["s"]["reserved"], rows["s"]["available"], rows["s"]["occupied"]) == (0, 3, 7)
    assert "activeAssignmentId" not in rows["r"]
    with pytest.raises(ApiProblem):
        transition(EVENT, COORD, "a", cancellation)
    client.transact_write_items.assert_called_once()


def test_closure_flags_and_preserves_a_picked_up_commitment(
    workspace: tuple[Mock, dict[str, Any]],
) -> None:
    client, rows = workspace
    rows["a"]["status"] = rows["r"]["status"] = "PICKED_UP"
    result = close_shelter(EVENT, COORD, "s", CloseShelterInput(expectedVersion=1))
    assert json.loads(result["body"])["affectedAssignmentIds"] == ["a"]
    assert rows["a"]["status"] == "NEEDS_REVIEW" and rows["a"]["previousStatus"] == "PICKED_UP"
    assert rows["s"]["status"] == "CLOSED" and rows["s"]["reserved"] == 3
    assert rows["t"]["activeAssignmentId"] == "a"
    with pytest.raises(ApiProblem):
        transition(EVENT, COORD, "a", UpdateAssignmentInput(status="CANCELLED", expectedVersion=2))
    with pytest.raises(ApiProblem) as review:
        transition(
            EVENT, RESPONDER, "a", UpdateAssignmentInput(status="ADMITTED", expectedVersion=2)
        )
    assert review.value.code == "ASSIGNMENT_REVIEW_REQUIRED"
    client.transact_write_items.assert_called_once()


def test_authorized_self_travel_skips_pickup(workspace: tuple[Mock, dict[str, Any]]) -> None:
    _, rows = workspace
    rows["a"].update(mode="SELF_TRAVEL", teamId=None)
    result = transition(
        EVENT, COORD, "a", UpdateAssignmentInput(status="ADMITTED", expectedVersion=1)
    )
    assert json.loads(result["body"])["status"] == "ADMITTED"
    assert rows["s"]["occupied"] == 10
