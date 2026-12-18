# Shresth Shandilya — Cloud and Mobile Systems

Milestones cover development tooling, Lambda handlers, AWS SAM infrastructure,
DynamoDB repositories, Cognito membership, request validation and privacy,
versioned state, atomic reservations, idempotency, solver integration,
responder lifecycle, mobile auth and GPS foundations, synchronization,
background jobs, simulation, observability and release verification.

Interview discussion:

- Explain how conditional transactions prevent oversubscribing a shelter or
  claiming the same team.
- Trace how durable receipts recover from ambiguous network outcomes.
- Explain entity versions, workspace revision and stale proposals.
- Trace access tokens through API Gateway and backend membership checks.
- Explain independent validation of optimizer proposals.
- Explain transactional outboxes, at-least-once delivery, leases and DLQ.

Sachin owns optimization algorithms and benchmarks. Vishal owns product
screens, maps, routing and mobile presentation. Shared contract integration
spans all three. AI-assisted implementation and verification were used.
See the team AI disclosure for context.

Use actual Git history and CI checks for contribution evidence. See
[verification](verification.md), [architecture decision](adr-backend.md)
and [security review](security-review.md). The existing Sydney stack has been
updated and the authenticated synthetic rescue journey verified. Actual
results and remaining device and routing checks are recorded in
[acceptance results](../../docs/acceptance-results.md).
