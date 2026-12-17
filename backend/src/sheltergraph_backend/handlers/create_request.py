"""Stub handler for POST /requests."""

from __future__ import annotations

from typing import Any

from sheltergraph_backend.handlers._common import not_implemented_response


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """Create a new outreach request (TODO: validate payload and write to DynamoDB)."""
    return not_implemented_response("POST /requests")
