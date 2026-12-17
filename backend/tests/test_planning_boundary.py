from __future__ import annotations

from datetime import UTC, datetime, timedelta

import pytest

from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.services.plan_validation import validate_result
from sheltergraph_backend.services.routing_gateway import demo_matrix, usable_edges

NOW = datetime(2026, 12, 17, tzinfo=UTC)
POINT = {"lat": 28.64, "lng": 77.21}
SNAPSHOT = {
    "snapshotVersion": 7,
    "requests": [
        {
            "id": "r",
            "status": "VERIFIED",
            "approvedMode": "ASSISTED",
            "requirements": ["family"],
            "groupSize": 2,
            "urgency": 4,
            "coarseCoordinates": POINT,
        }
    ],
    "shelters": [
        {
            "id": "s",
            "status": "OPEN",
            "capacity": 3,
            "occupied": 1,
            "reserved": 0,
            "available": 2,
            "suitability": ["family"],
            "coordinates": POINT,
        }
    ],
    "teams": [{"id": "t", "availability": "AVAILABLE", "seats": 2, "location": POINT}],
}
RAW = {
    "snapshotVersion": 7,
    "runtimeMs": 2,
    "solver": "greedy",
    "solverStatus": "feasible",
    "costBreakdown": {"churn": 0, "weightedUnmatchedPeople": 0, "travelMinutes": 0},
    "assignments": [
        {"id": "a", "requestId": "r", "shelterId": "s", "teamId": "t", "stage": "proposed"}
    ],
    "unassigned": [],
}


def test_routes_keep_zero_distinct_from_unavailable_or_stale() -> None:
    rows = demo_matrix("demo-fixture", SNAPSHOT, NOW)
    edge = rows[0]
    assert edge["minutes"] == 0
    assert edge["source"] == "distance_fallback"
    assert len(usable_edges(rows, NOW)) == 2
    assert usable_edges([edge | {"availability": "UNREACHABLE", "minutes": None}], NOW) == {}
    assert usable_edges(rows, NOW + timedelta(minutes=30)) == {}
    with pytest.raises(ApiProblem):
        demo_matrix("production", SNAPSHOT, NOW)
    with pytest.raises(ValueError):
        usable_edges([edge, edge], NOW)


def test_independent_validation_rejects_teamless_assisted_plan_and_wrong_revision() -> None:
    edges = usable_edges(demo_matrix("demo-fixture", SNAPSHOT, NOW), NOW)
    assert validate_result(SNAPSHOT, RAW, edges)["assignments"][0]["mode"] == "ASSISTED"
    with pytest.raises(ApiProblem):
        validate_result(SNAPSHOT, RAW | {"snapshotVersion": 8}, edges)
    with pytest.raises(ApiProblem):
        validate_result(
            SNAPSHOT, RAW | {"assignments": [RAW["assignments"][0] | {"teamId": None}]}, edges
        )
    with pytest.raises(ApiProblem):
        validate_result(SNAPSHOT, RAW, {})
