"""Greedy nearest-eligible-shelter baseline stub."""

from sheltergraph_optimizer.models import Plan, Snapshot


def solve_greedy(snapshot: Snapshot) -> Plan:
    """Compute a deterministic greedy placement and dispatch plan.

    TODO(Sachin): Sort requests by (-urgency, createdAt, id), assign each group
    to the nearest open compatible shelter with sufficient free beds, then assign
    available teams with enough seats.
    """
    raise NotImplementedError("TODO: implement greedy baseline solver")
