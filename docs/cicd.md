# WinterLink CI/CD

## Workflows

- `.github/workflows/ci.yml` runs Python lint/type/tests, mobile lint/type/tests,
  and SAM validation for pull requests and pushes to `main`.
- `.github/workflows/deploy.yml` runs only for backend, optimizer, infrastructure,
  contract, deployment-script, or workflow changes merged to `main`. Mobile-only
  and documentation-only changes do not deploy.
- The deployment job uses one `sheltergraph-dev` concurrency group, the
  `production` GitHub environment, read-only contents permission, and OIDC.

## GitHub to AWS

`infra/github-oidc.yaml` creates the GitHub OIDC provider and
`ShelterGraphGitHubDeploy`. The trust policy is repository-specific and accepts
only `main` or the `production` GitHub environment. Store only the role ARN as
the `AWS_DEPLOY_ROLE_ARN` GitHub Actions secret or environment variable.
No AWS access key or secret should be stored.

The deployment role is intentionally limited to the `sheltergraph-dev`
CloudFormation stack and Sydney region where resource APIs support scoping.
SAM-managed artifact repositories, Lambda, API Gateway, Cognito, DynamoDB,
logs, ECR, S3, and IAM resources still require CloudFormation/SAM operations.
The template contains no AdministratorAccess policy.

Deploy the identity stack once:

```powershell
aws cloudformation deploy `
  --template-file infra/github-oidc.yaml `
  --stack-name sheltergraph-github-oidc `
  --region ap-southeast-2 `
  --profile winterlink-dev `
  --capabilities CAPABILITY_NAMED_IAM `
  --parameter-overrides GitHubThumbprint=6938fd4d98bab03faadb97b34396831e3780aea1
```

Copy `DeploymentRoleArn` from the stack output into the protected
`production` GitHub environment as `AWS_DEPLOY_ROLE_ARN`. Configure the
`production` environment as required-review and add Shresth as the reviewer.

## Change-set safety

The deployment workflow runs `sam build`, creates a change set with
`--no-execute-changeset`, and invokes `scripts/inspect_change_set.py`.
The guard blocks:

- any `Remove` or `Replace` action;
- replacement of any resource;
- modification of DynamoDB tables;
- modification of Cognito user pools, domains, or app clients.

Only a non-destructive reviewed change set may reach `execute-change-set`.
Sensitive infrastructure changes must stop for team/environment approval and
must not be forced through by a workflow or script. The existing stack data
and operational resources are never deleted or reseeded.

## Repository protection

Configure `main` with required pull request review, one required approving
review, no force pushes, no branch deletion, dismissal of stale approvals, and
required CI check names: `Python (lint + typecheck + pytest)`,
`Infrastructure validation`, and `App (lint + format + typecheck + vitest)`.
A protected `production` environment requires one manual approval for the
deployment job. These settings are not considered enabled until verified with
GitHub CLI/API.

## Rollback

CloudFormation update rollback is the first recovery mechanism. For an
application regression, restore or reapply the previous source in a feature
branch and create a new reviewed change set; do not reset tables or reseed
users. DynamoDB, Cognito, and S3 data are not recreated by a code rollback.
Stack deletion or cleanup of retained resources requires separate owner review.

## Verification status

- Actual local baseline: mobile 48/48 passing; Python 260 passing, 5 skipped,
  with one current Windows temp-directory permission error.
- AWS stack `sheltergraph-dev` was verified `UPDATE_COMPLETE`.
- AWS OIDC provider `token.actions.githubusercontent.com` was verified.
- AWS stack `sheltergraph-github-oidc` deployed role
  `arn:aws:iam::774051615661:role/ShelterGraphGitHubDeploy`.
- AWS budget `WinterLink-Dev-Budget` exists with a USD 5 monthly limit and
  USD 0 reported actual spend, subject to billing delay.
- GitHub CLI is installed as a portable tool but has no authenticated GitHub
  session in this environment. Branch protection, environment approval, secret,
  collaborator, and Actions status remain manual or require `gh auth login`.
