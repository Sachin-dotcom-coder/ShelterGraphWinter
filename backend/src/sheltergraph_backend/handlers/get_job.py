"""Return a job to the coordinator who submitted it."""

from typing import Any

from sheltergraph_backend.auth.identity import get_actor
from sheltergraph_backend.handlers._common import json_response
from sheltergraph_backend.handlers.http import path_id, serve
from sheltergraph_backend.services.jobs import read_job


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    return serve(event, lambda: json_response(200, read_job(get_actor(event), path_id(event))))
