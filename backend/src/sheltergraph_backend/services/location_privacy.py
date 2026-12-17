"""Separate consented exact pickup data from operational location projections."""

from __future__ import annotations

from datetime import datetime, timedelta
from decimal import Decimal
from typing import Any

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.models.requests import Coordinates, PickupInput

PICKUP_RETENTION = timedelta(hours=24)


def coarse_coordinates(coordinates: Coordinates) -> dict[str, float]:
    return {
        name: float(Decimal(str(value)).quantize(Decimal("0.01")))
        for name, value in (("lat", coordinates.lat), ("lng", coordinates.lng))
    }


def private_pickup(pickup: PickupInput, now: datetime) -> dict[str, Any]:
    deadline = pickup.consentAt + PICKUP_RETENTION
    if pickup.consentAt > now + timedelta(minutes=5) or deadline <= now:
        raise ApiProblem(400, "INVALID_CONSENT_TIME", "Confirm the pickup location again.")
    return {
        **pickup.model_dump(mode="json", exclude_none=True),
        "expiresAt": int(deadline.timestamp()),
        "version": 1,
    }


def pickup_for_actor(
    actor: Actor,
    request: dict[str, Any],
    pickup: dict[str, Any] | None,
    now: datetime,
    *,
    assignment: dict[str, Any] | None = None,
) -> dict[str, Any] | None:
    if request.get("workspaceId") != actor.workspace_id or pickup is None:
        return None
    if pickup.get("workspaceId") != actor.workspace_id or pickup.get("requestId") != request["id"]:
        return None
    assigned_responder = (
        actor.role == "RESPONDER"
        and actor.team_id is not None
        and assignment is not None
        and assignment.get("workspaceId") == actor.workspace_id
        and assignment.get("requestId") == request["id"]
        and assignment.get("teamId") == actor.team_id
        and assignment.get("status") in {"RESERVED", "PICKED_UP"}
    )
    if (
        actor.id != request.get("createdBy")
        and actor.role != "COORDINATOR"
        and not assigned_responder
    ):
        return None
    if not pickup.get("consentAt") or int(pickup["expiresAt"]) <= int(now.timestamp()):
        return None
    return {
        key: pickup[key]
        for key in ("preciseCoordinates", "accuracyMeters", "capturedAt")
        if key in pickup
    }
