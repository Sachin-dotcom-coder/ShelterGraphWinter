"""Authenticated membership route scaffold."""

from __future__ import annotations

from typing import Any

from sheltergraph_backend.handlers._common import not_implemented_response


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """Return the placeholder response until membership authorization is available."""
    return not_implemented_response("GET /me")
