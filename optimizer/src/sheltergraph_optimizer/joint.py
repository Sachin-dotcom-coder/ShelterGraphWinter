"""Joint placement + dispatch in a single CP-SAT model.

The sequential pipeline (``solve_placement`` then ``assign_dispatch``) can miss the joint optimum:
placement ignores vehicles, so it may spend scarce beds on groups that no team can ever collect.
This model decides bed *and* vehicle together, and a request is only placed if it also gets a team.

    x[r, s] in {0, 1}   request r placed in shelter s   (compatible, open, routable)
    y[r, t] in {0, 1}   team t carries request r        (available, seats >= group, route t->r)
    u[r]    in {0, 1}   request r unserved
    sum_s x[r, s] + u[r] = 1          (no splitting)
    sum_t y[r, t] + u[r] = 1          (placed  <=>  has exactly one vehicle)
    sum_r groupSize[r] * x[r, s] <= free[s]
    sum_r y[r, t] <= 1                (one trip per team)

Lexicographic objective, same as the sequential stages:
    1. minimise sum(urgency * groupSize * u[r])                    (weighted unserved people)
    2. with that fixed, minimise shelter minutes + team->pickup minutes + pending churn
       (churn = pending request leaves its previous shelter, or its previous team).

Frozen assignments (reserved / picked_up / admitted) are copied unchanged; their beds are already in
``Shelter.reserved`` and their teams are excluded. On timeout without an incumbent the validated
greedy plan is returned as ``timeout_fallback`` (greedy also couples bed and team).
"""

from __future__ import annotations

import time

from ortools.sat.python import cp_model

from sheltergraph_optimizer.models import (
    Assignment,
    AssignmentExplanation,
    AssignmentStage,
    CostBreakdown,
    Plan,
    Snapshot,
    SolverStatus,
    SolverType,
    UnassignedItem,
    UnassignedReason,
)
from sheltergraph_optimizer.placement import (
    _ELIGIBLE,
    _PENDING_STAGES,
    _checked,
    _free,
    _is_compatible,
    _reject_negative_inputs,
    _rejections,
    _timeout_fallback,
    _unplaced_reason,
)
from sheltergraph_optimizer.validate import FROZEN_STAGES


