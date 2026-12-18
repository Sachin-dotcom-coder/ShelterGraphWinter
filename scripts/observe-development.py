"""Summarize recent development logs without printing event payloads."""

from __future__ import annotations

import argparse
import json
from collections import Counter
from datetime import UTC, datetime, timedelta

from demo_support import deployment


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--profile", default="winterlink-dev")
    parser.add_argument("--region", default="ap-southeast-2")
    parser.add_argument("--stack", default="sheltergraph-dev")
    parser.add_argument("--minutes", type=int, choices=range(1, 61), default=30)
    parser.add_argument("--since-update", action="store_true")
    args = parser.parse_args()
    session, _, resources = deployment(args.profile, args.region, args.stack)
    logs = session.client("logs")
    start = datetime.now(UTC) - timedelta(minutes=args.minutes)
    if args.since_update:
        stack = session.client("cloudformation").describe_stacks(StackName=args.stack)["Stacks"][0]
        start = max(start, stack.get("LastUpdatedTime", stack["CreationTime"]))
    summary = {}
    for logical, physical in resources.items():
        if not logical.endswith("Function"):
            continue
        counts = Counter()
        statuses = Counter()
        codes = Counter()
        durations = []
        options = {
            "logGroupName": "/aws/lambda/" + physical,
            "startTime": int(start.timestamp() * 1000),
            "limit": 500,
        }
        try:
            for _ in range(3):
                page = logs.filter_log_events(**options)
                for event in page["events"]:
                    message = event["message"]
                    counts["events"] += 1
                    counts["lambdaReports"] += int(message.startswith("REPORT"))
                    counts["runtimeErrors"] += int(
                        "Task timed out" in message
                        or "Traceback (most recent call last)" in message
                        or message.startswith("[ERROR]")
                    )
                    counts["sensitiveMarkers"] += int(
                        any(
                            marker in message
                            for marker in (
                                "Bearer ",
                                '"preciseCoordinates"',
                                '"refresh_token"',
                                '"access_token"',
                                '"Authorization"',
                            )
                        )
                    )
                    try:
                        metric = json.loads(message)
                    except ValueError:
                        continue
                    if not isinstance(metric, dict):
                        continue
                    counts["embeddedMetricEvents"] += int("_aws" in metric)
                    if "status" in metric:
                        statuses[str(metric["status"])] += 1
                    if "code" in metric:
                        codes[metric["code"]] += 1
                    if metric.get("event") == "optimizer_invocation":
                        counts["optimizerInvocations"] += 1
                        counts["optimizerErrors"] += metric.get("SolverErrors", 0)
                        durations.append(metric["SolverDuration"])
                if not page.get("nextToken"):
                    break
                options["nextToken"] = page["nextToken"]
        except logs.exceptions.ResourceNotFoundException:
            counts["missingLogGroup"] += 1
        summary[logical] = {
            **dict(counts),
            "httpStatuses": dict(statuses),
            "errorCodes": dict(codes),
            "solverDurationsMs": durations,
        }
    cloudwatch = session.client("cloudwatch")
    metric_names = sorted(
        {
            item["MetricName"]
            for item in cloudwatch.list_metrics(Namespace="WinterLink/Operations").get(
                "Metrics", []
            )
        }
    )
    optimizer = resources["OptimizerFunction"]
    now = datetime.now(UTC)
    invocations = cloudwatch.get_metric_statistics(
        Namespace="AWS/Lambda",
        MetricName="Invocations",
        Dimensions=[{"Name": "FunctionName", "Value": optimizer}],
        StartTime=start,
        EndTime=now,
        Period=60,
        Statistics=["Sum"],
    )
    print(
        json.dumps(
            {
                "observedAt": datetime.now(UTC).isoformat(),
                "region": args.region,
                "windowMinutes": args.minutes,
                "windowStart": start.isoformat(),
                "functions": summary,
                "embeddedMetricNames": metric_names,
                "optimizerCloudWatchInvocationCount": sum(
                    row["Sum"] for row in invocations["Datapoints"]
                ),
            },
            indent=2,
        )
    )
    return int(any(row.get("sensitiveMarkers", 0) for row in summary.values()))


if __name__ == "__main__":
    raise SystemExit(main())
