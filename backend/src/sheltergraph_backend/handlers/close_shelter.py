"""Close a shelter without releasing its active reservations."""

from __future__ import annotations

from typing import Any

from sheltergraph_backend.auth.identity import get_actor
from sheltergraph_backend.handlers.http import json_body, path_id, serve
from sheltergraph_backend.models.operations import CloseShelterInput
from sheltergraph_backend.services.closure import close_shelter


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    return serve(
        event,
        lambda: close_shelter(
            event,
            get_actor(event),
            path_id(event),
            CloseShelterInput.model_validate(json_body(event)),
        ),
    )
