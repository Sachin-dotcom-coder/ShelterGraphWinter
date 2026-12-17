# Interview & Architecture Prep Notes (L6)

1. **Route Matrix vs. Geometry (`routeSource`):**
   - Routing APIs can fail, rate-limit, or time out during cold-wave surges. `RouteLine` inspects `routeSource`: `amazon_location` draws a solid 2px black road polyline, whereas `distance_fallback` / `synthetic_fixture` draws a dashed 2px `(6/4)` straight-line connector labelled `ESTIMATE`. Straight lines are never disguised as road geometry.
2. **Cache Invalidation & Version-Aware Merge (`mergeByVersion`):**
   - Server entities carry monotonic `version` (and `snapshotVersion`). Out-of-order HTTP responses cannot overwrite newer state because `mergeByVersion` keeps the higher version and logs a dev warning if equal versions carry different payloads.
   - Mutations never call blanket `invalidateQueries()`; they invalidate explicit query keys (`queryKeys.state.snapshot(ws)`, `queryKeys.shelters.all`).
3. **Why No Optimistic Updates:**
   - In humanitarian bed allocation, showing a bed as `RESERVED` before DynamoDB conditional transaction acknowledgment risks double-booking or giving false safety assurances. Mutations display `WORKING…` with `Idempotency-Key` protection and transition UI only on 2xx acknowledgment.
4. **409 Stale-Plan Handling:**
   - If another coordinator approves a reservation or closes a shelter between plan generation and approval, `POST /plans/{id}/approve` returns `409 Conflict`. The UI clears selected checkboxes, marks the plan `STALE`, and replaces `APPROVE` with `REFRESH` and `RE-OPTIMIZE`.
5. **Simulation Isolation:**
   - Resilience Lab uses its own `sim.*` query keys and a pure `playbackReducer` over stored snapshots. An ESLint `no-restricted-imports` rule blocks `src/features/lab/**` from importing `features/coordinator/mutations`, ensuring simulation controls can never mutate live operational state.
6. **Generated Design Tokens:**
   - `design.md` YAML front matter is compiled by `app/scripts/gen-tokens.ts` into `tokens.generated.ts`, converting CSS `em` letter-spacing and unitless `lineHeight` into absolute React Native pixel numbers, while ESLint enforces zero raw hex colors, zero non-zero border radii, and zero animations.
