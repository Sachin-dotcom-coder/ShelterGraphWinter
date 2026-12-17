"""Independent plan feasibility validator.

Every solver must pass its Plan through ``validate_plan`` before returning it. The checks
deliberately re-derive capacity and eligibility from the Snapshot rather than trusting any
solver internals.

Assignments whose stage is in ``FROZEN_STAGES`` are already reflected in ``Shelter.reserved``
or ``Shelter.occupied``, so they are exempt from capacity and eligibility re-checks.
"""

from __future__ import annotations

from collections import Counter, defaultdict

from sheltergraph_optimizer.models import (
    AssignmentStage,
    Plan,
    RequestStatus,
    ShelterStatus,
    Snapshot,
)

FROZEN_STAGES = frozenset(
    {AssignmentStage.RESERVED, AssignmentStage.PICKED_UP, AssignmentStage.ADMITTED}
)
_ELIGIBLE_REQUEST_STATUSES = frozenset({RequestStatus.REQUESTED, RequestStatus.PLANNED})


def validate_plan(snapshot: Snapshot, plan: Plan) -> list[str]:
    """Validate a Plan against all hard constraints in the input Snapshot.

    Returns a list of human-readable constraint violation strings (empty if valid).
    """
    errors: list[str] = []
    if plan.snapshotVersion != snapshot.snapshotVersion:
        errors.append(
            f"snapshotVersion mismatch: plan={plan.snapshotVersion} "
            f"snapshot={snapshot.snapshotVersion}"
        )

    shelters = {s.id: s for s in snapshot.shelters}
    requests = {r.id: r for r in snapshot.requests}
    teams = {t.id: t for t in snapshot.teams}
    frozen_ids = {a.id for a in snapshot.committedAssignments if a.stage in FROZEN_STAGES}
    frozen_teams = {
        a.teamId
        for a in snapshot.committedAssignments
        if a.stage in FROZEN_STAGES and a.teamId is not None
    }

    request_counts = Counter(a.requestId for a in plan.assignments)
    for rid, count in request_counts.items():
        if count > 1:
            errors.append(f"request {rid} assigned {count} times (split or duplicate)")
    unassigned_ids = {u.requestId for u in plan.unassigned}
    for rid in sorted(set(request_counts) & unassigned_ids):
        errors.append(f"request {rid} is both assigned and unassigned")
    for rid in sorted(set(request_counts) | unassigned_ids):
        if rid not in requests:
            errors.append(f"unknown request {rid}")

    beds_by_shelter: dict[str, int] = defaultdict(int)
    team_uses: Counter[str] = Counter(t for t in frozen_teams)
    for a in plan.assignments:
        if a.id in frozen_ids:
            continue
        request = requests.get(a.requestId)
        shelter = shelters.get(a.shelterId)
        if shelter is None:
            errors.append(f"assignment {a.id} references unknown shelter {a.shelterId}")
            continue
        if request is None:
            continue
        if request.status not in _ELIGIBLE_REQUEST_STATUSES:
            errors.append(f"request {request.id} status {request.status} is not eligible")
        if shelter.status != ShelterStatus.OPEN:
            errors.append(f"shelter {shelter.id} is {shelter.status}, not open")
        if not set(request.requirements) <= set(shelter.suitability):
            errors.append(f"request {request.id} requirements not met by {shelter.id}")
        beds_by_shelter[shelter.id] += request.groupSize
        if a.teamId is not None:
            team_uses[a.teamId] += 1
            team = teams.get(a.teamId)
            if team is None:
                errors.append(f"assignment {a.id} references unknown team {a.teamId}")
            elif not team.available:
                errors.append(f"team {team.id} is not available")
            elif team.seats < request.groupSize:
                errors.append(f"team {team.id} has {team.seats} seats < group {request.groupSize}")

    for sid, used in sorted(beds_by_shelter.items()):
        shelter = shelters[sid]
        free = max(0, shelter.capacity - shelter.occupied - shelter.reserved)
        if used > free:
            errors.append(f"shelter {sid} over-allocated: {used} > free {free}")
    for tid, count in sorted(team_uses.items()):
        if count > 1:
            errors.append(f"team {tid} dispatched {count} times (one trip per team)")

    settled = request_counts.keys() | unassigned_ids
    for request in snapshot.requests:
        if request.status in _ELIGIBLE_REQUEST_STATUSES and request.id not in settled:
            errors.append(f"request {request.id} neither assigned nor unassigned")
    return errors
