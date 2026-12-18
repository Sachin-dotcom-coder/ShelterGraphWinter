from __future__ import annotations

import json
from typing import Never

import pytest

from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.handlers.http import serve
from sheltergraph_backend.observability import solver_metrics


def test_api_metrics_allowlist_metadata_without_sensitive_values(
    capsys: pytest.CaptureFixture[str],
) -> None:
    def action() -> Never:
        raise ApiProblem(409, "STALE_PLAN", "private-message")

    serve(
        {
            "routeKey": "POST /plans/{id}/approve",
            "rawPath": "/plans/sensitive-resource/approve",
            "body": "exact-pickup",
            "headers": {"Authorization": "Bearer private-token"},
            "requestContext": {"requestId": "abc-123"},
        },
        action,
    )
    output = capsys.readouterr().out
    actual = json.loads(output)
    assert actual["Conflicts"] == 1 and actual["code"] == "STALE_PLAN"
    assert actual["requestId"] == "abc-123"
    assert all(
        value not in output
        for value in ("private-token", "exact-pickup", "private-message", "sensitive-resource")
    )


def test_optimizer_metrics_report_duration_and_failure(capsys: pytest.CaptureFixture[str]) -> None:
    solver_metrics("cpsat", 23.2, False)
    actual = json.loads(capsys.readouterr().out)
    assert actual["SolverDuration"] == 23.2 and actual["SolverErrors"] == 1
