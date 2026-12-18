"""Dynamic replanning: re-solve from a fresh snapshot after a closure or new requests.

``replan`` runs placement then dispatch on the snapshot it is given. It never mutates anything;
the caller (backend) supplies a fresh snapshot whose shelters/requests already reflect the
event (a shelter now ``closed``, extra ``requested`` requests, ...).

Behaviour that matters:
* Pending assignments (proposed/approved) are re-decided. Placement and dispatch each add one
  churn unit per pending assignment that moves shelter/team, so stable plans win ties. Churn is
  only a soft cost: a pending placement at a closed shelter is never kept to save churn, because
  closed shelters are not candidates at all.
* Confirmed commitments (reserved/picked_up/admitted) are protected: they are copied through
  unchanged. If one sits at a now-closed shelter, or its request was cancelled, it is *flagged*
  for human resolution instead of being moved automatically.
"""

from __future__ import annotations

import time
from dataclasses import dataclass
from enum import StrEnum

from sheltergraph_optimizer.dispatch import assign_dispatch
from sheltergraph_optimizer.models import (
    Assignment,
    Plan,
    RequestStatus,
    ShelterStatus,
    Snapshot,
    SolverStatus,
)
from sheltergraph_optimizer.placement import solve_placement
from sheltergraph_optimizer.validate import FROZEN_STAGES


class FlagReason(StrEnum):
    """Why a protected commitment needs a human decision."""

    SHELTER_CLOSED = "shelter_closed"
    REQUEST_CANCELLED = "request_cancelled"


@dataclass(frozen=True)
class FlaggedCommitment:
    """A confirmed commitment the optimizer will not touch but a coordinator must resolve."""

    assignment: Assignment
    reason: FlagReason


@dataclass(frozen=True)
class ReplanResult:
    """Replan output: the new plan plus commitments needing human resolution."""

    plan: Plan
    flagged: list[FlaggedCommitment]


def flag_commitments(snapshot: Snapshot) -> list[FlaggedCommitment]:
    """Frozen assignments whose shelter closed or whose request was cancelled."""
    shelters = {s.id: s for s in snapshot.shelters}
    requests = {r.id: r for r in snapshot.requests}
    flagged: list[FlaggedCommitment] = []
    for a in snapshot.committedAssignments:
        if a.stage not in FROZEN_STAGES:
            continue
        shelter = shelters.get(a.shelterId)
        request = requests.get(a.requestId)
        if shelter is not None and shelter.status == ShelterStatus.CLOSED:
            flagged.append(FlaggedCommitment(a, FlagReason.SHELTER_CLOSED))
        elif request is not None and request.status == RequestStatus.CANCELLED:
            flagged.append(FlaggedCommitment(a, FlagReason.REQUEST_CANCELLED))
    return flagged


def replan(snapshot: Snapshot, time_limit_ms: int = 3000) -> ReplanResult:
    """Solve placement then dispatch from ``snapshot`` within one wall-clock budget.

    Two thirds of the budget goes to placement; dispatch gets whatever remains (at least 1 ms).
    The returned plan's status is the weaker of the two stages: if placement was not proven
    optimal the final plan is not labelled optimal either.
    """
    started = time.perf_counter()
    placement = solve_placement(snapshot, time_limit_ms=max(1, time_limit_ms * 2 // 3))
    elapsed_ms = int((time.perf_counter() - started) * 1000)
    plan = assign_dispatch(snapshot, placement, time_limit_ms=max(1, time_limit_ms - elapsed_ms))

    weaker = _weaker_status(placement, plan)
    plan = plan.model_copy(
        update={
            "id": f"plan-replan-v{snapshot.snapshotVersion}",
            "solverStatus": weaker,
            "runtimeMs": int((time.perf_counter() - started) * 1000),
        }
    )
    return ReplanResult(plan=plan, flagged=flag_commitments(snapshot))


def _weaker_status(placement: Plan, dispatch: Plan) -> SolverStatus:
    order = ["optimal", "feasible", "timeout_fallback", "infeasible", "error"]
    return max((placement.solverStatus, dispatch.solverStatus), key=lambda s: order.index(s.value))
