# Contract Gaps & Fallbacks (§3 Tracking)

Tracks frontend requirements from `design.md` / `tasks.md` against `contracts/openapi.yaml` (`v0.2.0`) and the implemented fallback when an endpoint/field is deferred.

| Gap | Needed by | Current Contract Status | Implemented Frontend Fallback |
|---|---|---|---|
| List "my requests" (`GET /requests/mine`) | E10, E2 | Not in `openapi.yaml` (`GET /requests/{id}` exists) | Persist `requestId` in `currentRequestStore` after `POST /requests` and poll `GET /requests/{id}`; clear on 403/404 |
| Cancel request (`POST /requests/{id}/cancel`) | E9, F3 | Not in `openapi.yaml` | Coordinator cancels via `PATCH /assignments/{id}` (`status: "CANCELLED"`) when an assignment exists; hide request-cancel button when unassigned |
| `GET /simulation/runs/{id}` & `POST /simulation/runs` | H2–H7 | POST supports isolated synthetic solver comparison. Persistent run retrieval is deferred. | Deterministic client-side simulation runner over contract `Snapshot` + `Plan` fixtures (`contracts/fixtures/`) behind `MockTransport` / `LabTransport` interface |
| Responder "REPORT PROBLEM" endpoint | G2 | Not in `openapi.yaml` | Omit `REPORT PROBLEM` button per §3 fallback (G2) |
| Responder availability toggle endpoint | G7 | Not in `openapi.yaml` | Display responder availability read-only in Me tab (G7) |
| `PublicShelter` occupied/reserved breakdown | F9 | `PublicShelter` has `availableBeds`; `Shelter` in `Snapshot` has `capacity/occupied/reserved` | Use `Snapshot` / `CoordinatorState` shelter details when available, derive `capacity/occupied` gracefully for `PublicShelter` |
| `CoordinatorState` `plans` & `needsReview` summary | F2–F12 | `CoordinatorState` has `snapshotVersion, generatedAt, shelters, requests, teams, committedAssignments` | Derive `needsReview` from `committedAssignments` with `status === "NEEDS_REVIEW"`, hold active `PlanningProposal` from `POST /plans` |
| Batch approval (`maxItems > 1`) | F7, D6 | `ApprovePlanInput.assignmentIds` has `maxItems: 1` in `openapi.yaml` | Respect contract `maxItems: 1` in live API calls (`MAX_BATCH = 1` in live mode or sequential atomic calls per assignment with individual results) while supporting configurable `MAX_BATCH` constant |
| `PrivatePickup` reveal endpoint for coordinator verification | F3 | Protected `GET /requests/{id}/pickup` is implemented and deployed | Live transport resolves the session token. Access checks include ownership or coordinator role, current responder assignment, consent and expiry. Responses use no-store caching. |
