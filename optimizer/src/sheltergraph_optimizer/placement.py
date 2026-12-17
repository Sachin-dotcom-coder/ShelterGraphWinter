"""CP-SAT shelter placement optimizer stub."""

from sheltergraph_optimizer.models import Plan, Snapshot


def solve_placement(snapshot: Snapshot, time_limit_ms: int = 2000) -> Plan:
    """Solve indivisible request-to-shelter placement using OR-Tools CP-SAT.

    TODO(Sachin): Model binary x[r, s] and u[r] variables, enforce suitability,
    indivisible group capacity, open shelter status, committed reservation protection,
    and lexicographic objectives (weighted unmatched people, then travel + churn).
    """
    raise NotImplementedError("TODO: implement CP-SAT placement solver")
