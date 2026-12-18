# ShelterGraphWinter

**Cold-wave shelter placement, rescue dispatch, and dynamic replanning mobile app** (Team CrunchHack — AWS × WeMakeDevs Winter Hacks).

## Overview
ShelterGraph helps municipal coordinators and NGOs match outreach requests to night shelters and rescue teams during cold waves:
1. **Community** users browse nearby shelter availability, confirm location with explicit consent, submit assistance requests or coarse community reports, and track truthful lifecycle status.
2. **Coordinators** triage the verification queue, inspect coarse/consented locations, run the optimization engine (`sheltergraph_optimizer`, OR-Tools CP-SAT or Greedy baseline) with solver-backed explanations, approve capacity atomically, resolve `409` stale plans, handle sudden shelter closures, and replay scenarios in the isolated **Resilience Lab**.
3. **Responders** view assigned pickups (protected with `FLAG_SECURE`), transition `RESERVED → PICKED_UP → ADMITTED` with confirmations, and share foreground location only on explicit opt-in.

## Quickstart
```bash
git clone https://github.com/Shresth2006/ShelterGraphWinter.git && cd ShelterGraphWinter
powershell -ExecutionPolicy Bypass -File scripts/setup.ps1   # macOS/Linux: ./scripts/setup.sh
powershell -ExecutionPolicy Bypass -File scripts/dev.ps1     # macOS/Linux: ./scripts/dev.sh
```

## Mobile App Setup (`app/`)
1. Install pinned dependencies:
   ```bash
   cd app
   npm ci
   ```
2. Regenerate design tokens from `design.md` or Solar SVG icons if modified:
   ```bash
   node app/scripts/gen-tokens.ts
   node app/scripts/gen-icons.ts
   ```
3. Configure `app/.env.local` (see `app/.env.example`):
   - `EXPO_PUBLIC_USE_MOCKS=true` (run offline with deterministic fixtures & Dev Panel scenario switcher)
   - `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8000` (local mock API / deployed API Gateway URL)
   - `EXPO_PUBLIC_MAP_PROVIDER=google`
   - `EXPO_PUBLIC_DEFAULT_REGION=28.6448,77.2167,0.08,0.08`
4. Run checks & tests:
   ```bash
   cd app
   npm run lint
   npm run format:check
   npm run typecheck
   npm run test
   ```
5. Run on Android device (`docs/setup-android.md`):
   ```bash
   cd app
   npx expo run:android --device
   ```
   Open `/dev/panel` (or deep-link `sheltergraph://dev/scenario?name=stale-plan`) to switch roles or inject `409`, `429`, `503`, `timeout`, `offline`, and `gps-denied` states.

## Team Ownership
| Subsystem | Path | Owner | Stack |
|---|---|---|---|
| Optimization engine & benchmarks | `optimizer/` | Sachin | Python 3.12, Pydantic v2, OR-Tools CP-SAT, pytest |
| API handlers & state consistency | `backend/` | Shresth | Python 3.12, boto3, AWS Lambda |
| Cloud infrastructure | `infra/` | Shresth | AWS SAM (`ap-southeast-2` Sydney), DynamoDB, S3, CloudWatch |
| Mobile community, coordinator & responder app | `app/` | Vishal | React Native, Expo, TypeScript, TanStack Query, Zustand, Vitest |
| Shared API & fixture contracts | `contracts/` | All three | OpenAPI 3.0, JSON Schema, synthetic fixtures |

## Contribution and CI/CD
Direct pushes to `main` currently work; pull requests are optional. CI runs on
pushes and pull requests, but required checks run after a direct push and do
not prevent it. Automatic AWS deployment is enabled for qualifying backend pushes to
`main`; confirm in the Actions run that the execute step ran. Manual
workflow dispatch is inspection-only unless the owner supplies a reviewed
change-set ID. See [CI/CD and deployment](docs/cicd.md) for deployment safeguards,
current verification status, and remaining limitations.

## Repository Docs
- [CI/CD and deployment](docs/cicd.md)
- [Architecture](docs/architecture.md)
- [Sydney deployment and live acceptance](docs/deployment-sydney.md)
- [Backend architecture decision](backend/docs/adr-backend.md)
- [Backend verification and benchmark](backend/docs/verification.md)
- [Security and deployment review](backend/docs/security-review.md)
- [Cloud and mobile engineering contributions](backend/docs/contribution-summary.md)
- [88-Hour Timeline](docs/timeline.md)
- [Design System](design.md) & [Task Plan](tasks.md)
- [Android Device Setup](docs/setup-android.md) & [Device Matrix](docs/device-matrix.md)
- [ADRs](docs/adr/ADR-001-map-library.md) (`ADR-001` through `ADR-005`)
- [Contract Gaps & Fallbacks](docs/contract-gaps.md)
- [Accessibility & Contrast Audit](docs/a11y-audit.md)
- [Manual Regression Sheet](docs/manual-regression.md)
- [Demo Script](docs/demo-script.md) & [Interview Notes](docs/interview-notes.md)
- [AI-Tool Disclosure](docs/ai-disclosure.md)

## Known Limitations & Safety Notice
- **Prototype only:** Designed for hackathon demonstration with synthetic or authorized public shelter data; not an operational emergency dispatch service.
- **Human-in-the-loop:** Optimizer outputs are proposals only; human coordinators must approve reservations before dispatch.
- **Coarse location & fallback routing:** Community report coordinates are snapped to coarse cells; straight-line distance fallback estimates are explicitly labeled `ESTIMATE`.
- **Contract fallbacks:** Deferred endpoints (`GET /requests/mine`, persistent simulation run retrieval, `REPORT PROBLEM`, responder availability toggle) follow documented fallbacks in `docs/contract-gaps.md`. The backend supports isolated synthetic solver comparisons.
- **Attribution:** Map basemap tiles include Google / synthetic overlay attribution in the map footer.
