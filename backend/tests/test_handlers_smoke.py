"""Smoke tests for local mock fixtures."""

from __future__ import annotations

from unittest.mock import Mock

from sheltergraph_backend.mock_server import (
    MockApiHandler,
    load_fixture_json,
    load_planning_proposal,
)
from sheltergraph_optimizer.models import Plan, Snapshot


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
