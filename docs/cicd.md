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
  returned by CloudFormation. Manual dispatch defaults to inspection-only.
  Execution requires a second owner-only dispatch with the exact ID from the
  reviewed run, so approval occurs after inspecting the proposed changes.
- The deployment job uses one `sheltergraph-dev` concurrency group, the
  `production` GitHub environment, read-only contents permission, and OIDC.
  CI runs are serialized without automatic cancellation, preventing a newer
  push from cancelling a deployment job while CloudFormation is executing.
- Deployment verifies the assumed AWS role/account, stack status, stable API ID,
  active optimizer Lambda, a synthetic CP-SAT proposal, public health, 401 auth
  enforcement, and new CloudWatch error events.
- `AWS_AUTO_DEPLOY` must be exactly `true` for CI to call the deployment
  workflow. It remains `false`; do not enable it until an OIDC deployment has
  completed successfully and the repository owner approves enabling it.

## GitHub to AWS

`infra/github-oidc.yaml` creates the GitHub OIDC provider and
`ShelterGraphGitHubDeploy`. Its live trust requires the exact audience and the
`production` environment subject, which includes immutable owner and repository
IDs.
The deployment environment is restricted to `main`. The role ARN is stored
as the `AWS_DEPLOY_ROLE_ARN` environment secret; the health URL is the
`WINTERLINK_HEALTH_URL` environment variable. No AWS access key or secret is
stored.

The deployment role is intended to be limited to the `sheltergraph-dev`
CloudFormation stack and Sydney region where resource APIs support scoping.
Its policy includes the scoped ECR upload actions needed for the existing
optimizer repository and `ecr:GetAuthorizationToken` on `*` (which does not
support resource-level scoping). The live role now has repository-scoped
`ecr:BatchGetImage` for Docker's manifest existence check. It can update
existing Lambda functions, read the existing Cognito and DynamoDB
configuration, access the named SAM artifact bucket, and perform bounded API
Gateway operations. It cannot create or mutate IAM roles/policies.
AdministratorAccess is not attached.

The approved IAM update added `cloudformation:DeleteChangeSet` on the
`sheltergraph-dev` stack ARN, conditioned on the change-set name starting with
`winterlink-`, and `ecr:BatchGetImage` on the existing optimizer repository.
Cleanup passes the exact change-set name and refuses other prefixes or
executing sets. The OIDC retry confirmed ECR packaging now succeeds.

That retry then failed creating the application change set: CloudFormation
requires `cloudformation:CreateChangeSet` on the AWS-managed
`Serverless-2016-10-31` transform ARN. The local template proposes that exact
transform resource only; this additional IAM change is pending approval and
has not been applied live.
IAM change set
`arn:aws:cloudformation:ap-southeast-2:774051615661:changeSet/winterlink-iam-transform-50336277534/f397ea95-5014-48f1-ae39-ba3c662a872d`
is `CREATE_COMPLETE` / `AVAILABLE`. It modifies only the
`ShelterGraphGitHubDeploy` role's inline `Policies` property in place; it
contains no trust-policy change and requires no replacement. Do not execute it
without explicit owner approval.

The approved IAM stack update also reconciled the stored trust expression to
the working live immutable-ID subject. The target trust value was verified
after the update and the role remained assumable by GitHub OIDC.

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

The workflow can execute only a non-empty, non-destructive inspected set. The
CI caller passes its `execute` input only when `AWS_AUTO_DEPLOY` is enabled;
it is currently disabled. For manual execution, first dispatch with the
default `execute=false`, inspect the reported change-set actions and exact ID,
then dispatch again as the repository owner with `execute=true` and that ID.
The second run re-inspects that exact set before executing it. The `production`
environment currently has a `main` branch policy and no reviewer rule. The
existing stack data and operational resources are never deleted or reseeded.

## Repository contribution and protection

Direct pushes to `main` currently work, and mandatory pull-request approvals
are not enforced. Pull requests are optional, and the same CI jobs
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
5. Automatic deployment is disabled. Manual `workflow_dispatch` defaults to
   inspection-only; only the repository owner can request execution in a
   second dispatch that supplies the reviewed run's exact change-set ID. Do
   not enable `AWS_AUTO_DEPLOY` until that controlled deployment and its
   post-deployment checks succeed.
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

- The approved IAM change set `winterlink-iam-final-20261218-1930` completed
  with `UPDATE_COMPLETE`, adding scoped cleanup and ECR manifest-read actions.
  The local IAM template, deployment workflow, helper, tests, and docs include
  further updates that are not pushed.
- GitHub Actions run
  [50334643376](https://github.com/Shresth2006/ShelterGraphWinter/actions/runs/50334643376)
  authenticated with OIDC and passed template/stack checks, then failed at
  ECR packaging with 403 on the image manifest check. Image layers were
  uploaded, but no manifest or application change set was created and no
  CloudFormation application update ran.
- GitHub Actions run
  [50336277534](https://github.com/Shresth2006/ShelterGraphWinter/actions/runs/50336277534)
  authenticated with OIDC, built and packaged the image, then failed because
  the role lacks permission on the AWS SAM transform ARN. It did not execute
  or apply an application change set. Its failed, unavailable run-owned change
  set was deleted; the application stack was unchanged.
- The read-only baseline passed `/health`, and both missing/invalid-token
  requests returned 401. The stack was `UPDATE_COMPLETE`; API ID
  `ou5j5z4cul`, health/optimizer Lambdas were `Active` with successful updates,
  Cognito estimated 7 users, and all 11 DynamoDB tables were `ACTIVE`. Their
  reported item counts were captured before any change; the users table
  reported 10 items.
- `AWS_AUTO_DEPLOY` remains `false`. No application change set was executed,
  and no AWS application deployment is claimed as verified.
- The live deployment role has scoped cleanup and ECR manifest-read
  permissions. It still lacks the narrowly scoped SAM transform permission
  proposed locally; owner approval and a separate IAM stack update are needed.
- The pending IAM change set above is available for review but has not been
  executed. The role currently has no permission on the SAM transform ARN.
- Direct pushes are accepted by the current repository configuration; mandatory
  PR approvals are not in effect.
- Local verification: backend suite `113 passed, 5 skipped`; Ruff, mypy for
  the changed deployment helpers, cfn-lint, AWS template validation, workflow
  YAML parsing, and `git diff --check` passed. GitHub-hosted CI still needs to
  validate the committed workflow after the owner pushes it.
- The local commit is `8d555fcdb2acb26dc570f1b941db0f5c811d45ea`; it has not
  been pushed.
- The AWS monthly budget target remains USD 5. This change does not raise the
  budget or enable background planning. The budget is an alert, not a hard cap.
- CI/CD is not complete until the owner-approved workflow performs a successful
  GitHub OIDC change-set inspection and actual deployment, followed by smoke
  tests and CloudWatch verification.
