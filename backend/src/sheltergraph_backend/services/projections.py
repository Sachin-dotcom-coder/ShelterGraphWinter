"""Allowlisted operational assignment responses."""

from __future__ import annotations

from typing import Any


def assignment_view(row: dict[str, Any]) -> dict[str, Any]:
    keys = ("id", "planId", "requestId", "shelterId", "mode", "teamId", "status")
    response = {key: row[key] for key in keys}
    response.update(groupSize=int(row["groupSize"]), version=int(row["version"]))
    if "previousStatus" in row:
        response["previousStatus"] = row["previousStatus"]
    return response
