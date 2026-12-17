"""Coordinator approval of a versioned proposal."""

from __future__ import annotations

from typing import Any

from sheltergraph_backend.auth.identity import get_actor
from sheltergraph_backend.handlers.http import json_body, path_id, serve
from sheltergraph_backend.models.operations import ApprovePlanInput
from sheltergraph_backend.services.approval import approve_plan


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    return serve(
        event,
        lambda: approve_plan(
            event,
            get_actor(event),
            path_id(event),
            ApprovePlanInput.model_validate(json_body(event)),
        ),
    )