def solve_joint(snapshot: Snapshot, time_limit_ms: int = 2000, num_workers: int = 8) -> Plan:
    """Solve placement and vehicle assignment together; every placed request gets a team.

    ``time_limit_ms`` is one wall-clock budget shared by both lexicographic phases.
    ``num_workers=8`` (default) proves optimality in about a second at 50 requests; ``1`` makes
    tie-breaking deterministic but was measured to leave most 50-request scenarios unproven in 2 s.
    """
    started = time.perf_counter()
    deadline = started + time_limit_ms / 1000.0
    _reject_negative_inputs(snapshot)

    minutes = {(e.fromId, e.toId): e.minutes for e in snapshot.travel.entries if e.reachable}
    shelters = sorted(snapshot.shelters, key=lambda s: s.id)
    free_initial = {s.id: _free(s) for s in shelters}

    frozen = [a for a in snapshot.committedAssignments if a.stage in FROZEN_STAGES]
    frozen_requests = {a.requestId for a in frozen}
    busy = {a.teamId for a in frozen if a.teamId is not None}
    pending = {
        a.requestId: a
        for a in snapshot.committedAssignments
        if a.stage in _PENDING_STAGES and a.requestId not in frozen_requests
    }
    candidates = sorted(
        (r for r in snapshot.requests if r.status in _ELIGIBLE and r.id not in frozen_requests),
        key=lambda r: (-r.urgency, r.createdAt, r.id),
    )
    teams = sorted(
        (t for t in snapshot.teams if t.available and t.id not in busy), key=lambda t: t.id
    )

    def make_plan(
        assignments: list[Assignment],
        unassigned: list[UnassignedItem],
        cost: CostBreakdown,
        status: SolverStatus,
    ) -> Plan:
        plan = Plan(
            id=f"plan-cpsat-joint-v{snapshot.snapshotVersion}",
            snapshotVersion=snapshot.snapshotVersion,
            assignments=assignments,
            unassigned=unassigned,
            costBreakdown=cost,
            solverStatus=status,
            solver=SolverType.CPSAT,
            runtimeMs=int((time.perf_counter() - started) * 1000),
        )
        return _checked(snapshot, plan)

    if not candidates:
        return make_plan(
            list(frozen),
            [],
            CostBreakdown(weightedUnmatchedPeople=0, travelMinutes=0, churn=0),
            SolverStatus.OPTIMAL,
        )

    shelter_opts = {
        r.id: [s for s in shelters if _is_compatible(s, r) and (r.id, s.id) in minutes]
        for r in candidates
    }
    team_opts = {
        r.id: [t for t in teams if t.seats >= r.groupSize and (t.id, r.id) in minutes]
        for r in candidates
    }

    model = cp_model.CpModel()
    x: dict[tuple[str, str], cp_model.IntVar] = {}
    y: dict[tuple[str, str], cp_model.IntVar] = {}
    u: dict[str, cp_model.IntVar] = {}
    for r in candidates:
        u[r.id] = model.new_bool_var(f"u_{r.id}")
        for s in shelter_opts[r.id]:
            x[(r.id, s.id)] = model.new_bool_var(f"x_{r.id}_{s.id}")
        for t in team_opts[r.id]:
            y[(r.id, t.id)] = model.new_bool_var(f"y_{r.id}_{t.id}")
        model.add_exactly_one([x[(r.id, s.id)] for s in shelter_opts[r.id]] + [u[r.id]])
        model.add_exactly_one([y[(r.id, t.id)] for t in team_opts[r.id]] + [u[r.id]])
    for s in shelters:
        load = [r.groupSize * x[(r.id, s.id)] for r in candidates if (r.id, s.id) in x]
        if load:
            model.add(sum(load) <= free_initial[s.id])
    for t in teams:
        trips = [y[(r.id, t.id)] for r in candidates if (r.id, t.id) in y]
        if trips:
            model.add(sum(trips) <= 1)

    weighted = cp_model.LinearExpr.sum([r.urgency * r.groupSize * u[r.id] for r in candidates])

    def solver_for(limit: float) -> cp_model.CpSolver:
        s = cp_model.CpSolver()
        s.parameters.max_time_in_seconds = max(limit, 0.001)
        s.parameters.num_workers = num_workers
        s.parameters.random_seed = 0
        return s

    model.minimize(weighted)
    phase1 = solver_for(deadline - time.perf_counter())
    status1 = phase1.solve(model)
    if status1 == cp_model.INFEASIBLE:
        raise RuntimeError("joint model is infeasible, which should be impossible")
    if status1 not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        return _timeout_fallback(snapshot, started)
    bound = round(phase1.objective_value)
    best, proven = phase1, status1 == cp_model.OPTIMAL

    if deadline - time.perf_counter() > 0:
        model.add(weighted <= bound)
        terms: list[cp_model.LinearExprT] = []
        churn_const = 0
        for r in candidates:
            terms += [minutes[(r.id, s.id)] * x[(r.id, s.id)] for s in shelter_opts[r.id]]
            terms += [minutes[(t.id, r.id)] * y[(r.id, t.id)] for t in team_opts[r.id]]
            p = pending.get(r.id)
            if p is None:
                continue
            if (r.id, p.shelterId) in x:
                terms.append(1 - x[(r.id, p.shelterId)])
            else:
                churn_const += 1
            if p.teamId is not None:
                if (r.id, p.teamId) in y:
                    terms.append(1 - y[(r.id, p.teamId)])
                else:
                    churn_const += 1
        model.minimize(cp_model.LinearExpr.sum([*terms, churn_const]))
        phase2 = solver_for(deadline - time.perf_counter())
        status2 = phase2.solve(model)
        if status2 == cp_model.INFEASIBLE:
            raise RuntimeError("phase-2 joint model infeasible despite phase-1 incumbent")
        if status2 in (cp_model.OPTIMAL, cp_model.FEASIBLE):
            best = phase2
            proven = proven and status2 == cp_model.OPTIMAL
        else:
            proven = False
    else:
        proven = False

    assignments: list[Assignment] = list(frozen)
    unassigned: list[UnassignedItem] = []
    travel_total = weighted_unserved = churn = 0
    for r in candidates:
        shelter = next((s for s in shelter_opts[r.id] if best.BooleanValue(x[(r.id, s.id)])), None)
        team = next((t for t in team_opts[r.id] if best.BooleanValue(y[(r.id, t.id)])), None)
        p = pending.get(r.id)
        if p is not None:
            if shelter is None or shelter.id != p.shelterId:
                churn += 1
            if p.teamId is not None and (team is None or team.id != p.teamId):
                churn += 1
        if shelter is None or team is None:
            reason = _unplaced_reason(r, shelters, minutes, free_initial)
            if reason == UnassignedReason.OUTCOMPETED and not team_opts[r.id]:
                reason = UnassignedReason.NO_TEAM
            unassigned.append(UnassignedItem(requestId=r.id, reason=reason))
            weighted_unserved += r.urgency * r.groupSize
            continue
        shelter_minutes = minutes[(r.id, shelter.id)]
        travel_total += shelter_minutes + minutes[(team.id, r.id)]
        assignments.append(
            Assignment(
                id=f"asg-joint-{len(assignments) - len(frozen) + 1}",
                requestId=r.id,
                shelterId=shelter.id,
                teamId=team.id,
                stage=AssignmentStage.PROPOSED,
                version=1,
                explanation=AssignmentExplanation(
                    travelMinutes=shelter_minutes,
                    freeBedsBefore=free_initial[shelter.id],
                    urgency=r.urgency,
                    rejected=_rejections(r, shelters, minutes, free_initial, shelter.id),
                ),
            )
        )

    return make_plan(
        assignments,
        unassigned,
        CostBreakdown(
            weightedUnmatchedPeople=weighted_unserved, travelMinutes=travel_total, churn=churn
        ),
        SolverStatus.OPTIMAL if proven else SolverStatus.FEASIBLE,
    )
