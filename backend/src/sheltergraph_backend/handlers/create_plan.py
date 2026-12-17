"""Stub handler for POST /plans."""

from __future__ import annotations

from typing import Any

from sheltergraph_backend.auth.identity import get_actor
from sheltergraph_backend.handlers.http import json_body, serve
from sheltergraph_backend.models.operations import CreatePlanInput
from sheltergraph_backend.services.jobs import enqueue
from sheltergraph_backend.services.planning import create_plan


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """Generate a proposal from the current workspace revision."""

    def action() -> dict[str, Any]:
        actor = get_actor(event)
        payload = CreatePlanInput.model_validate(json_body(event, optional=True))
        if payload.execution == "ASYNC":
            return enqueue(event, actor, payload)
        return create_plan(event, actor, payload)

    return serve(event, action)
