# ADR-002: AWS Backend & State Consistency

- **Owner:** Shresth
- **Status:** Deployed to the existing Sydney development stack.
- **Date:** 2026-12-17

## Context
WinterLink coordinates synthetic assistance requests, shelter reservations
and responder assignments. Multiple coordinators can read the same state
and attempt incompatible approvals. Every mutation must preserve capacity,
group integrity, authorization and durable operation identity.

## Decision
- Deploy Python 3.12 Lambda handlers behind API Gateway `HttpApi` in `ap-southeast-2` (Sydney) via AWS SAM. Mumbai was the original target.
- Persist operational entities (`Shelters`, `Requests`, `Teams`, `Plans`, `Assignments`) in DynamoDB with conditional writes / transactions keyed on `version`.
- Scope records to workspaceId and id, with strong reads and a shared revision
  that fences snapshots and approvals. Each approval atomically writes the
  group reservation, team claim, plan status, revision, receipt and audit row.
  Available beds equal capacity minus occupied minus reserved.
- Receipts replay successful operations for identical actor-scoped keys.
  Changed input returns 409. Expiry is enforced on reads.
- Cognito authenticates API access tokens. Active membership determines role,
  workspace and object access. Exact pickup data has separate IAM and TTL.
- A separate ECR optimizer receives bounded snapshots. Its proposals consume
  zero capacity and undergo independent validation. Assisted CP-SAT uses
  Sachin's joint solver. Demo-only straight-line routes are labeled.
- Foreground polling and invalidation support the MVP. Optional background
  planning uses a transactional outbox, DynamoDB Streams, SQS, fenced worker
  leases, durable receipts and a dead-letter queue.
- Audit events reside in DynamoDB. Private S3 is provisioned for artifacts.
  Simulation uses an isolated synthetic snapshot and read-only membership
  permissions. CloudWatch emits sanitized, bounded metrics.

## Alternatives Considered
- Relational RDS database (higher idle cost and VPC complexity for an 88-hour hackathon).
- Unversioned writes (risks double-reserving shelter beds under concurrent approvals).

## Consequences & Limitations
- A single workspace revision serializes otherwise independent writes.
  Snapshot refresh and conflict retries are acceptable for the bounded demo.
  Larger deployments need narrower revision domains and pagination analysis.
- DynamoDB transaction and item limits constrain batch approvals. One group
  per approval keeps the transaction bounded.
- Synchronous planning minimizes infrastructure. Background processing adds
  queue costs and operational recovery responsibilities.
- The authenticated synthetic journey and bounded cloud measurements are
  recorded in `docs/acceptance-results.md`. Live provider routing and physical
  Android acceptance require further integration and verification.
