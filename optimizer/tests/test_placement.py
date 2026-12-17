"""Tests for the CP-SAT placement optimizer and the independent plan validator."""

from __future__ import annotations

import itertools
import random
import time
from datetime import UTC, datetime
from pathlib import Path

import pytest

from sheltergraph_optimizer.greedy import solve_greedy
from sheltergraph_optimizer.models import (
    Assignment,
    AssignmentStage,
    CostBreakdown,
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
    UnassignedItem,
    UnassignedReason,
)
from sheltergraph_optimizer.placement import _timeout_fallback, solve_placement
from sheltergraph_optimizer.validate import validate_plan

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
    travel: dict[tuple[str, str], int],
    teams: list[Team] | None = None,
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
        teams=teams or [],
        committedAssignments=committed or [],
        travel=TravelMatrix(entries=entries),
    )


def _brute_force(snapshot: Snapshot) -> tuple[int, int]:
    """Lexicographic optimum (weighted unmatched, travel) by exhaustive enumeration."""
    shelters = sorted(snapshot.shelters, key=lambda s: s.id)
    minutes = {(e.fromId, e.toId): e.minutes for e in snapshot.travel.entries if e.reachable}
    free = {s.id: max(0, s.capacity - s.occupied - s.reserved) for s in shelters}
    requests = list(snapshot.requests)
    options: list[list[Shelter | None]] = []
    for r in requests:
        opts: list[Shelter | None] = [None]
        for s in shelters:
            compatible = s.status == "open" and set(r.requirements) <= set(s.suitability)
            if compatible and (r.id, s.id) in minutes:
                opts.append(s)
        options.append(opts)
    best: tuple[int, int] | None = None
    for choice in itertools.product(*options):
        load = dict.fromkeys(free, 0)
        weighted = 0
        travel = 0
        for r, s in zip(requests, choice, strict=True):
            if s is None:
                weighted += r.urgency * r.groupSize
            else:
                load[s.id] += r.groupSize
                travel += minutes[(r.id, s.id)]
        if any(load[sid] > free[sid] for sid in free):
            continue
        key = (weighted, travel)
        if best is None or key < best:
            best = key
    assert best is not None
    return best


# --- H6 counterexample -----------------------------------------------------------------------


def test_h6_counterexample_cpsat_serves_everyone_greedy_does_not() -> None:
    snapshot = Snapshot.model_validate_json(
        (FIXTURES_DIR / "snapshot_greedy_loses.json").read_text(encoding="utf-8")
    )
    plan = solve_placement(snapshot)
    assert plan.solver == SolverType.CPSAT
    assert plan.solverStatus == SolverStatus.OPTIMAL
    assert plan.unassigned == []
    assert plan.costBreakdown.weightedUnmatchedPeople == 0
    placed = {a.requestId: a.shelterId for a in plan.assignments}
    assert placed == {"request-1": "shelter-B", "request-2": "shelter-A"}
    assert solve_greedy(snapshot).costBreakdown.weightedUnmatchedPeople > 0


# --- hard constraints ------------------------------------------------------------------------


def test_indivisible_group_is_never_split() -> None:
    plan = solve_placement(
        _snap(
            [_shelter("a", 2), _shelter("b", 2)],
            [_request("r", size=3)],
            {("r", "a"): 1, ("r", "b"): 2},
        )
    )
    assert plan.assignments == []
    assert plan.unassigned == [
        UnassignedItem(requestId="r", reason=UnassignedReason.INSUFFICIENT_CAPACITY)
    ]
    assert plan.costBreakdown.weightedUnmatchedPeople == 3 * 3


def test_capacity_is_capacity_minus_occupied_and_reserved() -> None:
    plan = solve_placement(
        _snap(
            [_shelter("a", 5, occupied=2, reserved=2)],
            [_request("r1", size=1, urgency=5), _request("r2", size=2, urgency=4)],
            {("r1", "a"): 1, ("r2", "a"): 1},
        )
    )
    assert [a.requestId for a in plan.assignments] == ["r1"]
    assert plan.assignments[0].explanation is not None
    assert plan.assignments[0].explanation.freeBedsBefore == 1  # 5 - 2 occupied - 2 reserved
    assert plan.unassigned[0].requestId == "r2"


def test_incompatible_and_closed_shelters_are_excluded() -> None:
    plan = solve_placement(
        _snap(
            [
                _shelter("closed", 5, status="closed"),
                _shelter("general", 5, ["general"]),
                _shelter("medical", 5, ["medical"]),
            ],
            [_request("r", requirements=["medical"])],
            {("r", "closed"): 1, ("r", "general"): 1, ("r", "medical"): 9},
        )
    )
    assert [(a.requestId, a.shelterId) for a in plan.assignments] == [("r", "medical")]


