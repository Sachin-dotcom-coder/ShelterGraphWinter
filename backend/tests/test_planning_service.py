from __future__ import annotations

import io
import json
from unittest.mock import Mock

import pytest
from test_planning_boundary import RAW, SNAPSHOT

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.models.operations import CreatePlanInput
from sheltergraph_backend.repositories.serialization import serialize_item
from sheltergraph_backend.services.assignments import my_assignments
from sheltergraph_backend.services.mutations import MutationStore
from sheltergraph_backend.services.optimizer_client import invoke_optimizer
from sheltergraph_backend.services.planning import create_plan


def test_optimizer_function_error_is_checked_even_when_invoke_returns_200(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    stream = io.BytesIO(b'{"errorMessage":"private"}')
    client = Mock()
    client.invoke.return_value = {
        "StatusCode": 200,
        "FunctionError": "Unhandled",
        "Payload": stream,
    }
    monkeypatch.setenv("OPTIMIZER_FUNCTION", "optimizer")
    monkeypatch.setattr(
        "sheltergraph_backend.services.optimizer_client.lambda_client", lambda: client
    )
    with pytest.raises(ApiProblem) as exc:
        invoke_optimizer({}, "greedy")
    assert exc.value.code == "SOLVER_FAILED"
    assert stream.closed


def test_create_plan_checks_revision_without_consuming_it(monkeypatch: pytest.MonkeyPatch) -> None:
    snap = {
        **SNAPSHOT,
        "generatedAt": "2026-12-17T00:00:00Z",
        "assignments": [],
        "requests": [SNAPSHOT["requests"][0] | {"createdAt": "2026-12-17T00:00:00Z", "version": 1}],
        "shelters": [SNAPSHOT["shelters"][0] | {"name": "Synthetic", "version": 1}],
        "teams": [SNAPSHOT["teams"][0] | {"version": 1}],
    }
    client = Mock()
    client.get_item.side_effect = lambda **params: (
        {"Item": serialize_item({"revision": 7})} if params["TableName"] == "revisions" else {}
    )
    monkeypatch.setattr(
        MutationStore,
        "from_environment",
        lambda: MutationStore(client, "revisions", "receipts", "events"),
    )
    monkeypatch.setattr("sheltergraph_backend.services.planning.read_snapshot", lambda *_: snap)
    monkeypatch.setattr(
        "sheltergraph_backend.services.planning.workspace_repository", lambda *_: Mock()
    )
    invoke = Mock(return_value=RAW)
    monkeypatch.setattr("sheltergraph_backend.services.planning.invoke_optimizer", invoke)
    monkeypatch.setenv("PLANS_TABLE", "plans")
    result = create_plan(
        {"headers": {"Idempotency-Key": "x"}},
        Actor("c", "demo-w", "COORDINATOR"),
        CreatePlanInput(),
    )
    outgoing, solver = invoke.call_args.args
    assert solver == "greedy" and outgoing["requests"][0]["lat"] == 0
    assert (
        json.loads(result["body"])["solverFallbackReason"] == "ASSISTED_TRANSPORT_REQUIRES_GREEDY"
    )
    actions = client.transact_write_items.call_args.kwargs["TransactItems"]
    assert [next(iter(action)) for action in actions] == ["Put", "ConditionCheck", "Put", "Put"]
    assert actions[1]["ConditionCheck"]["ExpressionAttributeValues"][":expected"] == {"N": "7"}


def test_responder_sees_only_own_assignments_and_closed_shelter_review(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    row = {
        "id": "a",
        "planId": "p",
        "requestId": "r",
        "shelterId": "s",
        "mode": "ASSISTED",
        "teamId": "team",
        "status": "RESERVED",
        "groupSize": 2,
        "version": 1,
        "preciseCoordinates": {"lat": 28.611111, "lng": 77.211111},
    }
    repo = Mock()
    repo.get.return_value = {"status": "CLOSED"}
    monkeypatch.setattr(
        "sheltergraph_backend.services.assignments.workspace_repository", lambda *_: repo
    )
    monkeypatch.setattr(
        "sheltergraph_backend.services.assignments.read_workspace",
        lambda *_: [row, row | {"teamId": "other"}],
    )
    assignments = my_assignments(Actor("r", "demo-w", "RESPONDER", "team"))
    assert len(assignments) == 1 and assignments[0]["status"] == "NEEDS_REVIEW"
    assert "preciseCoordinates" not in assignments[0]
