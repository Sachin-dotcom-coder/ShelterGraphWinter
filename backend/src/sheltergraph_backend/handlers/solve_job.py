"""Process SQS messages independently and let SQS redrive exhausted failures."""

from __future__ import annotations

import json
from typing import Any

from sheltergraph_backend.services.jobs import process_job


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    failures = []
    for record in event["Records"]:
        try:
            message = json.loads(record["body"])
            process_job(
                message["workspaceId"],
                message["jobId"],
                int(record["attributes"]["ApproximateReceiveCount"]),
            )
        except Exception:
            failures.append({"itemIdentifier": record["messageId"]})
    return {"batchItemFailures": failures}
