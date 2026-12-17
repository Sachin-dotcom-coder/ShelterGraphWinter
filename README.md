# ShelterGraphWinter

**Cold-wave shelter placement, rescue dispatch, and dynamic replanning console** (Team CrunchHack — AWS × WeMakeDevs Winter Hacks).

## Overview
ShelterGraph helps municipal coordinators and NGOs match outreach requests to night shelters and rescue teams during cold waves:
1. Coordinators view incoming outreach requests, shelter occupancy, and team locations on a geospatial console.
2. An optimization engine (`sheltergraph_optimizer`, OR-Tools CP-SAT) proposes feasible placements and team dispatches without splitting family groups.
3. Humans approve plans (backed by optimistic-locking DynamoDB transactions), responders update pickup/admission stages on mobile, and sudden shelter closures trigger replanning of uncommitted assignments.

## Quickstart
```bash
git clone <YOUR_REPO_URL> && cd ShelterGraphWinter
powershell -ExecutionPolicy Bypass -File scripts/setup.ps1   # macOS/Linux: ./scripts/setup.sh
powershell -ExecutionPolicy Bypass -File scripts/dev.ps1     # macOS/Linux: ./scripts/dev.sh
```

## Team Ownership
| Subsystem | Path | Owner | Stack |
|---|---|---|---|
| Optimization engine & benchmarks | `optimizer/` | Sachin | Python 3.12, Pydantic v2, OR-Tools CP-SAT, pytest |
| API handlers & state consistency | `backend/` | Shresth | Python 3.12, boto3, AWS Lambda |
| Cloud infrastructure | `infra/` | Shresth | AWS SAM (`ap-south-1` Mumbai), DynamoDB, S3, CloudWatch |
| Geospatial console & responder PWA | `frontend/` | Vishal | React, TypeScript, Vite, Tailwind, MapLibre GL, Vitest, Playwright |
| Shared API & fixture contracts | `contracts/` | All three | OpenAPI 3.0, JSON Schema, synthetic fixtures |

## Repository Docs
- [Architecture](docs/architecture.md)
- [88-Hour Timeline](docs/timeline.md)
- [Contributing Guide](CONTRIBUTING.md)
- [Infrastructure & Teardown](infra/README.md)

## AI-Tool Disclosure
- Initial repository scaffolding, tooling configuration, and contract boilerplate were generated with an AI coding assistant and reviewed by the team.
- TODO(Team): Document specific AI tools used during implementation, prompt/review practices, and human verification before final submission.

## Limitations & Safety Notice
- **Prototype only:** Designed for hackathon demonstration with synthetic or authorized public shelter data; not an operational emergency dispatch service.
- **Human-in-the-loop:** Optimizer outputs are proposals only; human coordinators must approve reservations before dispatch.
- **Coarse location & fallback routing:** Request coordinates are coarse; when live routing is unavailable, straight-line distance estimates are explicitly labeled `distance_fallback`.
- **Sequential decomposition:** Placement and team dispatch are decomposed in two stages in the MVP and may not achieve the joint global optimum.
