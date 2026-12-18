# WinterLink CI/CD

## Workflows

- `.github/workflows/ci.yml` runs Python lint/type/tests, mobile lint/type/tests,
  cfn-lint/SAM validation for pull requests and pushes to `main`.
- The CI workflow considers backend deployment only when deployment-related
  paths change. It compares `main` with the latest successful CI run whose
  reusable deployment job succeeded, so backend changes from failed,
  cancelled, or superseded runs remain eligible for a later deployment.
- `.github/workflows/deploy.yml` builds and packages the SAM application,
  creates a run-specific change set, and inspects the exact change-set ID
  returned by CloudFormation. A manually dispatched run is inspection-only
  and never executes infrastructure changes.
- The deployment job uses one `sheltergraph-dev` concurrency group, the
  `production` GitHub environment, read-only contents permission, and OIDC.
  CI runs are serialized without automatic cancellation, preventing a newer
  push from cancelling a deployment job while CloudFormation is executing.
- Deployment verifies the assumed AWS role/account, stack status, stable API ID,
  active optimizer Lambda, public health, 401 auth enforcement, and new
  CloudWatch error events.
- `AWS_AUTO_DEPLOY` must be exactly `true` for CI to call the deployment
  workflow. It remains `false`; do not enable it until an OIDC deployment has
  completed successfully and the repository owner approves enabling it.

## GitHub to AWS

`infra/github-oidc.yaml` creates the GitHub OIDC provider and
`ShelterGraphGitHubDeploy`. Its trust requires the exact repository name,
immutable repository ID, audience, and `production` environment subject.
The deployment environment is restricted to `main`. The role ARN is stored
as the `AWS_DEPLOY_ROLE_ARN` environment secret; the health URL is the
`WINTERLINK_HEALTH_URL` environment variable. No AWS access key or secret is
stored.

The deployment role is intended to be limited to the `sheltergraph-dev`
CloudFormation stack and Sydney region where resource APIs support scoping.
Its policy includes the scoped ECR upload actions needed for the existing
optimizer repository and `ecr:GetAuthorizationToken` on `*` (which does not
support resource-level scoping). It can update existing Lambda functions, read
the existing Cognito and DynamoDB configuration, access the named SAM artifact
bucket, and perform bounded API Gateway operations. It cannot create or mutate
IAM roles/policies. AdministratorAccess is not attached.

The current live policy was inspected and does not include
`cloudformation:DeleteChangeSet`. The guard can safely identify stale,
run-owned, non-executing change sets for cleanup, but cleanup will be denied
until that narrowly scoped permission is authorized and deployed. Do not edit
the live role or add the permission to this template as though it were already
deployed. The workflow fails visibly if stale-set cleanup is blocked; do not
mask the error or broaden the CloudFormation resource scope.

The identity stack was deployed in `ap-southeast-2`; its current deployment role
is `arn:aws:iam::774051615661:role/ShelterGraphGitHubDeploy`. Subsequent changes
to its trust or permissions must be explicitly reviewed and deployed separately
from the application workflow.

```powershell
aws cloudformation deploy `
  --template-file infra/github-oidc.yaml `
  --stack-name sheltergraph-github-oidc `
  --region ap-southeast-2 `
  --profile winterlink-dev `
  --capabilities CAPABILITY_NAMED_IAM `
  --parameter-overrides GitHubThumbprint=6938fd4d98bab03faadb97b34396831e3780aea1
```

The deployment uses the existing SAM artifact bucket and optimizer ECR
repository by exact name; it does not create repositories or buckets. The
deployment role cannot mutate IAM roles/policies, DynamoDB, or Cognito.
Changes that need those permissions stop for a separate, owner-reviewed
infrastructure deployment.

## Change-set safety

The deployment workflow runs `sam build` and `sam package`, then calls
CloudFormation `CreateChangeSet` with a unique run/attempt name and client
token. It records and uses the returned change-set ID; it never chooses a
change set by recency. The inspection helper also uses paginated exact-name
lookup for idempotent recovery. It accepts only `CREATE_COMPLETE` /
`AVAILABLE` sets, treats the recognized empty-change-set response as a no-op,
and rejects other failed or non-executable states.

