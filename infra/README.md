# ShelterGraph AWS Infrastructure (`infra/`)

Owner: **Shresth** · Target region: **`ap-south-1` (Mumbai)**

## Prerequisites
- AWS CLI v2 configured with an IAM user or SSO profile (never commit credentials)
- AWS SAM CLI (`sam --version`)
- Docker (required only when building container images or `--use-container`)

## Validate & Build (Local Only)
```bash
sam validate --template-file infra/template.yaml --region ap-south-1
sam build --template-file infra/template.yaml
```

SAM builds the ZIP functions from `backend/src/` and installs runtime packages
listed in `backend/src/requirements.txt`. The current Lambda handlers use the
standard library. The optimizer and local mock have separate dependency paths.
By default the HTTP API exposes public `GET /health` and a protected `GET /me`
scaffold. Keep `EnableOperationalRoutes=false` until the remaining handlers
are ready. A valid access token can reach the `/me` stub, which returns 501
until membership lookup is implemented.

## Identity

The Cognito mobile client is public and uses the authorization code flow.
Mobile sign-in must use PKCE and request the `openid winterlink/api` scopes.
Use the `CognitoAuthBaseUrl`, `CognitoClientId`, and `CognitoIssuer` stack
outputs as public app configuration. The callback and logout URIs must match
the native app configuration and the template parameters. Staff and demo
accounts are provisioned by an administrator. API Gateway requires the
`winterlink/api` access-token scope on protected routes. Backend handlers
will enforce role, workspace, and object permissions separately.

## Deploy
1. Copy `infra/samconfig.toml.example` to `infra/samconfig.toml` (gitignored).
2. Replace any placeholder values for your AWS account/environment.
3. Deploy:
```bash
sam deploy --config-file infra/samconfig.toml
```

## Billing & Budget Alert (Required Before Hackathon Load Tests)
Set a zero-surprise AWS Budgets alert in the AWS Billing console (e.g., USD 5 / USD 10 monthly threshold with email notification) before deploying or running load tests.

## Teardown (Clean Up All Resources)
1. Empty the S3 artifacts bucket (`ArtifactsBucketName` from stack outputs) so CloudFormation can delete it:
   ```bash
   aws s3 rm s3://<ARTIFACTS_BUCKET_NAME> --recursive --region ap-south-1
   ```
2. Delete the CloudFormation stack:
   ```bash
   sam delete --stack-name sheltergraph-dev --region ap-south-1
   ```
3. Verify in the AWS Console (`ap-south-1`) that Lambda functions, DynamoDB tables, API Gateway, CloudWatch LogGroups, and the S3 bucket are deleted.
