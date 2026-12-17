"""Shared helpers for Lambda API Gateway handlers."""

from __future__ import annotations

from typing import Any

from sheltergraph_optimizer.models import ApiError


def not_implemented_response(endpoint: str) -> dict[str, Any]:
    """Return a standard 501 HTTP API Gateway v2 response with structured Error JSON."""
    payload = ApiError(
        code="NOT_IMPLEMENTED",
        message=f"TODO(Shresth): implement handler for {endpoint}",
        details={"endpoint": endpoint},
    )
    return {
        "statusCode": 501,
        "headers": {"Content-Type": "application/json"},
        "body": payload.model_dump_json(),
    }
