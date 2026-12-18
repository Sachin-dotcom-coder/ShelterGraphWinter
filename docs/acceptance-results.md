# Development acceptance results

Date: 18 December 2026. Baseline checkout: `main` at `0fa2b20`.
Environment: the existing `sheltergraph-dev` stack in `ap-southeast-2`,
using the `winterlink-dev` profile. All people and operational requests
used in these checks are synthetic.

## Deployment safety

Three changes were prepared using the existing stack and reviewed before
execution:

| Change set | Reviewed changes | Data-resource safety |
|---|---|---|
| samcli-deploy1797597507 | Four additions and fourteen in-place modifications | Zero deletions or replacements. No DynamoDB or Cognito resource changes. |
| samcli-deploy1797598601 | Eighteen in-place modifications for solver startup and deadlines | Zero deletions or replacements. No DynamoDB or Cognito changes. Referenced IAM role properties remained identical. |
| winterlink-optimizer-cpu-20261218130956 | Six dependency-related modifications | Processed templates differed only in optimizer memory, 1024 to 2048 MB. No deletions, replacements, database changes or Cognito changes. |

The pickup addition consists of one Lambda, its IAM role, invocation
permission and retained log group. The optimizer image digest is
`sha256:2dc825b5aa410151d6d0b3e742b7b6980ae2967b0a80c26d185047ad3906ea53`.
The later memory update reuses the exact deployed artifacts and parameter
values. Background planning remains disabled. The deployed application
has fifteen active Lambda functions.

The original `community@example.com` account and password were preserved.
Six separate synthetic acceptance identities cover the three product roles,
two isolated-workspace cases and an unrelated responder team. Generated
passwords are held in ignored Windows-protected local storage. Access and
refresh tokens were used in memory and excluded from reports.

## Authenticated functional evidence

The initial run completed request creation, duplicate handling and
verification, then encountered an optimizer initialization timeout.
CloudWatch recorded a ten-second initialization timeout followed by an
eight-second invocation timeout. Shelter counters remained unchanged.
Heavy imports were deferred, numerical-library threads bounded, and outer
deadlines aligned. The existing verified request was resumed.

| Check | Actual result |
|---|---|
| Hosted Cognito code flow with S256 PKCE and state verification | Passed for all six synthetic identities |
| Cognito refresh-token exchange and authenticated membership | Passed for all six identities |
| Missing or invalid access token | HTTP 401 |
| ID token without the required API access scope | HTTP 403 |
| Community and responder coordinator-state access | HTTP 403 |
| Concurrent retries of request creation with the same operation identity | Same created request returned |
| Identical request retry | Original HTTP 201 result replayed |
| Same identity with changed request input | HTTP 409 |
| Coordinator verification | HTTP 200 and VERIFIED status |
| Cross-workspace request and pickup reads | HTTP 404 |
| Community and responder approval attempts | HTTP 403 |
| Isolated coordinator approval attempt | HTTP 404 and no reservation |
| Real assisted CP-SAT planning | HTTP 201, OPTIMAL, mathematical runtime 1540 ms |
| Planning route provenance | Explicit `distance_fallback` estimates |
| Two concurrent approvals | One HTTP 200 and one HTTP 409 |
| Winning approval retry | Original successful result replayed |
| Stale proposal approval | HTTP 409 |
| Assigned responder task listing | Correct committed reservation returned |
| Assigned exact pickup retrieval | HTTP 200 and expected synthetic location |
| Missing-token pickup retrieval | HTTP 401 |
| Incorrect-team pickup and transition | HTTP 404 |
| Pickup confirmation and admission | HTTP 200 for both valid transitions |
| Completed assignment pickup retrieval | HTTP 404 for responder and owner |
| Short-lived consent expiry | Initially HTTP 200, then HTTP 404 for owner and coordinator |
| Actual mobile TypeScript client | Authenticated role reads and 401 refresh retry passed |
| Injected lost response after an actual server commit | Mobile retry recovered the receipt and repeated the same result |

The resumed deployed suite returned **4 passed in 65.50 seconds**. Intake
concurrency and verification were established in the preceding run and
were preserved through recovery. The live harness runs the actual
TypeScript API client under Node. Native browser callbacks and SecureStore
behavior require physical-device acceptance.

The verified synthetic identifiers are:

- Request: `40439b6a-1cb6-4d33-909e-473f7fef9c7c`
- Plan: `a22672ce-cbfc-4833-a43a-8520639156b3`
- Assignment: `9ba5780b-6576-438c-8a1a-b0286311285a`

| Shelter counter | Before | After |
|---|---:|---:|
| Capacity | 10 | 10 |
| Occupied | 7 | 8 |
| Reserved | 0 | 0 |
| Available | 3 | 2 |

The team returned to AVAILABLE with no active assignment pointer.
Strong reads found three requests, one plan, one assignment, nine audit
events and eight receipts in `demo-public`. The additional pending
requests exercise response-loss recovery and expired consent. They remain
as synthetic evidence. No reseeding or data deletion was used.

## Isolated solver comparison

Both AWS scenarios used seed 9 and actual solver invocations. Operational
shelter counters were checked before and after and remained equal.

| Scenario | Greedy assigned groups | Optimized assigned groups | Optimized status |
|---|---:|---:|---|
| scarce_capacity | 1 | 2 | OPTIMAL |
| shelter_closure | 1 | 1 | OPTIMAL |

These results describe the specific generated snapshots. Mobile timeline
replay is separately labeled as fixture replay.

## Monitoring and bounded performance

