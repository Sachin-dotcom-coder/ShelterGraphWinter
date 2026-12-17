"""Stub handler for POST /plans."""

from __future__ import annotations

from typing import Any

from sheltergraph_backend.handlers._common import not_implemented_response


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """Generate a placement/dispatch plan (TODO: invoke sheltergraph_optimizer)."""
    return not_implemented_response("POST /plans")
