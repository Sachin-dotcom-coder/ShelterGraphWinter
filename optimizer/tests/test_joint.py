"""Tests for the joint placement + dispatch model."""

from __future__ import annotations

import itertools
import random
from datetime import UTC, datetime
from types import SimpleNamespace

import pytest
from ortools.sat.python import cp_model

from sheltergraph_optimizer.dispatch import assign_dispatch
from sheltergraph_optimizer.joint import solve_joint
from sheltergraph_optimizer.models import (
    Assignment,
    AssignmentStage,
    Plan,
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


def _served_weight(snapshot: Snapshot, plan: Plan) -> int:
    req = {r.id: r for r in snapshot.requests}
    return sum(
        req[a.requestId].urgency * req[a.requestId].groupSize
        for a in plan.assignments
        if a.teamId is not None
    )


def test_joint_beats_sequential_when_the_urgent_group_has_no_vehicle() -> None:
    # One 2-bed shelter. The urgent group needs 2 seats but the only team has 1 seat.
    # Sequential placement gives the bed to the urgent group, which then can never be collected.
    snap = _snap(
        [_shelter("s1", capacity=2)],
        [_request("urgent", size=2, urgency=5), _request("small", size=2, urgency=1, minute=1)],
        [_team("t1", seats=2), _team("t2", seats=1)],
        {
            ("urgent", "s1"): 3, ("small", "s1"): 3,
            ("t1", "small"): 2, ("t2", "urgent"): 1,
        },
    )  # fmt: skip
    sequential = assign_dispatch(snap, solve_placement(snap))
    joint = solve_joint(snap)
    assert _served_weight(snap, sequential) == 0
    assert _served_weight(snap, joint) == 2
    assert [a.requestId for a in joint.assignments] == ["small"]
    assert joint.solverStatus == SolverStatus.OPTIMAL
    assert validate_plan(snap, joint) == []


def test_every_placed_request_has_a_team_and_no_team_reason_is_reported() -> None:
    snap = _snap(
        [_shelter("s1")],
        [_request("r1"), _request("r2", minute=1)],
        [_team("t1")],
        {("r1", "s1"): 2, ("r2", "s1"): 2, ("t1", "r1"): 1, ("t1", "r2"): 1},
    )
    plan = solve_joint(snap)
    assert all(a.teamId is not None for a in plan.assignments)
    assert len(plan.assignments) == 1 and len(plan.unassigned) == 1


def test_request_nobody_can_collect_is_unassigned_no_team() -> None:
    snap = _snap(
        [_shelter("s1")], [_request("r1", size=3)], [_team("t1", seats=2)],
        {("r1", "s1"): 2, ("t1", "r1"): 1},
    )  # fmt: skip
    plan = solve_joint(snap)
    assert plan.assignments == []
    assert [(u.requestId, u.reason) for u in plan.unassigned] == [("r1", UnassignedReason.NO_TEAM)]


def test_capacity_reason_wins_over_no_team() -> None:
    snap = _snap([_shelter("s1", capacity=1)], [_request("r1", size=3)], [], {("r1", "s1"): 2})
    (item,) = solve_joint(snap).unassigned
    assert item.reason == UnassignedReason.INSUFFICIENT_CAPACITY


def test_frozen_commitment_kept_and_its_team_is_busy() -> None:
    frozen = Assignment(
        id="a-f", requestId="r1", shelterId="s1", teamId="t1",
        stage=AssignmentStage.PICKED_UP, version=1,
    )  # fmt: skip
    snap = _snap(
        [_shelter("s1", reserved=1)],
        [_request("r1", status="picked_up"), _request("r2")],
        [_team("t1"), _team("t2")],
        {("r2", "s1"): 3, ("t1", "r2"): 1, ("t2", "r2"): 20},
        committed=[frozen],
    )
    plan = solve_joint(snap)
    assert frozen in plan.assignments
    other = next(a for a in plan.assignments if a.requestId == "r2")
    assert other.teamId == "t2"


def test_closure_moves_pending_and_counts_shelter_and_team_churn() -> None:
    pending = Assignment(
        id="a-old", requestId="r1", shelterId="s1", teamId="t1",
        stage=AssignmentStage.PROPOSED, version=1,
    )  # fmt: skip
    snap = _snap(
        [_shelter("s1", status="closed"), _shelter("s2")],
        [_request("r1")],
        [_team("t1"), _team("t2")],
        {("r1", "s1"): 1, ("r1", "s2"): 9, ("t1", "r1"): 30, ("t2", "r1"): 1},
        committed=[pending],
    )
    (a,) = solve_joint(snap).assignments
    assert (a.shelterId, a.teamId) == ("s2", "t2")


def test_timeout_without_incumbent_returns_validated_fallback(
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
    monkeypatch.setattr("sheltergraph_optimizer.joint.cp_model.CpSolver", _Stalled)
    plan = solve_joint(snap)
    assert plan.solverStatus == SolverStatus.TIMEOUT_FALLBACK
    assert validate_plan(snap, plan) == []


def test_empty_snapshot() -> None:
    plan = solve_joint(_snap([], [], [], {}))
    assert plan.assignments == [] and plan.solverStatus == SolverStatus.OPTIMAL


def _brute_force(snapshot: Snapshot) -> tuple[int, int]:
    """Lexicographic (weighted unserved, shelter+team minutes) optimum by full enumeration."""
    minutes = {(e.fromId, e.toId): e.minutes for e in snapshot.travel.entries if e.reachable}
    free = {s.id: s.capacity - s.occupied - s.reserved for s in snapshot.shelters}
    reqs = list(snapshot.requests)
    options = [[None, *itertools.product(snapshot.shelters, snapshot.teams)] for _ in reqs]
    best: tuple[int, int] | None = None
    for combo in itertools.product(*options):
        load: dict[str, int] = {}
        used: list[str] = []
        weighted = trip = 0
        ok = True
        for r, choice in zip(reqs, combo, strict=True):
            if choice is None:
                weighted += r.urgency * r.groupSize
                continue
            s, t = choice
            if (
                s.status != "open"
                or not set(r.requirements) <= set(s.suitability)
                or (r.id, s.id) not in minutes
                or t.seats < r.groupSize
                or (t.id, r.id) not in minutes
            ):
                ok = False
                break
            load[s.id] = load.get(s.id, 0) + r.groupSize
            used.append(t.id)
            trip += minutes[(r.id, s.id)] + minutes[(t.id, r.id)]
        if not ok or len(used) != len(set(used)) or any(load[k] > free[k] for k in load):
            continue
        if best is None or (weighted, trip) < best:
            best = (weighted, trip)
    assert best is not None
    return best


@pytest.mark.parametrize("seed", range(30))
def test_random_tiny_instances_match_brute_force_and_dominate_sequential(seed: int) -> None:
    rng = random.Random(seed)
    shelters = [_shelter(f"s{i}", capacity=rng.randint(1, 5)) for i in range(rng.randint(1, 2))]
    requests = [
        _request(f"r{i}", size=rng.randint(1, 3), urgency=rng.randint(1, 5), minute=i)
        for i in range(rng.randint(1, 3))
    ]
    teams = [_team(f"t{i}", seats=rng.randint(1, 4)) for i in range(rng.randint(0, 2))]
    travel: dict[tuple[str, str], int] = {}
    for r in requests:
        for s in shelters:
            if rng.random() < 0.85:
                travel[(r.id, s.id)] = rng.randint(1, 9)
        for t in teams:
            if rng.random() < 0.85:
                travel[(t.id, r.id)] = rng.randint(1, 9)
    snap = _snap(shelters, requests, teams, travel)

    plan = solve_joint(snap)
    assert validate_plan(snap, plan) == []
    assert plan.solverStatus == SolverStatus.OPTIMAL
    assert all(a.teamId is not None for a in plan.assignments)
    total = sum(r.urgency * r.groupSize for r in requests)
    served = _served_weight(snap, plan)
    minutes = {k: v for k, v in travel.items()}
    trip = sum(
        minutes[(a.requestId, a.shelterId)] + minutes[(a.teamId, a.requestId)]
        for a in plan.assignments
        if a.teamId
    )
    assert (total - served, trip) == _brute_force(snap)
    sequential = assign_dispatch(snap, solve_placement(snap))
    assert served >= _served_weight(snap, sequential)
