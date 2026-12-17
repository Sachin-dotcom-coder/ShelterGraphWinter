# ShelterGraph — 88-Hour Engineering & Execution Plan
**Team CrunchHack | Shresth, Sachin, Vishal | AWS × WeMakeDevs Winter Hacks 2026**

## 1. Mission and winning scope

Build a cold-wave operations console for municipal coordinators and NGOs. When outreach requests arrive, ShelterGraph proposes eligible shelter placements and dispatch routes using capacity, group size, urgency, suitability and travel time. Coordinators approve the plan; responders update progress on their phones. When a shelter closes, the system recomputes uncommitted assignments without losing reservations or duplicating requests.

Our differentiator is **constraint optimization + reliable cloud state + explainable geospatial interaction**, not a shelter directory or AI chatbot. A desktop-first responsive PWA is the product; the mobile responder interface shares the same backend. Each teammate owns a distinct engineering subsystem, its tests, documentation and a visible demo moment. No one is merely responsible for styling, research or slides.

## 2. Architecture and shared contracts

```mermaid
flowchart TD
    UI[Command centre / responder PWA] --> API[API Gateway + Lambda]
    API --> DB[DynamoDB operational state]
    API --> OPT[Python OR-Tools optimizer]
    OPT --> API
    API --> MAP[Amazon Location routes]
    DB --> STREAM[DynamoDB Streams / Lambda]
    STREAM --> WS[WebSocket notifications]
    WS --> UI
    API --> S3[S3 scenarios and benchmark artifacts]
    UI --> REPLAY[Deterministic replay and comparison]
    REPLAY --> API
```

React, TypeScript, Tailwind, MapLibre; Python, Pydantic, OR-Tools; AWS SAM/CDK, Amplify, CloudWatch. Use Mumbai where supported. Start with HTTP and versioned polling; WebSockets are a stretch if time permits. Solver runs synchronously within a measured timeout using a Lambda container; defer asynchronous orchestration unless necessary.

Agree on schemas immediately after kickoff. `Shelter`: ID, coordinates, capacity, occupied, reserved, suitability, status, version. `Request`: ID, coarse coordinates, groupSize, requirements, urgency, createdAt, status. `Team`: ID, location, seats, availability. `Plan`: ID, snapshotVersion, assignments, unassigned reasons, cost breakdown, solver status. API: `GET /state`, `POST /requests`, `POST /plans`, `POST /plans/{id}/approve`, `PATCH /assignments/{id}`, `POST /shelters/{id}/closure`. Share OpenAPI and fixtures; frontend and optimizer must run independently against mocks.

## 3. Sachin — Optimization and decision intelligence
**Ownership:** `optimizer/`, mathematical formulation, benchmark methodology, solver tests. **Interview strength:** algorithms, complexity, operations research and experimental reasoning.

- Implement a reproducible nearest-eligible-shelter greedy baseline. Model assignment with binary request–shelter variables using OR-Tools CP-SAT; capacity is measured in people, not requests. Min-cost flow is an optional baseline for divisible/unit demand, not the final solver for indivisible families.
- Hard constraints: one placement per group, no splitting, compatible shelter category, available capacity, open shelters, valid team seating, no reassignment of confirmed pickups. Include an explicit unassigned variable so impossible scenarios remain solvable. Make unassigned high-priority demand costly; then minimize travel and disruption. Use sequential objectives or documented weights to prevent cheaper travel overriding critical placements.
- First implement placement independently of dispatch. Add team assignment for one trip per available team as a second stage, accounting for team-to-pickup and pickup-to-shelter travel. Multi-stop vehicle routing is stretch only. Explain the limitations of decomposing the two stages.
- Return feasible/optimal/timeout status, objective values, unmatched reasons and alternatives. If timeout occurs, retain a feasible incumbent or labelled safe baseline; never publish infeasible assignments. Recompute on changed capacity while penalizing unnecessary movement of pending plans.
- Benchmark both algorithms on identical seeded scenarios: sparse demand, scarcity, special suitability, indivisible groups and closures. Measure weighted unassigned demand, travel minutes, capacity violations, runtime p50/p95 and reassignment churn. Use 100–1,000 scenarios as runtime permits. Publish scripts, raw results, plots and counterexamples where optimization does not help.

**Deliverable:** callable solver with typed inputs/outputs, unit tests and reproducible benchmark command. By H6, show an actual counterexample where greedy loses to a valid optimized allocation. Own the algorithm explanation in the demo.

## 4. Shresth — AWS platform, routing and distributed consistency
**Ownership:** `backend/`, `infra/`, deployment, API security and operational reliability. **Interview strength:** system design, concurrency, idempotency, infrastructure as code and observability.

