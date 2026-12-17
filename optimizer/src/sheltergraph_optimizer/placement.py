"""CP-SAT shelter placement optimizer.

Model (indivisible groups, no splitting):
    x[r, s] in {0, 1}  request r placed in shelter s (only for compatible, routable pairs)
    u[r]    in {0, 1}  request r left unplaced
    sum_s x[r, s] + u[r] = 1                                  (each request settled once)
    sum_r groupSize[r] * x[r, s] <= free[s]        (free = capacity - occupied - reserved)

Candidates are requests in status requested/planned that have no frozen (reserved or later)
assignment. Frozen assignments are copied to the output verbatim; their beds are already in
``Shelter.reserved``, so they are not charged again.

Pending assignments (stage proposed/approved) are re-decided: their requests stay candidates and
any move away from the pending shelter, or dropping the request to unplaced, costs one unit of
churn.

Objective is lexicographic and solved in two phases:
    1. minimise sum(urgency * groupSize * u[r])                 (weighted unmatched people)
    2. with phase-1 value fixed as a hard bound, minimise
       sum(travelMinutes * x) + churn                           (travel + pending churn)

Timeouts: if phase 1 finds no incumbent before the wall-clock limit, the greedy baseline is
returned with ``timeout_fallback``. A feasible-but-unproven incumbent is never labelled optimal.
Every returned Plan is checked by ``validate_plan`` first.
"""

from __future__ import annotations

import time

from ortools.sat.python import cp_model

from sheltergraph_optimizer.greedy import solve_greedy
from sheltergraph_optimizer.models import (
    Assignment,
    AssignmentExplanation,
    AssignmentStage,
    CostBreakdown,
    Plan,
    RejectedCandidate,
    Request,
    RequestStatus,
    Shelter,
    ShelterStatus,
    Snapshot,
    SolverStatus,
    SolverType,
    UnassignedItem,
    UnassignedReason,
)
from sheltergraph_optimizer.validate import FROZEN_STAGES, validate_plan

_ELIGIBLE = frozenset({RequestStatus.REQUESTED, RequestStatus.PLANNED})
_PENDING_STAGES = frozenset({AssignmentStage.PROPOSED, AssignmentStage.APPROVED})


def _free(shelter: Shelter) -> int:
    return max(0, shelter.capacity - shelter.occupied - shelter.reserved)


def _is_compatible(shelter: Shelter, request: Request) -> bool:
    return shelter.status == ShelterStatus.OPEN and set(request.requirements) <= set(
        shelter.suitability
    )


def _reject_negative_inputs(snapshot: Snapshot) -> None:
    for s in snapshot.shelters:
        if min(s.capacity, s.occupied, s.reserved) < 0:
            raise ValueError(f"shelter {s.id} has a negative capacity/occupied/reserved value")
    for r in snapshot.requests:
        if r.groupSize < 1:
            raise ValueError(f"request {r.id} has groupSize < 1")


def _remaining(deadline: float) -> float:
    return deadline - time.perf_counter()


def _rejections(
    request: Request,
    shelters: list[Shelter],
    minutes: dict[tuple[str, str], int],
    free_initial: dict[str, int],
    chosen_id: str,
) -> list[RejectedCandidate]:
    out: list[RejectedCandidate] = []
    for s in shelters:
        if s.id == chosen_id:
            continue
        if not _is_compatible(s, request):
            reason = UnassignedReason.NO_COMPATIBLE_SHELTER
        elif (request.id, s.id) not in minutes:
            reason = UnassignedReason.NO_ROUTE
        elif free_initial[s.id] < request.groupSize:
            reason = UnassignedReason.INSUFFICIENT_CAPACITY
        else:
            reason = UnassignedReason.OUTCOMPETED
        out.append(RejectedCandidate(shelterId=s.id, reason=reason))
    return out


