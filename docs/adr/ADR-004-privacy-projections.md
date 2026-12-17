# ADR-004: Privacy Projections and Local Persistence Rules

- **Status:** Accepted
- **Owner:** Vishal
- **Date:** 2026-12-18

## Context
Outreach requests may include precise pickup coordinates consented by `SELF` requesters. Community maps, logs, analytics layers, and unencrypted disk caches must never leak individual pickup coordinates or cross-role operational records.

## Decision
1. **Type-level & route-level isolation:** Community screens consume `PublicShelter` and `CommunityRequest` (which omit `preciseCoordinates` and coordinator-only `urgency`). Responder screens consume `GET /assignments/me` in a separate query namespace (`assignments.mine()`). Resilience Lab uses `sim.*` keys and is lint-blocked from importing operational mutations.
2. **Coarse grid snapping:** Community reports (`COMMUNITY`) snap coordinates via deterministic `coarsen(lat, lng, cellMeters)` and never transmit `pickup.preciseCoordinates`.
3. **Persistence allowlist:** Query persistence (when enabled) dehydrates only `shelters.*` public keys. `requestDraftStore` and `currentRequestStore` never persist precise coordinates to disk (only `requestId` is persisted for rehydration).
4. **Logging & screen capture:** `redact(obj)` strips coordinate fields before diagnostics, ESLint warns/blocks logging raw request/assignment entities, and `FLAG_SECURE` (`expo-screen-capture`) is enabled on privileged responder pickup views.
