"""Stage 2: assign rescue teams (vehicles) to groups already placed in shelters.

Input is a ``Plan`` whose assignments say *where* each group goes (stage 1, ``placement.py``).
This stage decides *who drives them*. Placement-only assignments carry ``teamId=None`` and mean
"awaiting pickup"; once a team is attached the assignment is "dispatched".

Model (at most one trip per team in the MVP, no multi-stop routing):
    y[a, t] in {0, 1}   team t carries the group of assignment a (only for feasible pairs)
    d[a]    in {0, 1}   assignment a stays undispatched (awaiting pickup)
    sum_t y[a, t] + d[a] = 1          each placed group has at most one vehicle
    sum_a y[a, t]        <= 1         each team makes at most one trip
    y[a, t] exists only if team.seats >= groupSize, team is available and not already busy with
    a frozen commitment, and a reachable team->pickup route exists.

Objective is lexicographic (two phases, like placement):
    1. minimise sum(urgency * groupSize * d[a])            (weighted undispatched people)
    2. with phase 1 fixed as a hard bound, minimise
       sum((team->pickup + pickup->shelter minutes) * y) + pending-team churn

Frozen assignments (reserved / picked_up / admitted) are copied verbatim and their teams stay
busy. Shelter choices from the input plan are never changed here; joint placement+dispatch could
find better plans, which is the known limitation of solving the two stages sequentially.
"""

from __future__ import annotations

import time
from enum import StrEnum

from ortools.sat.python import cp_model

from sheltergraph_optimizer.models import (
    Assignment,
    AssignmentStage,
    CostBreakdown,
    Plan,
    Request,
    Snapshot,
    SolverStatus,
    SolverType,
    Team,
    UnassignedItem,
    UnassignedReason,
)
from sheltergraph_optimizer.validate import FROZEN_STAGES, validate_plan

_PENDING_STAGES = frozenset({AssignmentStage.PROPOSED, AssignmentStage.APPROVED})
_Minutes = dict[tuple[str, str], int]


class DispatchState(StrEnum):
    """Whether a placed group has a vehicle yet."""

    AWAITING_PICKUP = "awaiting_pickup"
    DISPATCHED = "dispatched"


def dispatch_state(assignment: Assignment) -> DispatchState:
    """A placement without a team is awaiting pickup, not a dispatched rescue."""
    if assignment.teamId is None:
        return DispatchState.AWAITING_PICKUP
    return DispatchState.DISPATCHED


def awaiting_pickup(plan: Plan) -> list[Assignment]:
    """Placed groups that have no vehicle (``teamId is None``)."""
    return [a for a in plan.assignments if dispatch_state(a) == DispatchState.AWAITING_PICKUP]


def undispatched_reasons(snapshot: Snapshot, plan: Plan) -> list[UnassignedItem]:
    """Factual ``no_team`` records for movable placements that ended up without a vehicle.

    They stay in ``plan.assignments`` (the bed is still proposed); this list is how the UI and
    coordinators learn why no vehicle was attached. Frozen assignments are excluded.
    """
    frozen_ids = _frozen_ids(snapshot)
    return [
        UnassignedItem(requestId=a.requestId, reason=UnassignedReason.NO_TEAM)
        for a in plan.assignments
        if a.id not in frozen_ids and a.teamId is None
    ]


def _frozen_ids(snapshot: Snapshot) -> set[str]:
    return {a.id for a in snapshot.committedAssignments if a.stage in FROZEN_STAGES}


def _minutes(snapshot: Snapshot) -> _Minutes:
    return {(e.fromId, e.toId): e.minutes for e in snapshot.travel.entries if e.reachable}


def _trip_cost(team: Team, request: Request, assignment: Assignment, minutes: _Minutes) -> int:
    """Team->pickup plus pickup->shelter minutes for one trip."""
    to_pickup = minutes[(team.id, request.id)]
    to_shelter = minutes.get((request.id, assignment.shelterId))
    if to_shelter is None:
        to_shelter = assignment.explanation.travelMinutes if assignment.explanation else 0
    return to_pickup + to_shelter


def _checked(snapshot: Snapshot, plan: Plan, source: Plan) -> Plan:
    """Validate the dispatch result; also confirm it did not alter any placement."""
    errors = validate_plan(snapshot, plan)
    minutes = _minutes(snapshot)
    before = {a.id: (a.requestId, a.shelterId) for a in source.assignments}
    after = {a.id: (a.requestId, a.shelterId) for a in plan.assignments}
    if before != after:
        errors.append("dispatch changed the set of placements or their shelters")
    frozen_ids = _frozen_ids(snapshot)
    for a in plan.assignments:
        if a.id in frozen_ids or a.teamId is None:
            continue
        if (a.teamId, a.requestId) not in minutes:
            errors.append(f"assignment {a.id}: no reachable route from team {a.teamId} to pickup")
    if errors:
        raise RuntimeError("dispatch produced an invalid plan: " + "; ".join(errors))
    return plan


