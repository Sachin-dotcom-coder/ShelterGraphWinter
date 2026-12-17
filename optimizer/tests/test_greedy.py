"""Tests for the deterministic greedy baseline, including the H6 counterexample."""

from __future__ import annotations

from datetime import UTC, datetime
from pathlib import Path

from sheltergraph_optimizer.greedy import solve_greedy
from sheltergraph_optimizer.models import (
    Assignment,
    AssignmentStage,
    Plan,
    Request,
    Shelter,
    Snapshot,
    SolverStatus,
    SolverType,
    Team,
    TravelMatrix,
    TravelMatrixEntry,
    TravelSource,
    UnassignedReason,
)

FIXTURES_DIR = Path(__file__).resolve().parents[2] / "contracts" / "fixtures"


def _shelter(sid: str, capacity: int = 10, suit: list[str] | None = None, **kw: object) -> Shelter:
    data = {
        "id": sid, "name": sid, "lat": 0.0, "lng": 0.0, "capacity": capacity,
        "occupied": 0, "reserved": 0, "suitability": suit or ["general"],
        "status": "open", "version": 1,
    }  # fmt: skip
    return Shelter.model_validate({**data, **kw})


def _request(rid: str, size: int = 1, urgency: int = 3, minute: int = 0, **kw: object) -> Request:
    data = {
        "id": rid, "lat": 0.0, "lng": 0.0, "groupSize": size, "requirements": ["general"],
        "urgency": urgency, "createdAt": datetime(2026, 12, 17, 20, minute, tzinfo=UTC),
        "status": "requested", "version": 1,
    }  # fmt: skip
    return Request.model_validate({**data, **kw})


def _team(tid: str, seats: int = 4) -> Team:
    return Team(id=tid, lat=0.0, lng=0.0, seats=seats, available=True, version=1)


def _snap(
    shelters: list[Shelter],
    requests: list[Request],
    teams: list[Team],
    travel: dict[tuple[str, str], int],
    committed: list[Assignment] | None = None,
) -> Snapshot:
    entries = [
        TravelMatrixEntry(
            fromId=a, toId=b, minutes=m, reachable=True, source=TravelSource.DISTANCE_FALLBACK
        )
        for (a, b), m in travel.items()
    ]
    return Snapshot(
        snapshotVersion=1,
        generatedAt=datetime(2026, 12, 17, 21, tzinfo=UTC),
        shelters=shelters,
        requests=requests,
        teams=teams,
        committedAssignments=committed or [],
        travel=TravelMatrix(entries=entries),
    )


def test_empty_snapshot_returns_empty_feasible_plan() -> None:
    plan = solve_greedy(_snap([], [], [], {}))
    assert plan.assignments == []
    assert plan.unassigned == []
    assert plan.costBreakdown.weightedUnmatchedPeople == 0
    assert plan.solver == SolverType.GREEDY
    assert plan.solverStatus == SolverStatus.FEASIBLE


def test_h6_counterexample_matches_greedy_fixture() -> None:
    snapshot = Snapshot.model_validate_json(
        (FIXTURES_DIR / "snapshot_greedy_loses.json").read_text(encoding="utf-8")
    )
    expected = Plan.model_validate_json(
        (FIXTURES_DIR / "plan_greedy_loses_greedy.json").read_text(encoding="utf-8")
    )
    plan = solve_greedy(snapshot)
    assert plan.model_dump(exclude={"id", "runtimeMs"}) == expected.model_dump(
        exclude={"id", "runtimeMs"}
    )
    # Greedy fills shelter-A with the flexible request, stranding the women-only one.
    assert [a.requestId for a in plan.assignments] == ["request-1"]
    assert plan.assignments[0].shelterId == "shelter-A"
    assert plan.unassigned[0].requestId == "request-2"


def test_h6_optimal_fixture_serves_strictly_more_than_greedy() -> None:
    snapshot = Snapshot.model_validate_json(
        (FIXTURES_DIR / "snapshot_greedy_loses.json").read_text(encoding="utf-8")
    )
    optimal = Plan.model_validate_json(
        (FIXTURES_DIR / "plan_greedy_loses_optimal.json").read_text(encoding="utf-8")
    )
    greedy = solve_greedy(snapshot)
    assert len(optimal.assignments) > len(greedy.assignments)
    assert greedy.costBreakdown.weightedUnmatchedPeople > 0
    assert optimal.costBreakdown.weightedUnmatchedPeople == 0


def test_explanation_records_travel_free_beds_urgency_and_rejections() -> None:
    snapshot = _snap(
        [_shelter("a", 5), _shelter("b", 5, ["women"]), _shelter("c", 5, status="closed")],
        [_request("r1", 2, 4)],
        [_team("t1")],
        {("r1", "a"): 7, ("t1", "r1"): 3},
    )
    asg = solve_greedy(snapshot).assignments[0]
    assert asg.explanation is not None
    assert asg.explanation.travelMinutes == 7
    assert asg.explanation.freeBedsBefore == 5
    assert asg.explanation.urgency == 4
    assert {r.shelterId: r.reason for r in asg.explanation.rejected} == {
        "b": UnassignedReason.NO_COMPATIBLE_SHELTER,
        "c": UnassignedReason.NO_COMPATIBLE_SHELTER,
    }


