"""Stub handler for POST /plans/{id}/approve."""

from __future__ import annotations

from typing import Any

from sheltergraph_backend.handlers._common import not_implemented_response


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """Approve a plan and atomically reserve beds (TODO: DynamoDB TransactWriteItems)."""
    return not_implemented_response("POST /plans/{id}/approve")