- Deploy API Gateway, Lambda, DynamoDB, S3 and CloudWatch via SAM/CDK. Build authenticated coordinator/responder roles (Cognito if practical), least-privilege IAM and API validation. Restrict mutations by role and assignment ownership. Keep secrets server-side and never commit AWS credentials.
- Implement lifecycle: requested → planned → reserved → picked up → admitted/cancelled. Proposals do not reserve beds until approval. Use DynamoDB conditional writes/transactions to reserve beds and update request/team records atomically. Version-check affected records, reject stale plans, retry after fresh state. Admission converts reservations into occupancy; cancellation releases them. Make duplicate requests/status events idempotent. Keep capacity invariants enforceable even under simultaneous approvals.
- Integrate Amazon Location travel estimates with cached route matrices or batched requests. Key by origin/destination and freshness; handle rate limits, timeouts and unavailable routes. Clearly label distance-based fallback estimates; never silently report them as real travel times. Persist scenario provenance and timestamps.
- Expose consistent versioned snapshots, plan APIs and structured errors. Emit update notifications with versions if WebSockets are added; clients refetch after reconnect. Store anonymized audit events and benchmark artifacts. Use CloudWatch metrics/logs for latency, failures and solver invocation; set a budget alert and document cleanup.
- Test concurrent reservation conflicts, duplicate events, closure during approval, routing outage and stale plans. Run a modest load test and publish actual p95 latency/error rates and infrastructure diagram.

**Deliverable:** deployed AWS environment, OpenAPI, repeatable setup and test report. Demo two conflicting approvals: one succeeds, the other safely refreshes. No overselling beds.

## 5. Vishal — Geospatial product engineering and replay system
**Ownership:** `frontend/`, state synchronization, interactive simulation and UX test automation. **Interview strength:** frontend architecture, state machines, spatial visualization, data consistency and performance.

- Build a desktop command centre: map with clustered shelter/request markers, capacity indicators, team routes, filters and a prioritized request queue. Use accessible status labels, not color alone. Render actual routing geometry when available; distinguish estimated straight-line connections.
- Implement typed client state and query cache, version-aware updates, loading/error/stale states, reconnect recovery and duplicate/out-of-order event handling. Never optimistically mark a reservation as confirmed before backend acknowledgement. Add conflict resolution and explicit replan/approve controls.
- Build an explainability panel for each proposed assignment: eligibility, capacity, estimated travel, priority and rejected alternatives, derived from solver outputs rather than invented explanations. Show pending versus confirmed allocations and unmatched groups.
- Own the deterministic replay UI: timeline controls, seeded scenarios, pause/step/reset, shelter-closure injection and side-by-side greedy/optimized views fed by the same snapshot. Display real benchmark outputs and meaningful KPI deltas; do not hardcode impressive numbers. Keep replay isolated from operational data.
- Build mobile responder view: assigned pickup, approved shelter, status actions and reconnect handling. Keep it a responsive browser/PWA, not native development. Test narrow screens, keyboard access, network failure and version conflicts using Playwright. Measure rendering responsiveness at 100+ markers and fix unnecessary rerenders.

**Deliverable:** deployed polished interface with end-to-end tests, replay/state architecture notes and performance evidence. Demo closing a shelter and visually explaining a changed assignment, then confirming a pickup from mobile.

## 6. Shared timeline (IST, Dec 17–20)

| Hours | Sachin | Shresth | Vishal |
|---|---|---|---|
| H0–6 | Greedy + solver spike | AWS/routing spike, API contract | UX flow, mock replay, schema integration |
| H6–24 | Constraints, team assignment | API, DynamoDB transactions, deploy | Map, dashboard, typed data layer |
| H24–44 | Replanning, explanations | Routing/cache, auth, integration | Replay comparison, approval workflow |
| H44–64 | Benchmarks, edge cases | Failure/concurrency tests, telemetry | Responder UI, E2E tests |
| H64–76 | Validate results | Stabilize AWS | Polish integrated demo |
| H76–88 | Documentation and narration | Deployment evidence, security check | Record/edit video, submission checklist |

H6 go/no-go: feasible optimizer improvement, usable routing or labelled fallback, AWS deployment path. H24: first integrated placement. H44: closure and approval work end-to-end. H64: feature freeze. Reserve the last 12 hours for submission, fixes and rest. Use small PRs, individual commits and cross-reviews; sync every 6–8 hours.

## 7. Submission and individual recognition

Three-minute video: 0–20s problem; 20–55s Sachin shows greedy versus optimized assignment; 55–105s Vishal demonstrates closure replay and mobile workflow; 105–150s Shresth shows AWS execution and a reservation conflict; 150–180s actual benchmark results, limitations and impact. Everyone contributes equally to integration and can explain the entire architecture.

Each owner writes an ADR, tests, benchmark/evidence artifact and an honest contribution summary in README. Include architecture, deployed link, setup, data provenance, AI-tool disclosure and known limitations. Use only licensed/authorized data or clearly synthetic demand and shelter fixtures. No personal identifiers or actual emergency dispatch; human approval is mandatory. Verify DUSIB reuse terms and every student's eligibility. Project prizes and individual Amazon shortlisting are separate; contribution visibility helps communicate engineering work but cannot guarantee interviews.

**References:** [Event](https://www.wemakedevs.org/aws/winter) · [Rules](https://www.wemakedevs.org/aws/winter/rules) · [DUSIB public occupancy reports](https://delhishelterboard.in/occupancy-report/) · [DynamoDB transactions](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transactions.html). Actual project coding starts only after kickoff.
