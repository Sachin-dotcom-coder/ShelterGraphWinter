# WinterLink CI/CD

## Workflows

- `.github/workflows/ci.yml` runs Python lint/type/tests, mobile lint/type/tests,
  cfn-lint/SAM validation for pull requests and pushes to `main`.
- `.github/workflows/deploy.yml` runs only when deployable backend sources,
  optimizer sources, the SAM template, or the deployment workflow change on
  `main`. Tests, contracts-only, mobile-only, and documentation-only changes do
  not deploy.
- The deployment job uses one `sheltergraph-dev` concurrency group, the
  `production` GitHub environment, read-only contents permission, and OIDC.
- Deployment verifies the assumed AWS role/account, stack status, stable API ID,
  active optimizer Lambda, public health, 401 auth enforcement, and new
  CloudWatch error events.

## GitHub to AWS

`infra/github-oidc.yaml` creates the GitHub OIDC provider and
`ShelterGraphGitHubDeploy`. Its trust requires the exact repository name,
immutable repository ID, audience, and `production` environment subject.
The deployment environment is restricted to `main`. The role ARN is stored
as the `AWS_DEPLOY_ROLE_ARN` environment secret; the health URL is the
`WINTERLINK_HEALTH_URL` environment variable. No AWS access key or secret is
stored.

The deployment role is intentionally limited to the `sheltergraph-dev`
CloudFormation stack and Sydney region where resource APIs support scoping.
It can update existing Lambda functions, read the existing Cognito and
DynamoDB configuration, access the named SAM artifact bucket, push to the
existing optimizer ECR repository, and perform bounded API Gateway operations.
It has no permission to delete or replace Lambda, DynamoDB, Cognito, API,
IAM, ECR, or S3 resources, and cannot create or mutate IAM roles/policies.
AdministratorAccess is not attached.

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

The deployment workflow runs `sam build`, creates a change set with
`--no-execute-changeset`, and invokes `scripts/inspect_change_set.py`.
The guard blocks:

- any `Remove` or `Replace` action;
- any conditional replacement or unsupported change-set action;
- additions or modifications to DynamoDB, Cognito, API Gateway API identity,
  IAM roles/policies, or S3 buckets.

Only a non-destructive reviewed change set may reach `execute-change-set`.
Sensitive infrastructure changes must stop for team/environment approval and
must not be forced through by a workflow or script. The existing stack data
and operational resources are never deleted or reseeded.

## Repository protection

`main` requires one pull request approval, stale approval dismissal,
conversation resolution, strict required CI checks, and admin enforcement.
Force pushes and branch deletion are disabled. The required checks are
`Python (lint + typecheck + pytest)`,
`Infrastructure validation`, and `App (lint + format + typecheck + vitest)`.
The `production` environment accepts only the protected `main` branch, requires
approval from Sachin or Vishal, prevents self-review and administrator bypass,
and holds the OIDC role secret.

## Team contribution workflow

1. Sachin works on optimizer changes, Vishal on mobile changes, and Shresth on
   backend/infrastructure changes. Shared contract changes should include the
   affected owners in the review.
2. Each contributor pushes a feature branch and opens a pull request to `main`;
   direct pushes to `main` are blocked by protection.
3. Wait for all three required CI checks, request review from a teammate, resolve
   review conversations, and merge only after one non-author approval.
4. A merge that changes deployable backend/optimizer sources or the SAM template
   queues a serialized AWS deployment. Mobile-only, tests-only and documentation-
   only changes do not deploy.
5. Before deployment, a different teammate (Sachin or Vishal) must approve the
   `production` environment. Do not bypass this gate or put AWS keys in GitHub.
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

- GitHub CLI authenticated as the repository owner with admin access.
- Sachin and Vishal both retain collaborator write access.
- Branch protection and production environment settings are verified through
  the GitHub API.
- Actual local baseline: mobile 48/48 passing; Python 264 passing, 5 skipped.
- AWS stack `sheltergraph-dev` was verified `UPDATE_COMPLETE`.
- AWS OIDC provider `token.actions.githubusercontent.com` was verified.
- AWS stack `sheltergraph-github-oidc` deployed role
  `arn:aws:iam::774051615661:role/ShelterGraphGitHubDeploy`.
- AWS budget `WinterLink-Dev-Budget` exists with a USD 5 monthly limit and
  USD 0 reported actual spend, subject to billing delay.
- A successful GitHub OIDC deployment and deployment approval are still
  required before CI/CD can be marked complete.