def _unplaced_reason(
    request: Request,
    shelters: list[Shelter],
    minutes: dict[tuple[str, str], int],
    free_initial: dict[str, int],
) -> UnassignedReason:
    compatible = [s for s in shelters if _is_compatible(s, request)]
    if not compatible:
        return UnassignedReason.NO_COMPATIBLE_SHELTER
    routed = [s for s in compatible if (request.id, s.id) in minutes]
    if not routed:
        return UnassignedReason.NO_ROUTE
    if not any(free_initial[s.id] >= request.groupSize for s in routed):
        return UnassignedReason.INSUFFICIENT_CAPACITY
    return UnassignedReason.OUTCOMPETED


def _checked(snapshot: Snapshot, plan: Plan) -> Plan:
    errors = validate_plan(snapshot, plan)
    if errors:
        raise RuntimeError("placement produced an invalid plan: " + "; ".join(errors))
    return plan


def _timeout_fallback(snapshot: Snapshot, started: float) -> Plan:
    baseline = solve_greedy(snapshot)
    plan = baseline.model_copy(
        update={
            "id": f"plan-cpsat-fallback-v{snapshot.snapshotVersion}",
            "solverStatus": SolverStatus.TIMEOUT_FALLBACK,
            "runtimeMs": int((time.perf_counter() - started) * 1000),
        }
    )
    return _checked(snapshot, plan)


