"""Stub handler for POST /shelters/{id}/closure."""

from __future__ import annotations

from typing import Any

from sheltergraph_backend.handlers._common import not_implemented_response


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """Close a shelter and replan uncommitted assignments (TODO: transaction + replan)."""
    return not_implemented_response("POST /shelters/{id}/closure")
