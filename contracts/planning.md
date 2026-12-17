# Planning integration

The public API uses `PlanningProposal` for candidates and `CommittedAssignment` for reservations. The existing `Snapshot`, `Plan`, and fixture schemas remain the legacy solver adapter boundary. This contract leaves Sachin's greedy and CP-SAT algorithm choices with Sachin.

## Inputs and outputs

- The planning service loads a workspace snapshot and records its revision as `snapshotVersion`. Only verified requests with a coordinator-approved mode enter the candidate set. Existing commitments are excluded from candidates, and their reservations are already reflected in shelter capacity.
- Vishal's adapter provides a `PlanningRouteMatrix`. Each directed edge has a leg, entity IDs, provenance, freshness timestamp, availability, and integer travel minutes for reachable edges. Unavailable edges have null minutes. A missing or expired edge is ineligible, and a reachable zero-minute edge is valid. Route estimates carry their source. Display road directions only when actual route geometry is available.
- The bridge into the current solver package passes eligible requests and usable edges. The backend retains the authorized transport mode and maps it explicitly into returned candidates. A null team from the legacy solver never authorizes self-travel. An assisted placement with no team must be unassigned or rejected by validation.
- The solver receives the data needed to compute a proposal. Omit account identities and exact pickup coordinates once route costs have been computed. It has no operational write permissions.
- Before storing a proposal, independently validate its workspace revision, eligibility, route reachability, unique request and team use, team seating, and aggregate shelter capacity. Reject stale proposals at approval time as well.

## API decisions

- Keep HTTP 201 for synchronous proposal creation. The job API and HTTP 202 can be specified if synchronous deadlines require async planning.
- Requests that need assisted transport use Sachin's team-aware greedy solver until CP-SAT covers dispatch. The result explicitly reports this fallback when the caller selected CP-SAT. Self-travel remains coordinator-approved.
- Candidate IDs are scoped to a proposal. Approval accepts one candidate ID and checks the plan version and snapshot revision. The result returns the ID of the separate committed assignment. After a partial approval, generate a fresh proposal for the rest.
- Responders receive a team-scoped assignment list without exact pickup coordinates. Pickup access uses its own authorization and expiry checks in the later privacy and lifecycle work.
- Closing a shelter preserves the reservation and returns affected commitments for human review. Planning runs through a separate request.
- `examples/planning-proposal.json` is a mock response built from synthetic sample inputs. Its runtime and solver status are illustrative.
