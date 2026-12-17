"""Shared helpers for Lambda API Gateway handlers."""

from __future__ import annotations

import json
from typing import Any


def json_response(status_code: int, payload: dict[str, Any]) -> dict[str, Any]:
    """Wrap a JSON payload in an API Gateway Lambda proxy response."""
    return {
        "statusCode": status_code,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps(payload, separators=(",", ":")),
    }


def not_implemented_response(endpoint: str) -> dict[str, Any]:
    """Return a standard 501 HTTP API Gateway v2 response with structured Error JSON."""
    return json_response(
        501,
        {
            "code": "NOT_IMPLEMENTED",
            "message": f"TODO(Shresth): implement handler for {endpoint}",
            "details": {"endpoint": endpoint},
        },
    )
