# ShelterGraph Architecture

```mermaid
flowchart LR
    UI["Community, Coordinator & Responder App\n(Expo + TypeScript)"] -->|Sign in with PKCE| AUTH["Cognito"]
    UI -->|Bearer token / JSON| APIGW["API Gateway HTTP API"]
    AUTH -->|JWT authorizer| APIGW
    APIGW --> API["Python 3.12 API Lambdas"]
    API -->|Conditional writes / transactions| DDB["DynamoDB operational state and receipts"]
    API -->|Snapshot in / proposal out| OPT["Optimizer Lambda image\n(OR-Tools CP-SAT / Greedy)"]
    API --> ROUTES["Labeled synthetic route estimates"]
    ROUTES -.-> LOC["Amazon Location adapter (pending)"]
    API -->|Sanitized metrics| CW["CloudWatch"]
    DDB -.->|Optional job outbox stream| F["Forwarder Lambda"]
    F -.-> Q["SQS + DLQ"]
    Q -.-> W["Planning worker Lambda"]
    W -.-> OPT
    W -.-> DDB
    S3["Private S3 artifact bucket"]
```

## Key Boundaries
- **Pure Optimization (`optimizer/`):** Receives an immutable `Snapshot` and returns a `Plan`. Never calls AWS APIs or mutates database state.
- **Transactional State (`backend/` + `infra/`):** Owns DynamoDB conditional writes keyed by `version`, workspace revision, idempotency, and validation of labeled routing inputs.
- **Mobile App & Replay (`app/`):** Consumes `contracts/openapi.yaml` generated TypeScript types, never marks reservations confirmed before backend acknowledgement, and keeps replay isolated from live state.
