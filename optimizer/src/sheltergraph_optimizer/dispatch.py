"""Second-stage team dispatch assignment stub."""

from sheltergraph_optimizer.models import Plan, Snapshot


def assign_dispatch(snapshot: Snapshot, plan: Plan, time_limit_ms: int = 1000) -> Plan:
    """Assign available rescue teams to placed requests (at most one trip per team).

    TODO(Sachin): Enforce team seat capacity, availability, and team->pickup->shelter
    travel times while keeping un-dispatched placements clearly marked with teamId=None.
    """
    raise NotImplementedError("TODO: implement dispatch stage")
