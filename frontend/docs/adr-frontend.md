# ADR-003: Geospatial Console & Replay Frontend

- **Owner:** Vishal
- **Status:** Proposed (Template)
- **Date:** 2026-12-17

## Context

TODO: Document the desktop coordinator console, mobile responder PWA view, MapLibre GL rendering, and deterministic greedy-vs-CP-SAT replay requirements.

## Decision

- Build with React, TypeScript, Vite, Tailwind CSS, and MapLibre GL.
- Generate API TypeScript types directly from `contracts/openapi.yaml` using `openapi-typescript`.
- Use Vitest for unit tests and Playwright for responsive/offline/conflict E2E tests.

## Alternatives Considered

- Hand-written API interfaces (risks silent drift from `contracts/openapi.yaml`).
- Separate mobile codebase (unnecessary duplication within 88 hours).

## Consequences & Limitations

- TODO: Document state reconciliation rules, version conflict UX, and marker rendering budget (100+ markers).
