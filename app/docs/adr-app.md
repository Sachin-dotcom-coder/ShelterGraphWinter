# ADR-003: Mobile Coordinator & Responder App (Expo / React Native)

- **Owner:** Vishal
- **Status:** Proposed (Template)
- **Date:** 2026-12-17

## Context

ShelterGraph transitioned from a browser-first website/PWA to a mobile app (`app/`) so outreach responders and coordinators can operate directly from phones/tablets while sharing the exact same Python OR-Tools optimizer, AWS backend, and OpenAPI contract.

TODO: Document mobile screen flows (coordinator map/queue, greedy-vs-CP-SAT replay & explainability, and responder pickup/admission updates), offline/reconnect recovery, and version conflict UX.

## Decision

- Build with React Native, Expo (SDK 58), and TypeScript in `app/`.
- Generate API TypeScript types directly from `contracts/openapi.yaml` using `openapi-typescript` (`npm run gen:types`).
- Configure backend base URL via `EXPO_PUBLIC_API_URL` (defaulting to `http://127.0.0.1:8000` for local mock API / iOS simulator / web; use `http://10.0.2.2:8000` on Android emulator or LAN IP on physical devices).
- Use ESLint (`eslint-config-expo`), Prettier, `tsc --noEmit`, and Vitest for automated verification.

## Alternatives Considered

- Browser-first React + Vite PWA (replaced in favor of native-capable mobile workflows via Expo).
- Separate native iOS and Android codebases (too much duplication within an 88-hour hackathon).

## Consequences & Limitations

- TODO: Document state reconciliation rules, version conflict UX, map library selection (`react-native-maps` / Mapbox / Expo Maps), and device testing notes.
