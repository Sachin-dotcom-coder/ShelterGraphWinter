"""Stub handler for GET /state."""

from __future__ import annotations

from typing import Any

from sheltergraph_backend.auth.identity import get_actor
from sheltergraph_backend.handlers._common import json_response
from sheltergraph_backend.handlers.http import serve
from sheltergraph_backend.services.coordinator_state import coordinator_state


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """Return current operational snapshot (TODO: read consistent DynamoDB state)."""
    return serve(event, lambda: json_response(200, coordinator_state(get_actor(event))))