def test_tie_breaking_urgency_then_created_at_then_id() -> None:
    # One bed: winner must be highest urgency, then earliest createdAt, then lowest id.
    travel = {(r, "s"): 1 for r in ("a", "b", "c", "d")}
    travel |= {(t, r): 1 for t in ("t1", "t2", "t3", "t4") for r in ("a", "b", "c", "d")}
    requests = [
        _request("b", urgency=3, minute=5),
        _request("a", urgency=3, minute=5),
        _request("c", urgency=3, minute=1),
        _request("d", urgency=2, minute=0),
    ]
    teams = [_team(f"t{i}") for i in range(1, 5)]
    plan = solve_greedy(_snap([_shelter("s", 1)], requests, teams, travel))
    assert [a.requestId for a in plan.assignments] == ["c"]
    assert {u.requestId for u in plan.unassigned} == {"a", "b", "d"}
    # Same input in different order gives the identical plan.
    shuffled = _snap([_shelter("s", 1)], list(reversed(requests)), teams, travel)
    assert solve_greedy(shuffled).assignments == plan.assignments


def test_equal_distance_shelters_break_ties_by_id() -> None:
    plan = solve_greedy(
        _snap(
            [_shelter("z"), _shelter("m")],
            [_request("r")],
            [_team("t")],
            {("r", "z"): 5, ("r", "m"): 5, ("t", "r"): 1},
        )
    )
    assert plan.assignments[0].shelterId == "m"


def test_indivisible_group_is_not_split_across_shelters() -> None:
    plan = solve_greedy(
        _snap(
            [_shelter("a", 2), _shelter("b", 2)],
            [_request("r", size=3)],
            [_team("t")],
            {("r", "a"): 1, ("r", "b"): 2, ("t", "r"): 1},
        )
    )
    assert plan.assignments == []
    assert plan.unassigned[0].reason == UnassignedReason.INSUFFICIENT_CAPACITY
    assert plan.costBreakdown.weightedUnmatchedPeople == 3 * 3


def test_incompatible_shelter_gives_no_compatible_shelter() -> None:
    plan = solve_greedy(
        _snap(
            [_shelter("a", suit=["general"])],
            [_request("r", requirements=["medical"])],
            [_team("t")],
            {("r", "a"): 1, ("t", "r"): 1},
        )
    )
    assert plan.unassigned[0].reason == UnassignedReason.NO_COMPATIBLE_SHELTER


def test_missing_route_gives_no_route() -> None:
    plan = solve_greedy(_snap([_shelter("a")], [_request("r")], [_team("t")], {("t", "r"): 1}))
    assert plan.unassigned[0].reason == UnassignedReason.NO_ROUTE


def test_no_team_releases_bed_and_reports_no_team() -> None:
    plan = solve_greedy(
        _snap(
            [_shelter("a", 3)],
            [_request("r1", urgency=5), _request("r2", size=2, urgency=4)],
            [_team("t", seats=1)],
            {("r1", "a"): 1, ("r2", "a"): 1, ("t", "r1"): 1, ("t", "r2"): 1},
        )
    )
    assert [a.requestId for a in plan.assignments] == ["r1"]
    assert plan.unassigned[0].reason == UnassignedReason.NO_TEAM


def test_one_trip_per_team() -> None:
    plan = solve_greedy(
        _snap(
            [_shelter("a", 10)],
            [_request("r1", urgency=5), _request("r2", urgency=4)],
            [_team("t")],
            {("r1", "a"): 1, ("r2", "a"): 1, ("t", "r1"): 1, ("t", "r2"): 1},
        )
    )
    assert len(plan.assignments) == 1
    assert plan.unassigned[0].reason == UnassignedReason.NO_TEAM


def test_committed_assignments_preserved_without_double_counting_beds() -> None:
    committed = Assignment(
        id="asg-old",
        requestId="old",
        shelterId="a",
        teamId="t1",
        stage=AssignmentStage.RESERVED,
        version=1,
    )
    # Capacity 3 with 2 beds already reserved for the committed assignment: 1 free.
    snapshot = _snap(
        [_shelter("a", 3, reserved=2)],
        [_request("old", size=2, status="reserved"), _request("new", size=1)],
        [_team("t1"), _team("t2")],
        {("new", "a"): 2, ("t2", "new"): 3, ("t1", "new"): 1},
        committed=[committed],
    )
    plan = solve_greedy(snapshot)
    assert plan.assignments[0] == committed
    new = plan.assignments[1]
    assert (new.requestId, new.shelterId, new.teamId) == ("new", "a", "t2")
    assert new.explanation is not None
    assert new.explanation.freeBedsBefore == 1
    assert plan.costBreakdown.travelMinutes == 5
