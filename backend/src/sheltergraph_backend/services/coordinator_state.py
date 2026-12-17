"""Coordinator snapshot projection and bounded duplicate-report hints."""

from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timedelta
from decimal import Decimal
from typing import Any

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.models.shelters import ShelterRecord
from sheltergraph_backend.repositories.workspace import WorkspaceRevisionStore
from sheltergraph_backend.runtime import dynamodb, setting, workspace_repository
from sheltergraph_backend.services.projections import assignment_view
from sheltergraph_backend.services.requests import status_view
from sheltergraph_backend.services.snapshot import read_snapshot


def json_numbers(value: Any) -> Any:
    if isinstance(value, Decimal):
        return int(value) if value == value.to_integral_value() else float(value)
    if isinstance(value, dict):
        return {key: json_numbers(item) for key, item in value.items()}
    if isinstance(value, list):
        return [json_numbers(item) for item in value]
    return value


def coordinator_requests(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    by_location: dict[tuple[Any, ...], list[tuple[str, datetime]]] = defaultdict(list)
    result = []
    for row in rows:
        coordinates = row["coarseCoordinates"]
        key = (coordinates["lat"], coordinates["lng"], row["groupSize"])
        if row["source"] == "COMMUNITY" and row["status"] == "PENDING_VERIFICATION":
            by_location[key].append((row["id"], datetime.fromisoformat(row["createdAt"])))
        result.append(
            {
                "request": status_view(row, staff=True),
                "coarseCoordinates": json_numbers(coordinates),
                "possibleDuplicateIds": [],
            }
        )
    for row, entry in zip(rows, result, strict=True):
        if row["source"] != "COMMUNITY" or row["status"] != "PENDING_VERIFICATION":
            continue
        coordinates = row["coarseCoordinates"]
        key = (coordinates["lat"], coordinates["lng"], row["groupSize"])
        created = datetime.fromisoformat(row["createdAt"])
        entry["possibleDuplicateIds"] = [
            candidate
            for candidate, timestamp in by_location[key]
            if candidate != row["id"] and abs(timestamp - created) <= timedelta(minutes=30)
        ][:5]
    return result


def coordinator_state(actor: Actor) -> dict[str, Any]:
    actor.require_role("COORDINATOR")
    snapshot = read_snapshot(
        actor.workspace_id,
        WorkspaceRevisionStore(dynamodb(), setting("WORKSPACE_STATE_TABLE")),
        {
            name: workspace_repository(setting_name, actor.workspace_id)
            for name, setting_name in (
                ("shelters", "SHELTERS_TABLE"),
                ("requests", "REQUESTS_TABLE"),
                ("teams", "TEAMS_TABLE"),
                ("assignments", "ASSIGNMENTS_TABLE"),
            )
        },
    )
    shelter_status = {row["id"]: row["status"] for row in snapshot["shelters"]}
    return {
        "snapshotVersion": snapshot["snapshotVersion"],
        "generatedAt": snapshot["generatedAt"],
        "shelters": [
            ShelterRecord.model_validate(row).public_view() for row in snapshot["shelters"]
        ],
        "requests": coordinator_requests(snapshot["requests"]),
        "teams": [
            json_numbers(
                {key: row[key] for key in ("id", "seats", "availability", "location", "version")}
            )
            for row in snapshot["teams"]
        ],
        "committedAssignments": [
            assignment_view(row, shelter_closed=shelter_status.get(row["shelterId"]) != "OPEN")
            for row in snapshot["assignments"]
        ],
    }
