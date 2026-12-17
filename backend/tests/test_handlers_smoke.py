"""Smoke tests for backend stub handlers and local mock fixture loading."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any
from unittest.mock import Mock

import pytest

from sheltergraph_backend.handlers.approve_plan import handler as approve_plan_handler
from sheltergraph_backend.handlers.close_shelter import handler as close_shelter_handler
from sheltergraph_backend.handlers.create_plan import handler as create_plan_handler
from sheltergraph_backend.handlers.get_state import handler as get_state_handler
from sheltergraph_backend.handlers.update_assignment import handler as update_assignment_handler
from sheltergraph_backend.mock_server import (
    MockApiHandler,
    load_fixture_json,
    load_planning_proposal,
)
from sheltergraph_optimizer.models import ApiError, Plan, Snapshot

HandlerFn = Callable[[dict[str, Any], Any], dict[str, Any]]


@pytest.mark.parametrize(
    "handler_fn",
    [
        get_state_handler,
        create_plan_handler,
        approve_plan_handler,
        update_assignment_handler,
        close_shelter_handler,
    ],
)
def test_stub_handlers_return_501_with_structured_error(handler_fn: HandlerFn) -> None:
    """Every stub Lambda handler returns HTTP 501 with an Error-schema payload."""
    response = handler_fn({}, None)
    assert response["statusCode"] == 501
    assert response["headers"]["Content-Type"] == "application/json"
    error = ApiError.model_validate_json(response["body"])
    assert error.code == "NOT_IMPLEMENTED"
    assert "TODO" in error.message


def test_mock_server_fixtures_load_valid_models() -> None:
    """Local mock server fixture loader produces valid Snapshot and Plan models."""
    snapshot = Snapshot.model_validate(load_fixture_json("snapshot_sample.json"))
    plan = Plan.model_validate(load_fixture_json("plan_sample.json"))
    assert snapshot.snapshotVersion == plan.snapshotVersion


def test_mock_plans_returns_the_synthetic_proposal() -> None:
    handler = Mock(spec=MockApiHandler)
    handler.path = "/plans"

    MockApiHandler.do_POST(handler)

    proposal = load_planning_proposal()
    handler._send_json.assert_called_once_with(201, proposal)
    assert proposal["routeSources"] == ["synthetic_fixture"]
    assert proposal["status"] == "PROPOSED"
    assert all(candidate["teamId"] for candidate in proposal["assignments"])


@pytest.mark.skip(reason="TODO(Shresth): implement DynamoDB conditional writes and approval flow")
def test_concurrent_plan_approval_conflict() -> None:
    """Stub: concurrent approvals on the same snapshot must never oversell beds."""
    raise NotImplementedError
