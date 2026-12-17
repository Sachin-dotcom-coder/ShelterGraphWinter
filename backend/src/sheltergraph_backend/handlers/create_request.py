"""Create a community assistance request."""

from __future__ import annotations

from typing import Any

from sheltergraph_backend.auth.identity import get_actor
from sheltergraph_backend.handlers.http import json_body, serve
from sheltergraph_backend.models.requests import request_input
from sheltergraph_backend.services.requests import create_request


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    return serve(
        event,
        lambda: create_request(
            event, get_actor(event), request_input.validate_python(json_body(event))
        ),
    )
