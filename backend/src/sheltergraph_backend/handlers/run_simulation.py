"""Read-only synthetic comparison for authorized coordinators."""

from typing import Any

from sheltergraph_backend.auth.identity import get_actor
from sheltergraph_backend.handlers._common import json_response
from sheltergraph_backend.handlers.http import json_body, serve
from sheltergraph_backend.services.simulation import SimulationInput, run_simulation


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    return serve(
        event,
        lambda: json_response(
            200,
            run_simulation(get_actor(event), SimulationInput.model_validate(json_body(event))),
        ),
    )
