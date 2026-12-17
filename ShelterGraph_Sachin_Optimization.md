# ShelterGraph — Sachin's Individual Engineering Plan
**Team CrunchHack | Optimization & Decision Intelligence | 88 hours**

## 1. Mission and ownership

You own the mathematical decision engine that makes ShelterGraph more than a shelter map. Your subsystem receives a snapshot of shelter availability, outreach requests, rescue teams and travel estimates, then produces a feasible proposed allocation. It must show when global optimization improves on a simple nearest-shelter policy, explain why requests remain unmatched and replan when conditions change. Coordinators, not the algorithm, authorize real decisions. This is a prototype tested using synthetic or authorized data, not an operational emergency service.

Own `optimizer/`, solver documentation, benchmark scripts, test fixtures and algorithm evidence. Use Python, Pydantic, OR-Tools CP-SAT and pytest. Work with Shresth on runtime packaging and input contracts, and with Vishal on explainability and replay. Your individual interview story is constraint modelling, algorithm design, trade-offs and reproducible experimental evaluation.

## 2. Define the solver contract (H0–6)

Agree on the shared OpenAPI and fixture schema with the team. Consume a versioned snapshot containing:

- Shelters: ID, capacity, occupied, reserved, status, suitability and coordinates.
- Requests: ID, groupSize, requirements, urgency, createdAt, status and coarse coordinates.
- Teams: ID, seats, availability and location; committed assignments must be identified separately.
- Travel matrices: request-to-shelter and team-to-request minutes, unreachable flags and estimate provenance.

Return `Plan`: ID, snapshotVersion, assignments, unassigned reasons, cost breakdown, solver status and runtime. Assignments distinguish proposed placement from scheduled pickup; a placement without a vehicle is not a dispatched rescue. Keep IDs stable and use integer minutes/cost units. Never call AWS directly inside the mathematical solver: Shresth supplies the snapshot and routing inputs. Never mutate the database from the solver.

## 3. Implement the greedy baseline first

Sort requests by urgency, then creation time, then ID to break ties. For each indivisible group, choose the closest open, compatible shelter with sufficient remaining beds; decrement temporary capacity. In the dispatch stage, choose an available compatible team with enough seats. Record unmatched placement or dispatch separately. Preserve confirmed commitments. Run the baseline and solver with identical input data, hard constraints and travel assumptions.

Build a counterexample: one general request can use shelters A or B, but a second request can only use A. Greedy fills A unnecessarily; the optimizer places the flexible request in B, leaving A available. Show this with actual test output by H6. This is the go/no-go demonstration, not a fabricated performance result.

## 4. Build the placement optimizer (H6–24)

Let `x[r,s]` be a binary decision indicating placement of request r in shelter s, and `u[r]` indicate an unmatched group. Enforce:

```text
sum_s x[r,s] + u[r] = 1                  for each request
sum_r groupSize[r] * x[r,s] <= free[s]   for each shelter
free[s] = capacity[s] - occupied[s] - reserved[s]
x[r,s] = 0                              if incompatible or unavailable
```

Handle confirmed allocations outside the candidate set so reserved beds are not deducted twice. Reject malformed negative capacity inputs. Never split a family across shelters. Eligibility is a hard rule, not a penalty. CP-SAT supports indivisible groups directly; ordinary min-cost flow is useful as a unit-demand comparison but cannot generally enforce unsplittable families.

Use lexicographic or sequential objectives: first minimize urgency-weighted unmatched people; then, subject to the best achieved first objective, minimize travel and pending-assignment disruption. Document the priority weights and avoid implying a medically validated exposure model. Return explicit optimal, feasible, timeout or infeasible/error status. Limit wall-clock solve time and retain only validated feasible incumbents. If necessary return a labelled validated greedy fallback. Record the objective and solver configuration; do not describe a feasible incumbent as proven optimal.

## 5. Dispatch and dynamic replanning (H24–44)

Add a second optimization stage for assigning available vehicles to placed groups. Model at most one trip per available team in the MVP and enforce seating capacity. Include team-to-pickup and pickup-to-shelter travel; distinguish groups awaiting transportation from dispatched groups. Explain that sequential placement and dispatch can miss the joint global optimum. Multi-stop vehicle routing is stretch only.

When a shelter closes or a new request arrives, solve again from a fresh snapshot. Penalize unnecessary changes to pending assignments, but never retain a placement at an unavailable shelter merely to reduce churn. Confirmed reservations or pickups are protected from automatic reassignment; flag affected commitments for human resolution. Shresth owns the transaction handling for these cases.

For each result, expose factual reasons: compatibility, free capacity, estimated travel, urgency and rejected local candidates. Avoid claiming that an alternative is globally impossible unless the solver has established it. Distinguish no compatible shelter, insufficient capacity, unavailable route and competition for scarce capacity.

## 6. Benchmark and validate (H44–64)

Create seeded scenario generators covering balanced demand, scarcity, category restrictions, indivisible groups, unavailable routes, team shortages and sudden closures. Start with 20 shelters, 50 requests and three teams. Scale carefully toward 100–1,000 scenarios as time permits. Save seeds, raw JSON/CSV results and a reproducible benchmark command.

Compare placement metrics and dispatch metrics separately: priority-weighted unmatched people, total assigned people, travel minutes for comparable served populations, waiting-time proxies if supported, reassignment churn, runtime p50/p95 and constraint violations. Explain coverage-versus-travel trade-offs; serving more people can increase total travel. Compare like with like and report counterexamples where greedy wins or optimization offers no benefit.

Write unit tests for every constraint, deterministic tie handling, empty input, impossible demand and timeout. Add randomized invariant tests and brute-force checks on tiny instances. Validate outputs independently before returning them. Zero capacity or eligibility violations is the acceptance target, not a claimed test result.

## 7. Integration, delivery and recognition (H64–88)

By H24 deliver a callable placement solver; by H44 deliver dispatch and closure replanning; by H64 freeze functionality and finish benchmark evidence. From H64–76, resolve integration failures with Shresth and verify Vishal's UI represents solver statuses correctly. Preserve the final 12 hours for documentation, recording, submission and rest.

Suggested files: `optimizer/models.py`, `greedy.py`, `placement.py`, `dispatch.py`, `validate.py`, `benchmarks/run.py`, `tests/` and `docs/adr-optimizer.md`.

During your 20–55 second demo segment, show the same scenario in greedy and optimized modes, identify the constraint greedy misses and reveal actual measured results. Publish an ADR explaining CP-SAT versus min-cost flow, objective priorities, complexity, timeout behavior and the sequential-dispatch limitation. Use meaningful individual commits and review your teammates' interfaces.

Your interview preparation: explain a constraint mathematically, justify a solver choice, discuss NP-hardness of generalized assignment, describe what happens at timeout and defend benchmark fairness. Do not memorize invented metrics. You succeed when the integrated project returns feasible, explainable plans under changing inputs and the repository makes your individual engineering contribution demonstrable.
