# ADR-002: AWS Backend & State Consistency

- **Owner:** Shresth
- **Status:** Proposed (Template)
- **Date:** 2026-12-17

## Context
TODO: Describe the cold-wave coordination API, optimistic locking (`version` attribute), capacity reservation invariants, and Amazon Location routing integration.

## Decision
- Deploy Python 3.12 Lambda handlers behind API Gateway `HttpApi` in `ap-south-1` (Mumbai) via AWS SAM.
- Persist operational entities (`Shelters`, `Requests`, `Teams`, `Plans`, `Assignments`) in DynamoDB with conditional writes / transactions keyed on `version`.
- Store scenario snapshots, audit logs, and benchmark outputs in S3.

## Alternatives Considered
- Relational RDS database (higher idle cost and VPC complexity for an 88-hour hackathon).
- Unversioned writes (risks double-reserving shelter beds under concurrent approvals).

## Consequences & Limitations
- TODO: Document Amazon Location fallback labeling, DynamoDB transaction limits, idempotency keys, and p95 latency targets.
