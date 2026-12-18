"""Invoke the separately packaged optimizer with a bounded request and response."""

from __future__ import annotations

import json
from functools import lru_cache
from time import perf_counter
from typing import Any

import boto3
from botocore.config import Config

from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.observability import solver_metrics
from sheltergraph_backend.runtime import setting

MAX_PAYLOAD = 1024 * 1024


@lru_cache
def lambda_client() -> Any:
    return boto3.client(
        "lambda",
        config=Config(connect_timeout=2, read_timeout=24, retries={"total_max_attempts": 1}),
    )


def invoke_optimizer(snapshot: dict[str, Any], solver: str) -> dict[str, Any]:
    started = perf_counter()
    succeeded = False
    try:
        result = _invoke(snapshot, solver)
        succeeded = True
        return result
    finally:
        solver_metrics(solver, (perf_counter() - started) * 1000, succeeded)


def _invoke(snapshot: dict[str, Any], solver: str) -> dict[str, Any]:
    body = json.dumps(
        {"solver": solver, "snapshot": snapshot}, separators=(",", ":"), allow_nan=False
    ).encode()
    if len(body) > MAX_PAYLOAD:
        raise ApiProblem(503, "SOLVER_INPUT_LIMIT", "The planning input exceeds the demo limit.")
    response = lambda_client().invoke(
        FunctionName=setting("OPTIMIZER_FUNCTION"),
        InvocationType="RequestResponse",
        Payload=body,
    )
    stream = response.get("Payload")
    if stream is None:
        raise ApiProblem(503, "SOLVER_FAILED", "The optimizer did not return a result.")
    try:
        if response.get("FunctionError") or response.get("StatusCode") != 200:
            raise ApiProblem(503, "SOLVER_FAILED", "The optimizer did not return a usable result.")
        encoded = stream.read(MAX_PAYLOAD + 1)
        if len(encoded) > MAX_PAYLOAD:
            raise ApiProblem(
                503, "SOLVER_OUTPUT_LIMIT", "The optimizer result exceeds the demo limit."
            )
        result = json.loads(encoded)
        if not isinstance(result, dict):
            raise ValueError
        return result
    except (ValueError, UnicodeError) as exc:
        raise ApiProblem(
            503, "SOLVER_INVALID_RESPONSE", "The optimizer returned an invalid result."
        ) from exc
    finally:
        stream.close()
