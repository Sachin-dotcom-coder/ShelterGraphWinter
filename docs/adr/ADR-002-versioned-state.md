# ADR-002: Versioned Client State and Stale-Response Handling

- **Status:** Accepted
- **Owner:** Vishal
- **Date:** 2026-12-18

## Context
Coordinators and responders mutate shared operational state (`Request`, `Shelter`, `PlanningProposal`, `CommittedAssignment`) concurrently over mobile networks. Out-of-order HTTP responses or double-taps must never overwrite newer versions or imply a confirmed reservation before server acknowledgment.

## Decision
1. **TanStack Query + Zustand boundary (D9):** All server entities reside in TanStack Query cache (`src/state/queryClient.ts`). Zustand stores (`src/state/stores/`) hold UI/draft state only (`mapSelectionStore`, `requestDraftStore`, `currentRequestStore`, `labPlaybackStore`).
2. **Version-aware cache merge (C3):** `mergeByVersion(oldEntity, newEntity)` keeps whichever entity has the higher `version` (and merges lists per `id`), logging a dev warning if equal versions differ.
3. **Idempotent, non-optimistic mutations (C4):** `useApiMutation` generates one `Idempotency-Key` via `expo-crypto.randomUUID()` per user intent and reuses it across retries. Expected `version` / `snapshotVersion` is sent on all state transitions; optimistic updates are banned for reservations, approvals, and status transitions.
4. **409 conflict UX:** On `409 Conflict`, affected queries are invalidated by key, selections are cleared, and the UI surfaces explicit stale banners (`PLAN IS STALE — DATA CHANGED`) with `REFRESH` / `RE-OPTIMIZE`.

## Consequences
- No silent overselling or phantom "help is on the way" states.
- Slightly higher round-trip visibility (`WORKING…` for ~200–600 ms) in exchange for truthful operational state.
