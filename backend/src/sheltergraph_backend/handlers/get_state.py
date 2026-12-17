"""Stub handler for GET /state."""

from __future__ import annotations

from typing import Any

from sheltergraph_backend.handlers._common import not_implemented_response


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """Return current operational snapshot (TODO: read consistent DynamoDB state)."""
    return not_implemented_response("GET /state")