def solve_placement(snapshot: Snapshot, time_limit_ms: int = 2000) -> Plan:
    """Solve indivisible request-to-shelter placement using OR-Tools CP-SAT.

    ``time_limit_ms`` is a wall-clock budget shared by both lexicographic phases.
    """
    started = time.perf_counter()
    deadline = started + time_limit_ms / 1000.0
    _reject_negative_inputs(snapshot)

    minutes = {(e.fromId, e.toId): e.minutes for e in snapshot.travel.entries if e.reachable}
    shelters = sorted(snapshot.shelters, key=lambda s: s.id)
    free_initial = {s.id: _free(s) for s in shelters}

    frozen = [a for a in snapshot.committedAssignments if a.stage in FROZEN_STAGES]
    frozen_requests = {a.requestId for a in frozen}
    pending = {
        a.requestId: a
        for a in snapshot.committedAssignments
        if a.stage in _PENDING_STAGES and a.requestId not in frozen_requests
    }
    candidates = sorted(
        (r for r in snapshot.requests if r.status in _ELIGIBLE and r.id not in frozen_requests),
        key=lambda r: (-r.urgency, r.createdAt, r.id),
    )
    if not candidates:
        plan = Plan(
            id=f"plan-cpsat-v{snapshot.snapshotVersion}",
            snapshotVersion=snapshot.snapshotVersion,
            assignments=list(frozen),
            unassigned=[],
            costBreakdown=CostBreakdown(weightedUnmatchedPeople=0, travelMinutes=0, churn=0),
            solverStatus=SolverStatus.OPTIMAL,
            solver=SolverType.CPSAT,
            runtimeMs=int((time.perf_counter() - started) * 1000),
        )
        return _checked(snapshot, plan)

    options = {
        r.id: [s for s in shelters if _is_compatible(s, r) and (r.id, s.id) in minutes]
        for r in candidates
    }

    model = cp_model.CpModel()
    x: dict[tuple[str, str], cp_model.IntVar] = {}
    u: dict[str, cp_model.IntVar] = {}
    for r in candidates:
        u[r.id] = model.new_bool_var(f"u_{r.id}")
        for s in options[r.id]:
            x[(r.id, s.id)] = model.new_bool_var(f"x_{r.id}_{s.id}")
        model.add_exactly_one([x[(r.id, s.id)] for s in options[r.id]] + [u[r.id]])
    for s in shelters:
        load = [r.groupSize * x[(r.id, s.id)] for r in candidates if (r.id, s.id) in x]
        if load:
            model.add(sum(load) <= free_initial[s.id])

    weighted = cp_model.LinearExpr.sum([r.urgency * r.groupSize * u[r.id] for r in candidates])

    # Phase 1: weighted unmatched people.
    model.minimize(weighted)
    phase1 = cp_model.CpSolver()
    phase1.parameters.max_time_in_seconds = max(_remaining(deadline), 0.001)
    status1 = phase1.solve(model)
    if status1 == cp_model.INFEASIBLE:
        raise RuntimeError("placement model is infeasible, which should be impossible")
    if status1 not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        return _timeout_fallback(snapshot, started)
    weighted_bound = round(phase1.objective_value)
    best, proven = phase1, status1 == cp_model.OPTIMAL

    # Phase 2: travel minutes + pending churn, with phase-1 value held fixed.
    if _remaining(deadline) > 0:
        model.add(weighted <= weighted_bound)
        travel_terms: list[cp_model.LinearExprT] = [
            minutes[(r.id, s.id)] * x[(r.id, s.id)] for r in candidates for s in options[r.id]
        ]
        churn_terms: list[cp_model.LinearExprT] = []
        churn_const = 0
        for r in candidates:
            p = pending.get(r.id)
            if p is None:
                continue
            if any(s.id == p.shelterId for s in options[r.id]):
                churn_terms.append(1 - x[(r.id, p.shelterId)])
            else:
                churn_const += 1
        phase2_obj = cp_model.LinearExpr.sum([*travel_terms, *churn_terms, churn_const])
        model.minimize(phase2_obj)
        phase2 = cp_model.CpSolver()
        phase2.parameters.max_time_in_seconds = max(_remaining(deadline), 0.001)
        status2 = phase2.solve(model)
        if status2 == cp_model.INFEASIBLE:
            raise RuntimeError("phase-2 model is infeasible despite phase-1 incumbent")
        if status2 in (cp_model.OPTIMAL, cp_model.FEASIBLE):
            best = phase2
            proven = proven and status2 == cp_model.OPTIMAL
        else:
            proven = False
    else:
        proven = False

    placed: dict[str, Shelter] = {}
    for r in candidates:
        for s in options[r.id]:
            if best.BooleanValue(x[(r.id, s.id)]):
                placed[r.id] = s
                break

    assignments: list[Assignment] = list(frozen)
    unassigned: list[UnassignedItem] = []
    travel_total = 0
    weighted_unmatched = 0
    churn = 0
    for r in candidates:
        shelter = placed.get(r.id)
        p = pending.get(r.id)
        if p is not None and (shelter is None or shelter.id != p.shelterId):
            churn += 1
        if shelter is None:
            reason = _unplaced_reason(r, shelters, minutes, free_initial)
            unassigned.append(UnassignedItem(requestId=r.id, reason=reason))
            weighted_unmatched += r.urgency * r.groupSize
            continue
        travel = minutes[(r.id, shelter.id)]
        travel_total += travel
        assignments.append(
            Assignment(
                id=f"asg-cpsat-{len(assignments) - len(frozen) + 1}",
                requestId=r.id,
                shelterId=shelter.id,
                teamId=None,
                stage=AssignmentStage.PROPOSED,
                version=1,
                explanation=AssignmentExplanation(
                    travelMinutes=travel,
                    freeBedsBefore=free_initial[shelter.id],
                    urgency=r.urgency,
                    rejected=_rejections(r, shelters, minutes, free_initial, shelter.id),
                ),
            )
        )

    plan = Plan(
        id=f"plan-cpsat-v{snapshot.snapshotVersion}",
        snapshotVersion=snapshot.snapshotVersion,
        assignments=assignments,
        unassigned=unassigned,
        costBreakdown=CostBreakdown(
            weightedUnmatchedPeople=weighted_unmatched,
            travelMinutes=travel_total,
            churn=churn,
        ),
        solverStatus=SolverStatus.OPTIMAL if proven else SolverStatus.FEASIBLE,
        solver=SolverType.CPSAT,
        runtimeMs=int((time.perf_counter() - started) * 1000),
    )
    return _checked(snapshot, plan)
