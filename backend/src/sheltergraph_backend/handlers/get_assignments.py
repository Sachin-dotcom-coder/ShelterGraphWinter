"""List active commitments for the authenticated responder."""

from typing import Any

from sheltergraph_backend.auth.identity import get_actor
from sheltergraph_backend.handlers._common import json_response
from sheltergraph_backend.handlers.http import serve
from sheltergraph_backend.services.assignments import my_assignments


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    return serve(event, lambda: json_response(200, my_assignments(get_actor(event))))
