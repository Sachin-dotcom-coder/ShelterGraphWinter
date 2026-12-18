# Security and release review

Use synthetic accounts and coordinates in an isolated development workspace.

## Reviewed boundaries

- Cognito code flow with PKCE, public client and API access-token scope.
  Backend membership and object authorization are independently checked.
- Public endpoints are limited to health and public shelter availability.
  Simulation reads membership and invokes the optimizer only.
- Receipts and consented exact pickup rows expire. Private pickup records
  are stored separately from responder projections. The protected pickup
  endpoint checks current assignment state and consent through transactional
  reads and returns non-cacheable responses.
- Capacity and team invariants are protected by conditional transactions.
- S3 public access blocks are enabled. API metrics use known route templates,
  status, duration and correlation IDs.
- Native refresh tokens use SecureStore. Web refresh tokens stay in memory.
  Live query caches are scoped to membership and workspace and cleared when
  the scope changes. Synthetic mode uses its own cache.

## Before AWS activation

Review account, region, IAM policy expansion, Cognito callbacks, retention,
budget and CloudFormation change set. Verify live permissions using demo
tokens and inspect CloudWatch for private values. The API uses bearer
authentication without credentialed CORS. Restrict browser origins to
approved hosts before publishing a web deployment.

Run the live workflow in [verification.md](verification.md) after explicit
deployment approval. Review rollback and data retention before replacing
tables or removing a stack. Keep credentials outside Git.