def test_no_compatible_shelter_reason() -> None:
    plan = solve_placement(
        _snap([_shelter("a")], [_request("r", requirements=["medical"])], {("r", "a"): 1})
    )
    assert plan.unassigned[0].reason == UnassignedReason.NO_COMPATIBLE_SHELTER


def test_missing_route_reason() -> None:
    plan = solve_placement(_snap([_shelter("a")], [_request("r")], {}))
    assert plan.unassigned[0].reason == UnassignedReason.NO_ROUTE


def test_negative_capacity_input_is_rejected() -> None:
    bad = _shelter("a").model_copy(update={"capacity": -1})
    with pytest.raises(ValueError, match="negative"):
        solve_placement(_snap([bad], [_request("r")], {("r", "a"): 1}))


def test_confirmed_allocations_reserve_beds_and_are_not_reassigned() -> None:
    committed = Assignment(
        id="asg-old", requestId="old", shelterId="a", teamId=None,
        stage=AssignmentStage.RESERVED, version=1,
    )  # fmt: skip
    plan = solve_placement(
        _snap(
            [_shelter("a", 3, reserved=2)],
            [_request("old", size=2, status="reserved"), _request("new", size=1)],
            {("new", "a"): 2},
            committed=[committed],
        )
    )
    assert plan.assignments[0] == committed
    assert [a.requestId for a in plan.assignments] == ["old", "new"]
    assert plan.costBreakdown.travelMinutes == 2


# --- objective -------------------------------------------------------------------------------


def test_urgency_dominates_travel_lexicographically() -> None:
    # One bed. The urgent group is 50 minutes away; the non-urgent one is 1 minute away.
    plan = solve_placement(
        _snap(
            [_shelter("a", 2)],
            [_request("near", size=2, urgency=1), _request("far", size=2, urgency=5)],
            {("near", "a"): 1, ("far", "a"): 50},
        )
    )
    assert [a.requestId for a in plan.assignments] == ["far"]
    assert plan.costBreakdown.weightedUnmatchedPeople == 1 * 2


def test_pending_churn_is_penalised_when_travel_saving_is_smaller() -> None:
    pending = Assignment(
        id="asg-pending", requestId="r", shelterId="a", teamId=None,
        stage=AssignmentStage.PROPOSED, version=1,
    )  # fmt: skip
    plan = solve_placement(
        _snap(
            [_shelter("a", 5), _shelter("b", 5)],
            [_request("r", status="planned")],
            {("r", "a"): 5, ("r", "b"): 3},
            committed=[pending],
        )
    )
    # Staying at "a" costs 5 travel; moving to "b" costs 3 travel + 1 churn = 4.
    assert [(a.requestId, a.shelterId) for a in plan.assignments] == [("r", "b")]
    assert plan.costBreakdown.churn == 1
    assert plan.costBreakdown.travelMinutes == 3


def test_pending_request_stays_put_when_move_is_not_worth_it() -> None:
    pending = Assignment(
        id="asg-pending", requestId="r", shelterId="a", teamId=None,
        stage=AssignmentStage.PROPOSED, version=1,
    )  # fmt: skip
    plan = solve_placement(
        _snap(
            [_shelter("a", 5), _shelter("b", 5)],
            [_request("r", status="planned")],
            {("r", "a"): 1, ("r", "b"): 1},
            committed=[pending],
        )
    )
    assert plan.assignments[0].shelterId == "a"
    assert plan.costBreakdown.churn == 0


# --- randomized oracle -----------------------------------------------------------------------


def _random_snapshot(rng: random.Random) -> Snapshot:
    shelters = [
        _shelter(
            f"s{i}",
            capacity=rng.randint(0, 4),
            suit=rng.sample(["general", "women"], k=rng.randint(1, 2)),
            status=rng.choice(["open", "open", "open", "closed"]),
        )
        for i in range(rng.randint(1, 3))
    ]
    requests = [
        _request(
            f"r{j}",
            size=rng.randint(1, 3),
            urgency=rng.randint(1, 5),
            minute=j,
            requirements=[rng.choice(["general", "women"])],
        )
        for j in range(rng.randint(1, 5))
    ]
    travel: dict[tuple[str, str], int] = {}
    for r in requests:
        for s in shelters:
            if rng.random() < 0.85:
                travel[(r.id, s.id)] = rng.randint(1, 20)
    return _snap(shelters, requests, travel)


