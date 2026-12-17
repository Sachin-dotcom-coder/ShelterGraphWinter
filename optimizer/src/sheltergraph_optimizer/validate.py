"""Independent plan feasibility validator stub."""

from sheltergraph_optimizer.models import Plan, Snapshot


def validate_plan(snapshot: Snapshot, plan: Plan) -> list[str]:
    """Validate a Plan against all hard constraints in the input Snapshot.

    Returns a list of human-readable constraint violation strings (empty if valid).

    TODO(Sachin): Verify no duplicate request assignments, no capacity over-allocation,
    suitability compatibility, open shelter status, valid team seating, and version match.
    """
    raise NotImplementedError("TODO: implement independent plan validator")