def _finish(
    snapshot: Snapshot,
    source: Plan,
    chosen: dict[str, str],
    status: SolverStatus,
    solver: SolverType,
    plan_id: str,
    started: float,
    pending_team: dict[str, str],
) -> Plan:
    """Build the output Plan from a ``assignmentId -> teamId`` choice and validate it."""
    minutes = _minutes(snapshot)
    requests = {r.id: r for r in snapshot.requests}
    frozen_ids = _frozen_ids(snapshot)

    out: list[Assignment] = []
    travel = 0
    dispatch_churn = 0
    for a in source.assignments:
        if a.id in frozen_ids:
            out.append(a)
            continue
        team_id = chosen.get(a.id)
        out.append(a.model_copy(update={"teamId": team_id}))
        request = requests[a.requestId]
        travel += _trip_cost_plain(a, request, minutes)
        if team_id is not None:
            travel += minutes[(team_id, request.id)]
        old = pending_team.get(a.requestId)
        if old is not None and old != team_id:
            dispatch_churn += 1

    plan = Plan(
        id=plan_id,
        snapshotVersion=snapshot.snapshotVersion,
        assignments=out,
        unassigned=list(source.unassigned),
        costBreakdown=CostBreakdown(
            weightedUnmatchedPeople=source.costBreakdown.weightedUnmatchedPeople,
            travelMinutes=travel,
            churn=source.costBreakdown.churn + dispatch_churn,
        ),
        solverStatus=status,
        solver=solver,
        runtimeMs=int((time.perf_counter() - started) * 1000),
    )
    return _checked(snapshot, plan, source)


def _trip_cost_plain(assignment: Assignment, request: Request, minutes: _Minutes) -> int:
    """Pickup->shelter minutes only (counted for every movable placement, dispatched or not)."""
    to_shelter = minutes.get((request.id, assignment.shelterId))
    if to_shelter is not None:
        return to_shelter
    return assignment.explanation.travelMinutes if assignment.explanation else 0


def _greedy_dispatch(
    movable: list[Assignment],
    requests: dict[str, Request],
    teams: list[Team],
    minutes: _Minutes,
) -> dict[str, str]:
    """Deterministic fallback: urgency/createdAt/id order, closest free team with enough seats."""
    used: set[str] = set()
    chosen: dict[str, str] = {}
    order = sorted(
        movable,
        key=lambda a: (-requests[a.requestId].urgency, requests[a.requestId].createdAt, a.id),
    )
    for a in order:
        r = requests[a.requestId]
        best: tuple[int, str] | None = None
        for t in teams:
            if t.id in used or t.seats < r.groupSize or (t.id, r.id) not in minutes:
                continue
            key = (minutes[(t.id, r.id)], t.id)
            if best is None or key < best:
                best = key
        if best is not None:
            used.add(best[1])
            chosen[a.id] = best[1]
    return chosen


