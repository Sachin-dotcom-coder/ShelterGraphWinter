"""Tests for stage-2 dispatch (team assignment) and dynamic replanning."""

from __future__ import annotations

import itertools
import random
from datetime import UTC, datetime
from types import SimpleNamespace

import pytest
from ortools.sat.python import cp_model

from sheltergraph_optimizer import dispatch as dispatch_module
from sheltergraph_optimizer.dispatch import (
    DispatchState,
    assign_dispatch,
    awaiting_pickup,
    dispatch_state,
    undispatched_reasons,
)
from sheltergraph_optimizer.models import (
    Assignment,
    AssignmentStage,
    Request,
    Shelter,
    Snapshot,
    SolverStatus,
    Team,
    TravelMatrix,
    TravelMatrixEntry,
    TravelSource,
    UnassignedReason,
)
from sheltergraph_optimizer.placement import solve_placement
from sheltergraph_optimizer.replan import FlagReason, replan
from sheltergraph_optimizer.validate import validate_plan


def _shelter(sid: str, capacity: int = 50, **kw: object) -> Shelter:
    data = {
        "id": sid, "name": sid, "lat": 0.0, "lng": 0.0, "capacity": capacity,
        "occupied": 0, "reserved": 0, "suitability": ["general"],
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


def _team(tid: str, seats: int = 4, available: bool = True) -> Team:
    return Team(id=tid, lat=0.0, lng=0.0, seats=seats, available=available, version=1)


def _assignment(
    aid: str, rid: str, sid: str, stage: AssignmentStage, team: str | None = None
) -> Assignment:
    return Assignment(id=aid, requestId=rid, shelterId=sid, teamId=team, stage=stage, version=1)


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


def _by_request(plan_assignments: list[Assignment]) -> dict[str, str | None]:
    return {a.requestId: a.teamId for a in plan_assignments}


def _run(snapshot: Snapshot):  # type: ignore[no-untyped-def]
    placed = solve_placement(snapshot)
    return placed, assign_dispatch(snapshot, placed)


def test_no_teams_leaves_everything_awaiting_pickup() -> None:
    snap = _snap([_shelter("s1")], [_request("r1"), _request("r2")], [], {
        ("r1", "s1"): 5, ("r2", "s1"): 6,
    })  # fmt: skip
    _, plan = _run(snap)
    assert all(dispatch_state(a) == DispatchState.AWAITING_PICKUP for a in plan.assignments)
    assert len(awaiting_pickup(plan)) == 2
    assert {u.reason for u in undispatched_reasons(snap, plan)} == {UnassignedReason.NO_TEAM}
    assert validate_plan(snap, plan) == []


def test_seat_capacity_is_enforced() -> None:
    snap = _snap([_shelter("s1")], [_request("r1", size=3)], [_team("t1", seats=2)], {
        ("r1", "s1"): 5, ("t1", "r1"): 1,
    })  # fmt: skip
    _, plan = _run(snap)
    assert plan.assignments[0].teamId is None


def test_one_trip_per_team_urgent_group_gets_the_vehicle() -> None:
    snap = _snap(
        [_shelter("s1")],
        [_request("low", urgency=1), _request("high", urgency=5)],
        [_team("t1")],
        {("low", "s1"): 5, ("high", "s1"): 5, ("t1", "low"): 1, ("t1", "high"): 9},
    )
    _, plan = _run(snap)
    assert _by_request(plan.assignments) == {"low": None, "high": "t1"}


def test_unavailable_and_unreachable_teams_are_skipped() -> None:
    snap = _snap(
        [_shelter("s1")],
        [_request("r1")],
        [_team("off", available=False), _team("far")],
        {("r1", "s1"): 5, ("off", "r1"): 1},  # "far" has no route
    )
    _, plan = _run(snap)
    assert plan.assignments[0].teamId is None


def test_global_matching_beats_nearest_team_greedy() -> None:
    snap = _snap(
        [_shelter("s1")],
        [_request("r1", urgency=5), _request("r2", urgency=4)],
        [_team("t1"), _team("t2")],
        {
            ("r1", "s1"): 3, ("r2", "s1"): 3,
            ("t1", "r1"): 1, ("t2", "r1"): 2,
            ("t1", "r2"): 2, ("t2", "r2"): 100,
        },
    )  # fmt: skip
    placed, plan = _run(snap)
    assert _by_request(plan.assignments) == {"r1": "t2", "r2": "t1"}
    assert plan.costBreakdown.travelMinutes == 3 + 3 + 2 + 2
    assert plan.solverStatus == SolverStatus.OPTIMAL
    # placements untouched
    assert [(a.requestId, a.shelterId) for a in placed.assignments] == [
        (a.requestId, a.shelterId) for a in plan.assignments
    ]


def test_coverage_beats_travel() -> None:
    # t_big is the only team that fits r_big; t_small is nearer to r_small. Serving both wins.
    snap = _snap(
        [_shelter("s1")],
        [_request("r_big", size=4, urgency=3), _request("r_small", size=1, urgency=3)],
        [_team("t_big", seats=4), _team("t_small", seats=1)],
        {
            ("r_big", "s1"): 1, ("r_small", "s1"): 1,
            ("t_big", "r_big"): 50, ("t_big", "r_small"): 1,
            ("t_small", "r_small"): 40,
        },
    )  # fmt: skip
    _, plan = _run(snap)
    assert _by_request(plan.assignments) == {"r_big": "t_big", "r_small": "t_small"}


def test_frozen_commitments_are_copied_and_their_team_stays_busy() -> None:
    frozen = _assignment("a-frozen", "r1", "s1", AssignmentStage.PICKED_UP, team="t1")
    snap = _snap(
        [_shelter("s1", reserved=1)],
        [_request("r1", status="picked_up"), _request("r2")],
        [_team("t1"), _team("t2")],
        {("r2", "s1"): 4, ("t1", "r2"): 1, ("t2", "r2"): 30},
        committed=[frozen],
    )
    _, plan = _run(snap)
    assert frozen in plan.assignments
    assert _by_request(plan.assignments)["r2"] == "t2"  # t1 is busy even though closer


def test_pending_team_is_kept_when_equally_good() -> None:
    pending = _assignment("a-old", "r1", "s1", AssignmentStage.PROPOSED, team="t2")
    snap = _snap(
        [_shelter("s1")],
        [_request("r1")],
        [_team("t1"), _team("t2")],
        {("r1", "s1"): 4, ("t1", "r1"): 10, ("t2", "r1"): 10},
        committed=[pending],
    )
    _, plan = _run(snap)
    assert plan.assignments[0].teamId == "t2"
    assert plan.costBreakdown.churn == 0


def test_pending_team_is_dropped_when_much_better_team_exists() -> None:
    pending = _assignment("a-old", "r1", "s1", AssignmentStage.PROPOSED, team="t2")
    snap = _snap(
        [_shelter("s1")],
        [_request("r1")],
        [_team("t1"), _team("t2")],
        {("r1", "s1"): 4, ("t1", "r1"): 1, ("t2", "r1"): 30},
        committed=[pending],
    )
    _, plan = _run(snap)
    assert plan.assignments[0].teamId == "t1"
    assert plan.costBreakdown.churn == 1


def test_stale_plan_version_and_invalid_plan_are_rejected() -> None:
    snap = _snap([_shelter("s1")], [_request("r1")], [_team("t1")], {
        ("r1", "s1"): 1, ("t1", "r1"): 1,
    })  # fmt: skip
    placed = solve_placement(snap)
    with pytest.raises(ValueError, match="snapshotVersion"):
        assign_dispatch(snap, placed.model_copy(update={"snapshotVersion": 9}))
    bad = placed.model_copy(update={"assignments": placed.assignments * 2})
    with pytest.raises(ValueError, match="invalid"):
        assign_dispatch(snap, bad)


def test_empty_snapshot() -> None:
    snap = _snap([], [], [], {})
    _, plan = _run(snap)
    assert plan.assignments == []
    assert plan.solverStatus == SolverStatus.OPTIMAL


def test_timeout_without_incumbent_returns_validated_greedy_fallback(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    class _Stalled:
        def __init__(self) -> None:
            self.parameters = SimpleNamespace()

        def solve(self, model: object) -> int:
            return cp_model.UNKNOWN

    snap = _snap([_shelter("s1")], [_request("r1")], [_team("t1")], {
        ("r1", "s1"): 2, ("t1", "r1"): 3,
    })  # fmt: skip
    placed = solve_placement(snap)
    monkeypatch.setattr(dispatch_module.cp_model, "CpSolver", _Stalled)
    plan = assign_dispatch(snap, placed)
    assert plan.solverStatus == SolverStatus.TIMEOUT_FALLBACK
    assert plan.assignments[0].teamId == "t1"
    assert validate_plan(snap, plan) == []


def _brute_force(
    requests: list[Request], teams: list[Team], minutes: dict[tuple[str, str], int]
) -> tuple[int, int]:
    """Lexicographic (weighted undispatched, trip minutes) optimum over all injective maps."""
    best: tuple[int, int] | None = None
    options = [[None, *teams] for _ in requests]
    for combo in itertools.product(*options):
        used = [t.id for t in combo if t is not None]
        if len(used) != len(set(used)):
            continue
        weighted = trip = 0
        ok = True
        for r, t in zip(requests, combo, strict=True):
            if t is None:
                weighted += r.urgency * r.groupSize
            elif t.seats < r.groupSize or (t.id, r.id) not in minutes:
                ok = False
                break
            else:
                trip += minutes[(t.id, r.id)]
        if ok and (best is None or (weighted, trip) < best):
            best = (weighted, trip)
    assert best is not None
    return best


@pytest.mark.parametrize("seed", range(25))
def test_random_tiny_instances_match_brute_force(seed: int) -> None:
    rng = random.Random(seed)
    n_r, n_t = rng.randint(1, 4), rng.randint(0, 3)
    requests = [
        _request(f"r{i}", size=rng.randint(1, 3), urgency=rng.randint(1, 5), minute=i)
        for i in range(n_r)
    ]
    teams = [_team(f"t{i}", seats=rng.randint(1, 4)) for i in range(n_t)]
    travel: dict[tuple[str, str], int] = {(r.id, "s1"): rng.randint(1, 9) for r in requests}
    for t in teams:
        for r in requests:
            if rng.random() < 0.8:
                travel[(t.id, r.id)] = rng.randint(1, 20)
    snap = _snap([_shelter("s1", capacity=100)], requests, teams, travel)
    placed, plan = _run(snap)

    assert validate_plan(snap, plan) == []
    assert plan.solverStatus == SolverStatus.OPTIMAL
    by_req = {r.id: r for r in requests}
    team_by_id = {t.id: t for t in teams}
    weighted = sum(
        by_req[a.requestId].urgency * by_req[a.requestId].groupSize
        for a in plan.assignments
        if a.teamId is None
    )
    trip = sum(travel[(a.teamId, a.requestId)] for a in plan.assignments if a.teamId is not None)
    assert all(
        team_by_id[a.teamId].seats >= by_req[a.requestId].groupSize
        for a in plan.assignments
        if a.teamId is not None
    )
    assert (weighted, trip) == _brute_force(requests, teams, travel)
    assert [a.shelterId for a in placed.assignments] == [a.shelterId for a in plan.assignments]


def test_dispatch_is_deterministic() -> None:
    requests = [_request(f"r{i}", urgency=3, minute=i) for i in range(6)]
    teams = [_team(f"t{i}") for i in range(4)]
    travel = {(r.id, "s1"): 2 for r in requests}
    travel.update({(t.id, r.id): 5 for t in teams for r in requests})  # all ties
    snap = _snap([_shelter("s1")], requests, teams, travel)
    placed = solve_placement(snap)
    first = assign_dispatch(snap, placed)
    for _ in range(3):
        again = assign_dispatch(snap, placed)
        assert _by_request(again.assignments) == _by_request(first.assignments)


# ----------------------------------------------------------------- replanning


def test_shelter_closure_moves_pending_assignment_and_never_keeps_closed_shelter() -> None:
    pending = _assignment("a-old", "r1", "s1", AssignmentStage.PROPOSED, team="t1")
    snap = _snap(
        [_shelter("s1", status="closed"), _shelter("s2")],
        [_request("r1")],
        [_team("t1")],
        {("r1", "s1"): 1, ("r1", "s2"): 20, ("t1", "r1"): 2},
        committed=[pending],
    )
    result = replan(snap)
    (a,) = result.plan.assignments
    assert a.shelterId == "s2" and a.teamId == "t1"
    assert result.plan.costBreakdown.churn == 1
    assert validate_plan(snap, result.plan) == []
    assert result.flagged == []


def test_closure_flags_but_does_not_move_confirmed_reservation() -> None:
    frozen = _assignment("a-res", "r1", "s1", AssignmentStage.RESERVED)
    snap = _snap(
        [_shelter("s1", status="closed", reserved=1), _shelter("s2")],
        [_request("r1", status="reserved"), _request("r2")],
        [_team("t1")],
        {("r2", "s2"): 5, ("t1", "r2"): 3},
        committed=[frozen],
    )
    result = replan(snap)
    assert frozen in result.plan.assignments
    assert [(f.assignment.id, f.reason) for f in result.flagged] == [
        ("a-res", FlagReason.SHELTER_CLOSED)
    ]
    assert validate_plan(snap, result.plan) == []


def test_new_request_arrival_keeps_existing_pending_when_nothing_better() -> None:
    pending = _assignment("a-old", "r1", "s1", AssignmentStage.PROPOSED, team="t1")
    snap = _snap(
        [_shelter("s1"), _shelter("s2")],
        [_request("r1"), _request("r-new", minute=5)],
        [_team("t1"), _team("t2")],
        {
            ("r1", "s1"): 4, ("r1", "s2"): 9, ("r-new", "s1"): 4, ("r-new", "s2"): 9,
            ("t1", "r1"): 3, ("t2", "r1"): 3, ("t1", "r-new"): 3, ("t2", "r-new"): 3,
        },
        committed=[pending],
    )  # fmt: skip
    result = replan(snap)
    by_req = {a.requestId: a for a in result.plan.assignments}
    assert by_req["r1"].shelterId == "s1" and by_req["r1"].teamId == "t1"
    assert by_req["r-new"].teamId == "t2"
    assert result.plan.costBreakdown.churn == 0
    assert result.plan.solverStatus == SolverStatus.OPTIMAL


def test_cancelled_request_with_confirmed_assignment_is_flagged() -> None:
    frozen = _assignment("a-res", "r1", "s1", AssignmentStage.RESERVED)
    snap = _snap(
        [_shelter("s1", reserved=1)],
        [_request("r1", status="cancelled")],
        [],
        {},
        committed=[frozen],
    )
    result = replan(snap)
    assert [f.reason for f in result.flagged] == [FlagReason.REQUEST_CANCELLED]
