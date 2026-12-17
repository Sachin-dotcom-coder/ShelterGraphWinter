"""Apply a versioned lifecycle transition."""

from __future__ import annotations

from typing import Any

from sheltergraph_backend.auth.identity import get_actor
from sheltergraph_backend.handlers.http import json_body, path_id, serve
from sheltergraph_backend.models.operations import UpdateAssignmentInput
from sheltergraph_backend.services.lifecycle import transition


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    return serve(
        event,
        lambda: transition(
            event,
            get_actor(event),
            path_id(event),
            UpdateAssignmentInput.model_validate(json_body(event)),
        ),
    )
