# Backend verification

Local checks from the repository root use Python 3.12 and the development
dependencies:

```powershell
python -m pytest
ruff check .
ruff format --check .
mypy
```

## Transaction contention

Start a disposable DynamoDB Local instance in memory on loopback:

```powershell
docker run --rm -p 127.0.0.1:8000:8000 amazon/dynamodb-local:latest -jar DynamoDBLocal.jar -inMemory -sharedDb
# In another terminal
$env:WINTERLINK_DYNAMODB_LOCAL_URL = 'http://127.0.0.1:8000'
python -m pytest backend/tests/integration/test_dynamodb_local.py -q
Remove-Item Env:WINTERLINK_DYNAMODB_LOCAL_URL
```

The test creates uniquely named temporary tables with fake credentials. Two
coordinators compete for the final three beds and the same team. The expected
result is one success and one conflict, one assignment, one receipt and one
audit row. Replaying the winning identity must preserve these counts.
This race passed against the Java DynamoDB Local distribution on 2026-12-18.

## Live development workflow

Reuse the existing development stack and inspect current synthetic capacity.
The provisioning and acceptance harness in
[the Sydney runbook](../../docs/deployment-sydney.md) discovers resources,
preserves existing accounts and obtains scoped tokens through real PKCE.
For a separately approved disposable workspace, provide an available team,
an open shelter and three Cognito role memberships.
Set the HTTPS development or staging stage URL using
`WINTERLINK_API_BASE_URL`. Provide short-lived access tokens via
`WINTERLINK_INTEGRATION_COMMUNITY_TOKEN`,
`WINTERLINK_INTEGRATION_COORDINATOR_TOKEN` and
`WINTERLINK_INTEGRATION_RESPONDER_TOKEN` in the process environment.
Set `WINTERLINK_INTEGRATION_WORKSPACE` to the seeded workspace and
`WINTERLINK_INTEGRATION_ALLOW_WRITES=1` only when ready to mutate it.

```powershell
python -m pytest backend/tests/integration -q
```

The workflow performs create, replay, mismatched replay, authorization,
verification, solver invocation, approval, assigned responder pickup and
admission. It leaves the synthetic admitted request in the demo workspace.
The deployed run and recovery from a solver initialization timeout are
recorded in [acceptance results](../../docs/acceptance-results.md).

## Bounded HTTP benchmark

Start the fixture server using `python -m sheltergraph_backend.mock_server`.
Run the following in another terminal:

```powershell
python scripts/benchmark-api.py --base-url http://127.0.0.1:8000 --samples 100 --concurrency 4
```

One local run on 2026-12-18 returned HTTP 200 for 100 of 100 requests,
p50 41.09 ms, p95 69.74 ms and 88.89 requests/sec. These measurements cover
the fixture server health route on the development machine. AWS Lambda cold
starts, DynamoDB round trips, optimizer runtime and real-world load capacity
require distinct measurements. The small deployed health benchmark is
recorded separately in the acceptance report.
