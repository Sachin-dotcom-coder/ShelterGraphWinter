# ShelterGraph Architecture

```mermaid
flowchart LR
    UI["Command Centre & Responder PWA\n(React + Vite + Tailwind + MapLibre GL)"] -->|HTTP / JSON| APIGW["API Gateway HTTP API\n+ Python 3.12 Lambdas (ap-south-1)"]
    APIGW -->|Conditional Writes / Transactions| DDB["DynamoDB Tables\n(Shelters, Requests, Teams, Plans, Assignments)"]
    APIGW -->|Snapshot in -> Plan out| OPT["sheltergraph_optimizer\n(Pydantic v2 + OR-Tools CP-SAT)"]
    APIGW -->|Route Matrix / Fallback| LOC["Amazon Location Service\n(with labelled distance fallback)"]
    APIGW -->|Snapshots & Benchmark Artifacts| S3["S3 Artifacts Bucket"]
```

## Key Boundaries
- **Pure Optimization (`optimizer/`):** Receives an immutable `Snapshot` and returns a `Plan`. Never calls AWS APIs or mutates database state.
- **Transactional State (`backend/` + `infra/`):** Owns DynamoDB conditional writes keyed by `version`, idempotency, and Amazon Location route caching/fallback labeling.
- **Geospatial UI & Replay (`frontend/`):** Consumes `contracts/openapi.yaml` generated TypeScript types, never marks reservations confirmed before backend acknowledgement, and keeps replay isolated from live state.
