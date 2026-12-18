# Sydney development deployment

The existing stack is `sheltergraph-dev` in `ap-southeast-2`, accessed
through the `winterlink-dev` browser-login profile. Mumbai references in
older planning documents describe the initial target region.

## Reuse the existing environment

```powershell
aws login --profile winterlink-dev
aws sts get-caller-identity --profile winterlink-dev --region ap-southeast-2
aws cloudformation describe-stacks --stack-name sheltergraph-dev --profile winterlink-dev --region ap-southeast-2
```

Use the returned API URL, Cognito domain and client ID as public application
configuration. Credentials and user passwords stay outside the application.
The current callbacks are `sheltergraph://auth/callback` and
`sheltergraph://auth/logout`. OAuth uses code flow, S256 PKCE, state
validation and the `openid winterlink/api` scopes.

Browser login credentials require `botocore[crt]` in a local Python
environment. Install this tooling dependency locally when needed. Lambda
uses its execution role and does not need the local browser-login credential
provider.

## Synthetic accounts

The original `community@example.com` account and password are preserved.
The provisioning tool uses separate acceptance accounts:

| Account | Role | Workspace |
|---|---|---|
| acceptance-community@example.com | COMMUNITY | demo-public |
| coordinator@example.com | COORDINATOR | demo-public |
| responder@example.com | RESPONDER | demo-public |
| isolation-community@example.com | COMMUNITY | demo-isolation |
| isolation-coordinator@example.com | COORDINATOR | demo-isolation |
| other-responder@example.com | RESPONDER | demo-public |

The primary responder is linked to `demo-team-a`. The other responder has
an intentionally unrelated team identity for denial tests. Isolation
accounts have no operational seed data.

```powershell
$env:PYTHONPATH = 'backend/src;optimizer/src'
python scripts/provision-demo-users.py
# Review the dry run before allowing writes
python scripts/provision-demo-users.py --apply
python scripts/acceptance-aws.py
# The full journey admits one synthetic person and leaves its audit history
python scripts/acceptance-aws.py --allow-writes
```

For recovery after a planning failure, use
`python scripts/acceptance-aws.py --allow-writes --resume-request REQUEST_ID`.
Resume requires a verified request owned by the acceptance identity.
The report distinguishes the earlier intake checks from the resumed
planning and rescue checks.

Generated passwords are stored using Windows current-user DPAPI in the ignored
`.aws-sam/secrets/demo-users.clixml` file. That store is tied to the Windows
user. Confirmed accounts are preserved on rerun. Conflicting memberships stop
provisioning. Keep the local protected store available for subsequent login
tests. Do not copy it into build artifacts or Git.

The acceptance harness performs actual hosted Cognito sign-in with PKCE and
refresh, then calls the API using scoped access tokens held in process memory.
It intercepts the registered native callback to exchange the code securely.
Physical Android callback handling needs its own device test.

## Build and update

```powershell
sam validate --lint --template-file infra/template.yaml --profile winterlink-dev --region ap-southeast-2
sam build --use-container --template-file infra/template.yaml --profile winterlink-dev --region ap-southeast-2
sam validate --lint --template-file .aws-sam/build/template.yaml --profile winterlink-dev --region ap-southeast-2
sam deploy --template-file .aws-sam/build/template.yaml --stack-name sheltergraph-dev --profile winterlink-dev --region ap-southeast-2 --resolve-s3 --resolve-image-repos --capabilities CAPABILITY_IAM --parameter-overrides EnvironmentName=dev LogRetentionDays=14 EnableOptimizer=true EnableBackgroundPlanning=false --no-execute-changeset
```

The root Docker allowlist includes only the optimizer build inputs. It
prevents SAM from scanning Windows caches and excludes local credentials.
Inspect every resource action and replacement flag in the change set before
executing its exact ID. Stop for unexpected table or Cognito replacement or
deletion. Preserve the existing stack and operational data.

The optimizer and API artifacts, S3 storage, ECR storage, invocations, logs
and transactional reads incur service usage. The monthly budget target is
USD 5. Budget notifications are delayed indicators. Keep acceptance runs
small and leave background queues disabled. Repeating the full workflow
consumes another bed, so inspect current capacity before each run.

## Mobile build

`development-live` and `preview-live` in `app/eas.json` contain the
existing stack's public values with mocks disabled. The original development
profile keeps mock mode. EAS profile configuration is explicit because local
ignored environment files may be absent from remote builds.

For local work, use `app/.env.example` as the starting point and set the
live public values from CloudFormation in ignored `app/.env`. Both API
URL environment names are supported. A restricted Android Google Maps key
is needed to enable the native basemap. With no key configured, list views
and numeric manual location entry remain available.

Physical-device sign-in, permission prompts, account switching, reconnect
behavior and screenshots remain acceptance tasks for Shresth. Fixture replay
and synthetic travel estimates must keep their labels. The provider routing
adapter remains a teammate integration dependency.

The local Windows ARM64 build uses the installed Android Studio JDK and SDK:
Install CMake 3.31.6 through Android Studio's SDK Tools before using the
override. Windows long-path support was already enabled on this machine.

```powershell
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
$env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
cd app
npx expo prebuild --platform android --no-install --skip-dependency-update 'react,react-native'
cd android
.\gradlew.bat :app:assembleRelease '-PreactNativeArchitectures=arm64-v8a' '-Pandroid.cmakeVersion=3.31.6' --no-daemon --console=plain
```

The CMake override selects a newer Ninja for Windows long paths. The source
checkout stays in its existing location. See the
[Expo Windows build guidance](https://docs.expo.dev/troubleshooting/windows-long-paths/).
Generated native files and APKs stay ignored. A locally debug-signed release
APK is suitable for internal testing and requires a separate distribution
signing review before a public release.

## Solver startup and deadlines

The first live planning run exposed an optimizer initialization timeout.
The wrapper now imports mathematical dependencies inside its invocation,
and the optimizer environment limits numerical-library threads. Its
memory allocation is 2048 MB to provide CPU headroom after a measured
near-timeout at 1024 MB. Lambda CPU allocation follows memory allocation.
[AWS memory configuration](https://docs.aws.amazon.com/lambda/latest/dg/configuration-memory.html).
The 20-second invocation deadline fits inside the backend SDK's 24-second
read timeout and the planning Lambda's 29-second deadline. The mobile
planning call allows 35 seconds for the complete HTTP exchange.

The solver's mathematical time limit remains 2.5 seconds. These outer
deadlines include imports, service calls and serialization. A failed
invocation returns a retryable error and consumes no shelter capacity.
Use `--resume-request ID` with the acceptance harness to continue a
verified request after a planning failure. The harness verifies ownership
and state through the live API before resuming.

## Rollback

CloudFormation provides update rollback on deployment failure. For a
post-deployment regression, rebuild the preceding reviewed source and submit
a new change set. Retain the pickup route and resources until safe removal
is explicitly reviewed. Code rollback cannot undo admitted people or audit
events. Never reset tables or reseed the workspace to make a test pass.
Stack deletion and cleanup of SAM-managed storage require separate review.
