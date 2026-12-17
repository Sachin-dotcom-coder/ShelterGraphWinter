"""Forward committed job references to SQS and report stream record failures."""

from __future__ import annotations

import json
from functools import lru_cache
from typing import Any

import boto3

from sheltergraph_backend.repositories.serialization import deserialize_item
from sheltergraph_backend.runtime import setting


@lru_cache
def queue_client() -> Any:
    return boto3.client("sqs")


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    failures = []
    for record in event["Records"]:
        if record["eventName"] != "INSERT":
            continue
        detail = record["dynamodb"]
        try:
            row = deserialize_item(detail["NewImage"])
            if row["type"] != "PLAN_JOB_QUEUED":
                continue
            queue_client().send_message(
                QueueUrl=setting("PLANNING_QUEUE_URL"),
                MessageBody=json.dumps({"workspaceId": row["workspaceId"], "jobId": row["id"]}),
            )
        except Exception:
            failures.append({"itemIdentifier": detail["SequenceNumber"]})
    return {"batchItemFailures": failures}
