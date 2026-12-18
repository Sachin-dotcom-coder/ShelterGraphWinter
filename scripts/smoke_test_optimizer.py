import argparse
import json
import os
from pathlib import Path
from typing import Any

import boto3

FIXTURE = (
    Path(__file__).resolve().parents[1] / "contracts" / "fixtures" / "snapshot_greedy_loses.json"
)
VALID_STATUSES = {"optimal", "feasible", "timeout_fallback"}


def verify_optimizer(client: Any, function_name: str) -> dict[str, Any]:
    snapshot = json.loads(FIXTURE.read_text(encoding="utf-8"))
    response = client.invoke(
        FunctionName=function_name,
        InvocationType="RequestResponse",
        Payload=json.dumps({"snapshot": snapshot, "solver": "cpsat"}).encode("utf-8"),
    )
    if response.get("StatusCode") != 200 or response.get("FunctionError"):
        raise RuntimeError(
            f"Optimizer invocation failed: status={response.get('StatusCode')}, "
            f"function_error={response.get('FunctionError')}"
        )
    plan = json.loads(response["Payload"].read())
    if not isinstance(plan, dict):
        raise RuntimeError("Optimizer response was not a JSON object")
    if plan.get("solver") != "cpsat":
        raise RuntimeError("Optimizer response did not identify the CP-SAT solver")
    if plan.get("snapshotVersion") != snapshot["snapshotVersion"]:
        raise RuntimeError("Optimizer response has an unexpected snapshot version")
    if plan.get("solverStatus") not in VALID_STATUSES or not plan.get("assignments"):
        raise RuntimeError("Optimizer did not return a valid non-empty proposal")
    return plan


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--function-name", default=os.environ.get("OPTIMIZER_FUNCTION"))
    parser.add_argument("--region", default="ap-southeast-2")
    args = parser.parse_args()
    if not args.function_name:
        parser.error("--function-name or OPTIMIZER_FUNCTION is required")
    client = boto3.client("lambda", region_name=args.region)
    plan = verify_optimizer(client, args.function_name)
    print(
        "Optimizer smoke test passed: "
        f"solver={plan['solver']} status={plan['solverStatus']} "
        f"assignments={len(plan['assignments'])}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
