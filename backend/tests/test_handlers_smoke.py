"""Smoke tests for backend stub handlers and local mock fixture loading."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

import pytest

from sheltergraph_backend.handlers import (
    approve_plan_handler,
    close_shelter_handler,
    create_plan_handler,
    create_request_handler,
    get_state_handler,
    update_assignment_handler,
)
from sheltergraph_backend.mock_server import load_fixture_json
from sheltergraph_optimizer.models import ApiError, Plan, Snapshot

HandlerFn = Callable[[dict[str, Any], Any], dict[str, Any]]


@pytest.mark.parametrize(
    "handler_fn",
    [
        get_state_handler,
        create_request_handler,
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


@pytest.mark.skip(reason="TODO(Shresth): implement DynamoDB conditional writes and approval flow")
def test_concurrent_plan_approval_conflict() -> None:
    """Stub: concurrent approvals on the same snapshot must never oversell beds."""
    raise NotImplementedError
