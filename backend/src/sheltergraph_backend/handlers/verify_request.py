"""Verify a pending request as a coordinator."""

from typing import Any

from sheltergraph_backend.auth.identity import get_actor
from sheltergraph_backend.handlers.http import json_body, path_id, serve
from sheltergraph_backend.models.requests import VerifyRequestInput
from sheltergraph_backend.services.requests import verify_request


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    return serve(
        event,
        lambda: verify_request(
            event,
            get_actor(event),
            path_id(event),
            VerifyRequestInput.model_validate(json_body(event)),
        ),
    )
