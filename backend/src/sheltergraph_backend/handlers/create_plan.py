"""Stub handler for POST /plans."""

from __future__ import annotations

from typing import Any

from sheltergraph_backend.auth.identity import get_actor
from sheltergraph_backend.handlers.http import json_body, serve
from sheltergraph_backend.models.operations import CreatePlanInput
from sheltergraph_backend.services.planning import create_plan


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """Generate a proposal from the current workspace revision."""
    return serve(
        event,
        lambda: create_plan(
            event,
            get_actor(event),
            CreatePlanInput.model_validate(json_body(event, optional=True)),
        ),
    )