def assign_dispatch(snapshot: Snapshot, plan: Plan, time_limit_ms: int = 1000) -> Plan:
    """Attach available teams to placed groups (at most one trip per team).

    ``plan`` must be a valid placement plan for ``snapshot``. Placements are never changed.
    Groups that cannot be given a vehicle keep ``teamId=None`` (awaiting pickup);
    see :func:`undispatched_reasons`. ``time_limit_ms`` is a wall-clock budget shared by both
    lexicographic phases; on timeout without an incumbent a validated greedy dispatch is
    returned with ``timeout_fallback``.
    """
    started = time.perf_counter()
    deadline = started + time_limit_ms / 1000.0
    if plan.snapshotVersion != snapshot.snapshotVersion:
        raise ValueError(
            f"plan snapshotVersion {plan.snapshotVersion} != snapshot {snapshot.snapshotVersion}"
        )
    input_errors = validate_plan(snapshot, plan)
    if input_errors:
        raise ValueError("input plan is invalid: " + "; ".join(input_errors))

    minutes = _minutes(snapshot)
    requests = {r.id: r for r in snapshot.requests}
    frozen_ids = _frozen_ids(snapshot)
    busy = {
        a.teamId
        for a in snapshot.committedAssignments
        if a.stage in FROZEN_STAGES and a.teamId is not None
    }
    frozen_requests = {a.requestId for a in snapshot.committedAssignments if a.id in frozen_ids}
    pending_team = {
        a.requestId: a.teamId
        for a in snapshot.committedAssignments
        if a.stage in _PENDING_STAGES
        and a.teamId is not None
        and a.requestId not in frozen_requests
    }
    teams = sorted(
        (t for t in snapshot.teams if t.available and t.id not in busy), key=lambda t: t.id
    )
    movable = sorted(
        (a for a in plan.assignments if a.id not in frozen_ids),
        key=lambda a: (-requests[a.requestId].urgency, requests[a.requestId].createdAt, a.id),
    )
    plan_id = f"plan-dispatch-v{snapshot.snapshotVersion}"

    options = {
        a.id: [
            t
            for t in teams
            if t.seats >= requests[a.requestId].groupSize and (t.id, a.requestId) in minutes
        ]
        for a in movable
    }
    if not movable or not any(options.values()):
        return _finish(
            snapshot, plan, {}, SolverStatus.OPTIMAL, SolverType.CPSAT, plan_id, started,
            pending_team,
        )  # fmt: skip

    model = cp_model.CpModel()
    y: dict[tuple[str, str], cp_model.IntVar] = {}
    d: dict[str, cp_model.IntVar] = {}
    for a in movable:
        d[a.id] = model.new_bool_var(f"d_{a.id}")
        for t in options[a.id]:
            y[(a.id, t.id)] = model.new_bool_var(f"y_{a.id}_{t.id}")
        model.add_exactly_one([y[(a.id, t.id)] for t in options[a.id]] + [d[a.id]])
    for t in teams:
        trips = [y[(a.id, t.id)] for a in movable if (a.id, t.id) in y]
        if trips:
            model.add(sum(trips) <= 1)

    def weight(a: Assignment) -> int:
        r = requests[a.requestId]
        return r.urgency * r.groupSize

    weighted = cp_model.LinearExpr.sum([weight(a) * d[a.id] for a in movable])

    def solver_for(limit: float) -> cp_model.CpSolver:
        s = cp_model.CpSolver()
        s.parameters.max_time_in_seconds = max(limit, 0.001)
        s.parameters.num_workers = 1  # single worker + fixed seed => deterministic tie handling
        s.parameters.random_seed = 0
        return s

    def fallback() -> Plan:
        chosen = _greedy_dispatch(movable, requests, teams, minutes)
        return _finish(
            snapshot, plan, chosen, SolverStatus.TIMEOUT_FALLBACK, SolverType.GREEDY,
            f"plan-dispatch-fallback-v{snapshot.snapshotVersion}", started, pending_team,
        )  # fmt: skip

    # Phase 1: weighted undispatched people.
    model.minimize(weighted)
    phase1 = solver_for(deadline - time.perf_counter())
    status1 = phase1.solve(model)
    if status1 == cp_model.INFEASIBLE:
        raise RuntimeError("dispatch model is infeasible, which should be impossible")
    if status1 not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        return fallback()
    bound = round(phase1.objective_value)
    best, proven = phase1, status1 == cp_model.OPTIMAL

    # Phase 2: trip minutes + pending-team churn, phase-1 value held fixed.
    if deadline - time.perf_counter() > 0:
        model.add(weighted <= bound)
        terms: list[cp_model.LinearExprT] = []
        churn_const = 0
        for a in movable:
            r = requests[a.requestId]
            for t in options[a.id]:
                terms.append(_trip_cost(t, r, a, minutes) * y[(a.id, t.id)])
            old = pending_team.get(a.requestId)
            if old is not None:
                if (a.id, old) in y:
                    terms.append(1 - y[(a.id, old)])
                else:
                    churn_const += 1
        model.minimize(cp_model.LinearExpr.sum([*terms, churn_const]))
        phase2 = solver_for(deadline - time.perf_counter())
        status2 = phase2.solve(model)
        if status2 == cp_model.INFEASIBLE:
            raise RuntimeError("phase-2 dispatch model infeasible despite phase-1 incumbent")
        if status2 in (cp_model.OPTIMAL, cp_model.FEASIBLE):
            best = phase2
            proven = proven and status2 == cp_model.OPTIMAL
        else:
            proven = False
    else:
        proven = False

    chosen = {
        a.id: t.id for a in movable for t in options[a.id] if best.BooleanValue(y[(a.id, t.id)])
    }
    return _finish(
        snapshot, plan, chosen,
        SolverStatus.OPTIMAL if proven else SolverStatus.FEASIBLE,
        SolverType.CPSAT, plan_id, started, pending_team,
    )  # fmt: skip
