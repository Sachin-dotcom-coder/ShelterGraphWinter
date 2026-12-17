"""The public response is an allowlist, even if a row contains extra fields."""

from __future__ import annotations

from typing import Any

from pydantic import ValidationError

from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.handlers._common import json_response
from sheltergraph_backend.handlers.http import serve
from sheltergraph_backend.models.shelters import ShelterRecord
from sheltergraph_backend.runtime import setting, workspace_repository
from sheltergraph_backend.services.snapshot import read_workspace


def get_shelters() -> dict[str, Any]:
    workspace_id = setting("PUBLIC_WORKSPACE_ID")
    repository = workspace_repository("SHELTERS_TABLE", workspace_id)
    try:
        views = [
            ShelterRecord.model_validate(row).public_view() for row in read_workspace(repository)
        ]
    except ValidationError as exc:
        raise ApiProblem(
            503, "INVALID_SHELTER_STATE", "Shelter availability is unavailable."
        ) from exc
    return json_response(200, views)


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    return serve(event, get_shelters)