The guard in `scripts/inspect_change_set.py` blocks:

- any `Remove` or `Replace` action;
- any conditional replacement or unsupported change-set action;
- additions or modifications to DynamoDB, Cognito, API Gateway API identity,
  IAM roles/policies, or S3 buckets.

The workflow can execute only a non-empty, non-destructive inspected set, and
only when its reusable-workflow `execute` input is true. That input is not
available to manual dispatch. The CI caller currently passes true only when
`AWS_AUTO_DEPLOY` is enabled; it is currently disabled. Environment reviewers
and branch restrictions are an additional repository setting and must not be
bypassed. The existing stack data and operational resources are never deleted
or reseeded.

## Repository contribution and protection

Direct pushes to `main` currently work, and mandatory pull-request approvals
are not enforced. Pull requests are optional, but the same required CI jobs
run on pushes and pull requests. The checks are
`Python (lint + typecheck + pytest)`,
`Infrastructure validation`, and `App (lint + format + typecheck + vitest)`.
Do not treat these checks as protection against a direct push: checks run after
the push. Verify branch rules and `production` environment reviewers in the
GitHub repository settings before relying on them as merge/deployment gates.
The workflow refers to the `production` environment and obtains the AWS role
through its `AWS_DEPLOY_ROLE_ARN` secret; no permanent AWS access key is used.

## Team contribution workflow

1. Sachin works on optimizer changes, Vishal on mobile changes, and Shresth on
   backend/infrastructure changes. Shared contract changes should include the
   affected owners in the review.
2. Contributors may push directly to `main` or use an optional feature branch
   and pull request. Coordinate shared work with the affected owners.
3. Review all three required CI jobs before treating a change as validated.
   Because direct pushes are currently accepted, CI cannot prevent an
   unreviewed push from reaching `main`.
4. Backend/optimizer/template changes are detected relative to the last
   successful deployment, not just the preceding commit. Mobile-only,
   tests-only, and documentation-only changes do not trigger deployment.
5. Automatic deployment is disabled. A manual `workflow_dispatch` builds,
   packages, and inspects a change set but cannot execute it. Do not enable
   `AWS_AUTO_DEPLOY` or execute a real change set without owner approval and
   successful non-executing verification.
6. If the change set proposes deletion/replacement or modifies a protected
   resource class, stop. The deploy role cannot perform the corresponding
   destructive/IAM operations; discuss and review a separate migration plan.

## Cost controls

The existing AWS Budget remains USD 5 monthly. It is an alert, not a hard cap;
billing data may lag. CI runs on GitHub-hosted runners and does not create new
AWS services. The SAM artifact bucket and optimizer ECR repository are reused,
and background planning stays disabled. Lambda, API Gateway, S3/ECR storage,
CloudWatch logs, and optimizer invocations can incur usage charges.

## Rollback

CloudFormation update rollback is the first recovery mechanism. For an
application regression, restore or reapply the previous source in a feature
branch and create a new reviewed change set; do not reset tables or reseed
users. DynamoDB, Cognito, and S3 data are not recreated by a code rollback.
Stack deletion or cleanup of retained resources requires separate owner review.

## Verification status

- This change updates local workflow/scripts/tests/docs only. It has not been
  pushed, and no workflow run or live CloudFormation change set was created.
- `AWS_AUTO_DEPLOY` remains `false`. No change set was executed, no live IAM
  policy was changed, and no AWS deployment is claimed as verified.
- The current deployment role policy lacks `cloudformation:DeleteChangeSet`,
  so automated stale change-set cleanup needs owner-approved, narrowly scoped
  IAM work before it can be verified.
- Direct pushes are accepted by the current repository configuration; mandatory
  PR approvals are not in effect.
- The AWS monthly budget target remains USD 5. This change does not raise the
  budget or enable background planning. The budget is an alert, not a hard cap.
- CI/CD is not complete until the owner-approved workflow performs a successful
  GitHub OIDC change-set inspection and actual deployment, followed by smoke
  tests and CloudWatch verification.
