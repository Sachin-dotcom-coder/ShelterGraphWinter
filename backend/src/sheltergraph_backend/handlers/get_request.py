"""Read a request visible to the current actor."""

from typing import Any

from sheltergraph_backend.auth.identity import get_actor
from sheltergraph_backend.handlers.http import path_id, serve
from sheltergraph_backend.services.requests import get_request


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    return serve(event, lambda: get_request(get_actor(event), path_id(event)))
