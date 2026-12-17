"""Allowlisted operational assignment responses."""

from __future__ import annotations

from typing import Any


def assignment_view(row: dict[str, Any], *, shelter_closed: bool = False) -> dict[str, Any]:
    keys = ("id", "planId", "requestId", "shelterId", "mode", "teamId", "status")
    response = {key: row[key] for key in keys}
    response.update(groupSize=int(row["groupSize"]), version=int(row["version"]))
    if "previousStatus" in row:
        response["previousStatus"] = row["previousStatus"]
    if shelter_closed and row["status"] in {"RESERVED", "PICKED_UP"}:
        response.update(status="NEEDS_REVIEW", previousStatus=row["status"])
    return response
