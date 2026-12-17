"""Directed route validation and a clearly labeled synthetic-workspace fallback."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from math import asin, ceil, cos, radians, sin, sqrt
from typing import Any

from sheltergraph_backend.errors import ApiProblem

EdgeKey = tuple[str, str, str]
EDGE_SOURCES = {"amazon_location", "distance_fallback", "synthetic_fixture"}


def usable_edges(
    entries: list[dict[str, Any]],
    now: datetime,
) -> dict[EdgeKey, dict[str, Any]]:
    edges = {}
    seen: set[EdgeKey] = set()
    for edge in entries:
        leg, from_id, to_id = edge["leg"], edge["fromId"], edge["toId"]
        if leg not in {"TEAM_TO_REQUEST", "REQUEST_TO_SHELTER"} or not from_id or not to_id:
            raise ValueError("Invalid route identity")
        key = (leg, from_id, to_id)
        if key in seen or edge["source"] not in EDGE_SOURCES:
            raise ValueError("Duplicate route edge or unknown provenance")
        seen.add(key)
        timestamp = datetime.fromisoformat(edge["generatedAt"])
        if timestamp.tzinfo is None or timestamp > now + timedelta(minutes=1):
            raise ValueError("Invalid route timestamp")
        minutes = edge["minutes"]
        if edge["availability"] == "REACHABLE":
            if type(minutes) is not int or minutes < 0:
                raise ValueError("Reachable routes require nonnegative minutes")
            if now - timestamp <= timedelta(minutes=15):
                edges[key] = edge
        elif (
            edge["availability"] not in {"UNREACHABLE", "PROVIDER_UNAVAILABLE"}
            or minutes is not None
        ):
            raise ValueError("Unavailable routes must omit usable minutes")
    return edges


def _minutes(origin: dict[str, Any], destination: dict[str, Any]) -> int:
    lat1, lng1 = radians(float(origin["lat"])), radians(float(origin["lng"]))
    lat2, lng2 = radians(float(destination["lat"])), radians(float(destination["lng"]))
    hav = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin((lng2 - lng1) / 2) ** 2
    km = 2 * 6371 * asin(sqrt(min(1.0, max(0.0, hav))))
    return ceil(km * 2)  # Synthetic estimate at 30 km/h.


def demo_matrix(workspace: str, snapshot: dict[str, Any], now: datetime) -> list[dict[str, Any]]:
    if not workspace.startswith("demo-"):
        raise ApiProblem(503, "ROUTING_UNAVAILABLE", "No live routing provider is configured.")
    requests = [row for row in snapshot["requests"] if row["status"] == "VERIFIED"]
    shelters = [row for row in snapshot["shelters"] if row["status"] == "OPEN"]
    teams = [row for row in snapshot["teams"] if row["availability"] == "AVAILABLE"]
    if len(requests) * (len(shelters) + len(teams)) > 1500:
        raise ApiProblem(503, "ROUTING_LIMIT", "The demo routing matrix is too large.")
    stamp = now.astimezone(UTC).isoformat()
    return [
        {
            "leg": leg,
            "fromId": left["id"],
            "toId": right["id"],
            "minutes": _minutes(left[left_location], right[right_location]),
            "availability": "REACHABLE",
            "source": "distance_fallback",
            "generatedAt": stamp,
        }
        for leg, origins, destinations, left_location, right_location in (
            ("TEAM_TO_REQUEST", teams, requests, "location", "coarseCoordinates"),
            ("REQUEST_TO_SHELTER", requests, shelters, "coarseCoordinates", "coordinates"),
        )
        for left in origins
        for right in destinations
    ]
