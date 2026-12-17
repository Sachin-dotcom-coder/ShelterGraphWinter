"""Input parsing and structured errors for HTTP API v2."""

from __future__ import annotations

import base64
import binascii
import json
from collections.abc import Callable
from typing import Any
from uuid import uuid4

from botocore.exceptions import BotoCoreError, ClientError
from pydantic import ValidationError

from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.handlers._common import json_response


def _reject_constant(value: str) -> None:
    raise ValueError(f"Invalid JSON constant {value}")


def json_body(event: dict[str, Any], *, optional: bool = False) -> dict[str, Any]:
    body = event.get("body")
    if optional and (body is None or body == ""):
        return {}
    try:
        if not isinstance(body, str):
            raise ValueError
        if event.get("isBase64Encoded"):
            body = base64.b64decode(body, validate=True).decode("utf-8")
        value = json.loads(body, parse_constant=_reject_constant)
        if not isinstance(value, dict):
            raise ValueError
        return value
    except (ValueError, UnicodeError, binascii.Error) as exc:
        raise ApiProblem(400, "INVALID_JSON", "Supply a valid JSON object.") from exc


def path_id(event: dict[str, Any]) -> str:
    resource_id = (event.get("pathParameters") or {}).get("id")
    if not isinstance(resource_id, str) or not resource_id.strip():
        raise ApiProblem(400, "INVALID_RESOURCE_ID", "A resource ID is required.")
    return resource_id


def header(event: dict[str, Any], name: str) -> str | None:
    for key, value in (event.get("headers") or {}).items():
        if key.casefold() == name.casefold() and isinstance(value, str):
            return value
    return None


def request_id(event: dict[str, Any]) -> str:
    candidate = (event.get("requestContext") or {}).get("requestId")
    return candidate if isinstance(candidate, str) and candidate else str(uuid4())


def _error(event: dict[str, Any], problem: ApiProblem) -> dict[str, Any]:
    return json_response(
        problem.status,
        {
            "code": problem.code,
            "message": str(problem),
            "requestId": request_id(event),
            "retryable": problem.retryable,
        },
    )


def serve(event: dict[str, Any], action: Callable[[], dict[str, Any]]) -> dict[str, Any]:
    try:
        return action()
    except ApiProblem as exc:
        return _error(event, exc)
    except ValidationError:
        return _error(event, ApiProblem(400, "INVALID_INPUT", "The request fields are invalid."))
    except (ClientError, BotoCoreError):
        return _error(
            event, ApiProblem(503, "DEPENDENCY_UNAVAILABLE", "Please retry.", retryable=True)
        )
