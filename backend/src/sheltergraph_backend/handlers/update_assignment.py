"""Stub handler for PATCH /assignments/{id}."""

from __future__ import annotations

from typing import Any

from sheltergraph_backend.handlers._common import not_implemented_response


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """Update responder assignment progress stage (TODO: optimistic version check)."""
    return not_implemented_response("PATCH /assignments/{id}")