The post-startup-fix log window began at 12:58:13 UTC and was inspected at
13:04:18 UTC. It contained five optimizer invocations, zero optimizer
errors, zero detected runtime errors and zero sensitive-field marker
matches. Expected authorization, missing-resource and stale-plan errors
were visible as HTTP 403, 404 and 409.

CloudWatch exposed Requests, Duration, Conflicts, ServerErrors,
SolverDuration and SolverErrors under `WinterLink/Operations`.
The first successful cold planning invocation took 20366.42 ms including
the service call. Lambda reported 19770.22 ms execution and 206.34 ms
initialization at 1024 MB, which motivated the memory-only headroom update.
Subsequent simulation service-call timings were 21.04–323.89 ms.
Cold-start observations include cache and initialization effects.

The final memory-only update reached UPDATE_COMPLETE with 2048 MB.
Authenticated read and refresh checks returned **3 passed, 1 skipped**
after that update. The mutating workflow was intentionally skipped on
that verification run, preserving the completed journey and available beds.
Both simulation scenarios passed again with identical allocation counts.

The final monitoring window was 13:11:41–13:15:21 UTC. Four optimizer
invocations completed with zero optimizer errors, zero detected runtime
errors and zero sensitive-field marker matches. Fresh-environment Lambda
reports showed 243.32 ms execution plus 172.02 ms initialization, and
857.18 ms execution plus 167.95 ms initialization. Corresponding simulation
service-call measurements were 915.50 and 1464.19 ms, followed by 20.95 and
85.39 ms for later calls. These observations include configuration and
cache effects and are not a controlled memory-performance comparison.

The deployed health benchmark used twenty requests and two workers from
the Windows development machine:

| Measurement | Observed value |
|---|---:|
| Successful responses | 20/20 |
| p50 | 613.49 ms |
| p95 | 726.73 ms |
| Maximum | 748.31 ms |
| Throughput | 3.14 requests/sec |

These are client-observed health timings including network and TLS.
Broader load capacity and a latency distribution for rescue mutations
remain unmeasured. AWS Budgets reported USD 0 actual spend against the
USD 5 monthly target during this session. Billing updates can lag.
No queue pipeline, provisioned concurrency, paid build service or live
routing service was enabled.

## Local quality and Android artifact

- Python suite: 261 passed, five opt-in tests skipped in the default local
  run. The AWS checks were executed separately. One existing optimizer
  fixture serialization warning remains.
- Mobile suite: 48 passed. Final changed screen rendering checks also passed.
- Ruff, mypy, ESLint, TypeScript and formatting checks passed.
- Docker SAM build and source/built-template validation were performed.
- An actual ARM64 release APK was built locally. The final incremental
  build returned BUILD SUCCESSFUL with 900 tasks considered.
- APK public configuration was inspected. Mock mode is false, the
  `sheltergraph` scheme is included and the live API URL is present in the
  compiled bundle. Native maps are explicitly disabled without a key.

Artifact: `app/android/app/build/outputs/apk/release/app-release.apk`.
Size: 35,938,700 bytes.
SHA-256: `74720f45f362ab7dd0b86f9c3eb830ed8c2caa308607c9f2a97e1dcf9c6934d5`.
This internal APK uses the generated development signing key. It has
not been installed or tested on a physical handset in this session.

## Remaining acceptance boundaries

| Item | Status and reason |
|---|---|
| Physical Android sign-in, callbacks, permission prompts, refresh, logout and reconnect | Pending at Shresth's explicit request |
| Native basemap | Blocked on an approved restricted Android Maps key |
| Provider road routing | Teammate adapter is absent from the inspected checkout. Labeled synthetic estimates remain in use. |
| Mobile fixture replay | Implemented and labeled. Cloud simulation is separately verified. |
| Background planning | Implemented, disabled and unverified on AWS |
| Larger performance tests and automated cloud deployment | Deferred to preserve the bounded development scope and budget |
| Final device walkthrough and recording | Pending device acceptance |

## Changed implementation areas

| Area | Files and purpose |
|---|---|
| Packaging and infrastructure | Existing root `.dockerignore` fix retained. `infra/template.yaml` adds protected pickup reads and solver resource budgets. `infra/samconfig.toml.example` records Sydney/profile defaults. |
| Backend | `handlers/get_pickup.py`, `services/pickup.py`, `services/optimizer_client.py`, `observability.py` and `backend/optimizer_lambda/handler.py` implement privacy and solver startup fixes. |
| Shared contract | `contracts/openapi.yaml` adds the pickup view. `app/src/api/types.ts` was regenerated with the pinned generator. |
| Mobile foundations | `api/client.ts`, `api/authTransport.ts`, `api/transport.ts`, `auth/AuthProvider.tsx`, `query/privatePickup.ts` and `state/useOnlineFocus.ts` attach tokens and bound private data visibility. |
| Mobile integration | Community manual coordinates, coordinator pickup reveal, truthful responder state, map fallback, fixture route guards and replay labeling were corrected in the existing screens. |
| Build configuration | `app/app.config.ts` exposes native map readiness. `app/eas.json` adds explicit live profiles. Application dependency versions were preserved. |
| Tests and tooling | Pickup authorization/expiry tests, startup and infrastructure checks, safe provisioning tests, live transport tests and expanded AWS acceptance checks were added. The provisioning, PKCE, TypeScript probe, observability and bounded benchmark scripts are reusable. |
| Documentation | Sydney deployment, security, verification, architecture and contribution documentation now reflect the deployment evidence and remaining acceptance boundaries. |
