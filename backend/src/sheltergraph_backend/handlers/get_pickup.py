"""Return consented pickup data only to authorized actors."""

from typing import Any

from sheltergraph_backend.auth.identity import get_actor
from sheltergraph_backend.handlers.http import path_id, serve
from sheltergraph_backend.services.pickup import get_pickup


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    response = serve(event, lambda: get_pickup(get_actor(event), path_id(event)))
    response["headers"]["Cache-Control"] = "no-store"
    response["headers"]["Pragma"] = "no-cache"
    return response