@pytest.mark.parametrize("seed", range(40))
def test_cpsat_matches_brute_force_lexicographic_optimum(seed: int) -> None:
    snapshot = _random_snapshot(random.Random(seed))
    plan = solve_placement(snapshot, time_limit_ms=10_000)
    assert plan.solverStatus == SolverStatus.OPTIMAL
    assert validate_plan(snapshot, plan) == []
    got = (plan.costBreakdown.weightedUnmatchedPeople, plan.costBreakdown.travelMinutes)
    assert got == _brute_force(snapshot)


# --- timeout fallback ------------------------------------------------------------------------


def test_timeout_fallback_is_validated_and_never_labelled_optimal() -> None:
    snapshot = Snapshot.model_validate_json(
        (FIXTURES_DIR / "snapshot_greedy_loses.json").read_text(encoding="utf-8")
    )
    plan = _timeout_fallback(snapshot, time.perf_counter())
    assert plan.solverStatus == SolverStatus.TIMEOUT_FALLBACK
    assert validate_plan(snapshot, plan) == []


# --- validator -------------------------------------------------------------------------------


def _plan(
    snapshot: Snapshot,
    assignments: list[Assignment],
    unassigned: list[UnassignedItem] | None = None,
) -> Plan:
    cost = CostBreakdown(weightedUnmatchedPeople=0, travelMinutes=0, churn=0)
    return Plan(
        id="p",
        snapshotVersion=snapshot.snapshotVersion,
        assignments=assignments,
        unassigned=unassigned or [],
        costBreakdown=cost,
        solverStatus=SolverStatus.FEASIBLE,
        solver=SolverType.GREEDY,
        runtimeMs=0,
    )


def _asg(rid: str, sid: str, team: str | None = None, aid: str | None = None) -> Assignment:
    return Assignment(
        id=aid or f"a-{rid}", requestId=rid, shelterId=sid, teamId=team,
        stage=AssignmentStage.PROPOSED, version=1,
    )  # fmt: skip


def test_validator_accepts_clean_plan() -> None:
    snap = _snap([_shelter("a", 2)], [_request("r", size=2)], {("r", "a"): 1}, [_team("t", 2)])
    assert validate_plan(snap, _plan(snap, [_asg("r", "a", "t")])) == []


def test_validator_flags_over_allocation() -> None:
    snap = _snap([_shelter("a", 2)], [_request("r1", size=2), _request("r2", size=1)], {})
    errors = validate_plan(snap, _plan(snap, [_asg("r1", "a"), _asg("r2", "a")]))
    assert any("over-allocated" in e for e in errors)


def test_validator_flags_duplicate_and_split_requests() -> None:
    snap = _snap([_shelter("a", 5), _shelter("b", 5)], [_request("r", size=1)], {})
    errors = validate_plan(snap, _plan(snap, [_asg("r", "a", aid="x1"), _asg("r", "b", aid="x2")]))
    assert any("assigned 2 times" in e for e in errors)


def test_validator_flags_closed_shelter_and_unmet_requirement() -> None:
    snap = _snap(
        [_shelter("closed", 5, status="closed"), _shelter("gen", 5, ["general"])],
        [_request("r1"), _request("r2", requirements=["women"])],
        {},
    )
    errors = validate_plan(snap, _plan(snap, [_asg("r1", "closed"), _asg("r2", "gen")]))
    assert any("not open" in e for e in errors)
    assert any("requirements not met" in e for e in errors)


def test_validator_flags_team_seating_and_reuse() -> None:
    snap = _snap(
        [_shelter("a", 9)], [_request("r1", size=3), _request("r2", size=1)], {}, [_team("t", 2)]
    )
    errors = validate_plan(snap, _plan(snap, [_asg("r1", "a", "t"), _asg("r2", "a", "t")]))
    assert any("seats" in e for e in errors)
    assert any("one trip per team" in e for e in errors)


def test_validator_flags_version_mismatch_and_silent_drops() -> None:
    snap = _snap([_shelter("a", 5)], [_request("r1"), _request("r2")], {})
    plan = _plan(snap, [_asg("r1", "a")]).model_copy(update={"snapshotVersion": 7})
    errors = validate_plan(snap, plan)
    assert any("snapshotVersion mismatch" in e for e in errors)
    assert any("r2 neither assigned nor unassigned" in e for e in errors)


def test_validator_flags_request_both_assigned_and_unassigned() -> None:
    snap = _snap([_shelter("a", 5)], [_request("r")], {})
    plan = _plan(
        snap, [_asg("r", "a")], [UnassignedItem(requestId="r", reason=UnassignedReason.NO_ROUTE)]
    )
    assert any("both assigned and unassigned" in e for e in validate_plan(snap, plan))
