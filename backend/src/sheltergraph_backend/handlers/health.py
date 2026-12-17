"""Liveness handler for GET /health."""

from __future__ import annotations

from typing import Any

from sheltergraph_backend.handlers._common import json_response


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """Confirm the Lambda handler can run."""
    return json_response(200, {"status": "ok"})
