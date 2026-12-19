# ShelterGraph AWS Infrastructure (`infra/`)

Owner: **Shresth** · Development region: **`ap-southeast-2` (Sydney)**

## Prerequisites
- AWS CLI v2 with the existing `winterlink-dev` browser-login profile
- AWS SAM CLI (`sam --version`)
- Docker (required only when building container images or `--use-container`)

## Validate & Build (Local Only)
```bash
sam validate --template-file infra/template.yaml --region ap-southeast-2 --profile winterlink-dev
sam build --template-file infra/template.yaml
```

SAM builds the ZIP functions from `backend/src/` and installs runtime packages
listed in `backend/src/requirements.txt`. The storage layer pins boto3. The
health handler uses the standard library. The optimizer and local mock have
separate dependency paths.
By default the HTTP API exposes public `GET /health` and `GET /shelters`,
plus protected membership, request, and assignment APIs. Set
`PublicWorkspaceId` to the synthetic workspace to list. The default is
`demo-video`, the workspace the staff demo accounts use, so the public shelter list matches
what coordinators manage. Proposal generation is available when `EnableOptimizer=true`.

## Identity

The Cognito mobile client is public and uses the authorization code flow.
Mobile sign-in must use PKCE and request the `openid winterlink/api` scopes.
Use the `CognitoAuthBaseUrl`, `CognitoClientId`, and `CognitoIssuer` stack
outputs as public app configuration. The callback and logout URIs must match
the native app configuration and the template parameters. Staff and demo
accounts are provisioned by an administrator. API Gateway requires the
`winterlink/api` access-token scope on protected routes. Backend handlers
will enforce role, workspace, and object permissions separately.

## Optimizer image

Build the Linux x86-64 image with `sam build OptimizerFunction --template-file
infra/template.yaml`. The image packages Sachin's optimizer separately from
the API ZIP. Its Lambda role has no data-table permissions. Enable the
optimizer only after configuring the image repository for that stack.
The backend currently provides labeled straight-line distance estimates
for synthetic demo workspaces. Live Amazon Location routing depends on
Vishal's adapter.

### Background planning

Background planning is off by default. Enable it with
`EnableBackgroundPlanning=true` and `EnableOptimizer=true` together.
`POST /plans` with `execution: ASYNC` returns a job ID. The submitting
coordinator can poll `GET /jobs/{id}`. The job and outbox row commit
together. Streams forward the job ID to SQS. The worker uses a fenced
lease and the original job ID as its durable planning key. Retryable
failures go back to the source queue. Exhausted failures go to the
dead-letter queue. A change to the workspace revision makes the job stale.

### Synthetic simulation and metrics

With the optimizer enabled, an authenticated coordinator can submit
`POST /simulation/runs` with `{"scenario":"scarce_capacity","seed":9}` or
`shelter_closure`. Both solvers run against the same generated self-travel
snapshot. The response contains independently validated proposals and is
isolated from operational capacity. The Lambda can read membership and invoke
the optimizer. The mobile replay interface remains fixture-backed.

CloudWatch receives embedded metrics under `WinterLink/Operations` for API
duration, conflicts, server errors, and optimizer invocations. Dimensions are
limited to known route templates and solver names. Tokens, private pickup
coordinates, raw paths, and request bodies are omitted.

## Deploy
1. Run `aws sts get-caller-identity` with the intended development profile and check the account and region. Keep credentials in the AWS credential chain.
2. Review the proposed CloudFormation changes, including IAM roles, Cognito, the API, log retention, on-demand DynamoDB tables and the private S3 bucket. Check the budget alert. Service usage and stored data can incur costs.
3. Copy `infra/samconfig.toml.example` to `infra/samconfig.toml` (gitignored) and configure the development stack. Build and deploy from the repository root. Confirm only the reviewed change set:
```bash
sam build --template-file infra/template.yaml
sam deploy --template-file .aws-sam/build/template.yaml --config-file ../../infra/samconfig.toml
```

### Verify the development stack

Read the `HttpApiUrl` stack output including the stage. Pass it to the
smoke script after deployment:

```powershell
powershell -File scripts/smoke-api.ps1 -BaseUrl 'https://example.execute-api.ap-southeast-2.amazonaws.com/dev'
```

The suite expects health to return HTTP 200 and rejects missing and invalid
access tokens on `/me` with HTTP 401. A 404 indicates a routing or stage
problem. A 501 for an anonymous call means the request reached the membership
stub and the protection check failed. The Python suite skips these live tests
when `WINTERLINK_API_BASE_URL` is unset.

## Operational tables

Shelters, requests, teams, plans, and assignments use `workspaceId` as the
partition key and `id` as the sort key. The API can query a bounded workspace
using the base table and address individual entities by both keys. The first
release keeps this access pattern simple and defers secondary indexes until
an owner, team, or shelter query needs one at scale.

The named tables carry a `-v2` suffix because changing the primary key requires
replacement if an earlier stack exists. The template requests retention of
replaced tables. Review the change set, check for existing data, and plan
backup and migration before updating an existing stack. The template does not
transfer records to replacement tables. Deleting the stack deletes the
current operational tables. Tables retained by an earlier replacement are
managed separately.

`WorkspaceRepository` takes a DynamoDB client, a table name, and a workspace ID
resolved by the caller's authorization logic. It supports entity reads, conditional
creation, and paginated workspace queries. The repository keeps DynamoDB
numbers as `Decimal` on reads. API projections should convert them to the
appropriate wire types. Operations spanning several items still need a transaction.

## Identity, privacy, and consistency tables

| Table | Primary key | Purpose |
|---|---|---|
| Users | `id` (Cognito subject) | Role and workspace membership |
| PrivatePickup | `workspaceId` + `requestId` | Restricted exact coordinates and consent |
| WorkspaceState | `workspaceId` | Revision for consistent snapshots and stale-plan checks |
| Receipts | `workspaceId` + `actorKey` | Idempotency key, payload hash, and safe result reference |
| Events | `workspaceId` + `eventKey` | Append-only audit metadata |

Store `expiresAt` as epoch seconds on pickup and receipt records. DynamoDB
TTL deletes expired records asynchronously, so the application must check
expiry before returning a pickup or acting on a receipt. Health has no
data-table permissions. Membership and state have only the supporting
reads they need today. Add pickup and transaction permissions per function
when implementing those workloads.

## Billing & Budget Alert (Required Before Hackathon Load Tests)
Set a zero-surprise AWS Budgets alert in the AWS Billing console (e.g., USD 5 / USD 10 monthly threshold with email notification) before deploying or running load tests.

## Teardown (Clean Up All Resources)
1. Empty the S3 artifacts bucket (`ArtifactsBucketName` from stack outputs) so CloudFormation can delete it:
   ```bash
   aws s3 rm s3://<ARTIFACTS_BUCKET_NAME> --recursive --region ap-southeast-2
   ```
2. Delete the CloudFormation stack:
   ```bash
   sam delete --stack-name sheltergraph-dev --region ap-southeast-2
   ```
3. Verify the approved teardown results in the AWS Console (`ap-southeast-2`). Retained or SAM-managed resources need separate review.
