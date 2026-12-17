"""Deterministic greedy nearest-eligible-shelter baseline.

Requests are processed in priority order (urgency descending, then createdAt, then id).
Each indivisible group takes the closest reachable, open, compatible shelter with enough
free beds, then the closest available team with enough seats. Committed assignments are
preserved verbatim; their beds are already counted in ``Shelter.reserved`` so they are
never decremented a second time.
"""

from __future__ import annotations

import time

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
    Team,
    UnassignedItem,
    UnassignedReason,
)
from sheltergraph_optimizer.validate import validate_plan

_ELIGIBLE_STATUSES = frozenset({RequestStatus.REQUESTED, RequestStatus.PLANNED})
_LIVE_STAGES = frozenset(
    {
        AssignmentStage.PROPOSED,
        AssignmentStage.APPROVED,
        AssignmentStage.RESERVED,
        AssignmentStage.PICKED_UP,
        AssignmentStage.ADMITTED,
    }
)

_NO_COMPAT = UnassignedReason.NO_COMPATIBLE_SHELTER
_NO_ROUTE = UnassignedReason.NO_ROUTE
_NO_CAPACITY = UnassignedReason.INSUFFICIENT_CAPACITY
_OUTCOMPETED = UnassignedReason.OUTCOMPETED
_NO_TEAM = UnassignedReason.NO_TEAM

_Minutes = dict[tuple[str, str], int]


def _reachable_minutes(snapshot: Snapshot) -> _Minutes:
    """Index reachable directed travel entries by (fromId, toId)."""
    return {(e.fromId, e.toId): e.minutes for e in snapshot.travel.entries if e.reachable}


def _free_beds(shelter: Shelter) -> int:
    return max(0, shelter.capacity - shelter.occupied - shelter.reserved)


def _is_compatible(shelter: Shelter, request: Request) -> bool:
    return shelter.status == ShelterStatus.OPEN and set(request.requirements) <= set(
        shelter.suitability
    )


def _pick_team(
    request: Request, teams: list[Team], used: set[str], minutes: _Minutes
) -> Team | None:
    """Closest unused available team with enough seats and a route to the request."""
    best: tuple[int, str] | None = None
    best_team: Team | None = None
    for team in teams:
        if not team.available or team.id in used or team.seats < request.groupSize:
            continue
        travel = minutes.get((team.id, request.id))
        if travel is None:
            continue
        key = (travel, team.id)
        if best is None or key < best:
            best, best_team = key, team
    return best_team


def solve_greedy(snapshot: Snapshot) -> Plan:
    """Compute a deterministic greedy placement and dispatch plan."""
    started = time.perf_counter()
    minutes = _reachable_minutes(snapshot)

    committed = list(snapshot.committedAssignments)
    live_committed = [a for a in committed if a.stage in _LIVE_STAGES]
    committed_requests = {a.requestId for a in live_committed}
    used_teams = {a.teamId for a in live_committed if a.teamId is not None}

    shelters = sorted(snapshot.shelters, key=lambda s: s.id)
    initial_free = {s.id: _free_beds(s) for s in shelters}
    free = dict(initial_free)

    pending = sorted(
        (
            r
            for r in snapshot.requests
            if r.status in _ELIGIBLE_STATUSES and r.id not in committed_requests
        ),
        key=lambda r: (-r.urgency, r.createdAt, r.id),
    )

    assignments: list[Assignment] = list(committed)
    unassigned: list[UnassignedItem] = []
    travel_total = 0
    weighted_unmatched = 0

    for request in pending:
        rejected: list[RejectedCandidate] = []
        candidates: list[tuple[int, str, Shelter]] = []
        saw_compatible = False
        saw_reachable = False
        saw_initially_fitting = False

        for shelter in shelters:
            if not _is_compatible(shelter, request):
                rejected.append(RejectedCandidate(shelterId=shelter.id, reason=_NO_COMPAT))
                continue
            saw_compatible = True
            travel = minutes.get((request.id, shelter.id))
            if travel is None:
                rejected.append(RejectedCandidate(shelterId=shelter.id, reason=_NO_ROUTE))
                continue
            saw_reachable = True
            fits_initially = initial_free[shelter.id] >= request.groupSize
            saw_initially_fitting = saw_initially_fitting or fits_initially
            if free[shelter.id] < request.groupSize:
                reason = _OUTCOMPETED if fits_initially else _NO_CAPACITY
                rejected.append(RejectedCandidate(shelterId=shelter.id, reason=reason))
                continue
            candidates.append((travel, shelter.id, shelter))

        team: Team | None = None
        chosen: tuple[int, str, Shelter] | None = None
        if candidates:
            chosen = min(candidates, key=lambda c: (c[0], c[1]))
            team = _pick_team(request, snapshot.teams, used_teams, minutes)

        if chosen is None or team is None:
            if chosen is not None:
                reason = _NO_TEAM
            elif not saw_compatible:
                reason = _NO_COMPAT
            elif not saw_reachable:
                reason = _NO_ROUTE
            elif saw_initially_fitting:
                reason = _OUTCOMPETED
            else:
                reason = _NO_CAPACITY
            unassigned.append(UnassignedItem(requestId=request.id, reason=reason))
            weighted_unmatched += request.urgency * request.groupSize
            continue

        shelter_minutes, _, shelter = chosen
        free_before = free[shelter.id]
        free[shelter.id] = free_before - request.groupSize
        used_teams.add(team.id)
        travel_total += shelter_minutes + minutes[(team.id, request.id)]

        assignments.append(
            Assignment(
                id=f"asg-greedy-{len(assignments) - len(committed) + 1}",
                requestId=request.id,
                shelterId=shelter.id,
                teamId=team.id,
                stage=AssignmentStage.PROPOSED,
                version=1,
                explanation=AssignmentExplanation(
                    travelMinutes=shelter_minutes,
                    freeBedsBefore=free_before,
                    urgency=request.urgency,
                    rejected=rejected,
                ),
            )
        )

    plan = Plan(
        id=f"plan-greedy-v{snapshot.snapshotVersion}",
        snapshotVersion=snapshot.snapshotVersion,
        assignments=assignments,
        unassigned=unassigned,
        costBreakdown=CostBreakdown(
            weightedUnmatchedPeople=weighted_unmatched,
            travelMinutes=travel_total,
            churn=0,
        ),
        solverStatus=SolverStatus.FEASIBLE,
        solver=SolverType.GREEDY,
        runtimeMs=int((time.perf_counter() - started) * 1000),
    )
    errors = validate_plan(snapshot, plan)
    if errors:
        raise RuntimeError("greedy produced an invalid plan: " + "; ".join(errors))
    return plan
