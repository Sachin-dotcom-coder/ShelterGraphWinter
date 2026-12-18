"""Thin Lambda image wrapper around Sachin's existing Python package."""

from __future__ import annotations

from typing import Any

from sheltergraph_optimizer.greedy import solve_greedy
from sheltergraph_optimizer.joint import solve_joint
from sheltergraph_optimizer.models import Snapshot
from sheltergraph_optimizer.placement import solve_placement


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    snapshot = Snapshot.model_validate(event["snapshot"])
    solver = event["solver"]
    if solver == "greedy":
        plan = solve_greedy(snapshot)
    elif solver == "cpsat":
        plan = solve_placement(snapshot, time_limit_ms=2500)
    elif solver == "cpsat_joint":
        # Bed and vehicle decided together: every placed request gets a team.
        plan = solve_joint(snapshot, time_limit_ms=2500)
    else:
        raise ValueError("Unsupported solver")
    return plan.model_dump(mode="json")
