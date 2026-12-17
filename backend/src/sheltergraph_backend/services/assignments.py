"""Responder-scoped assignment views."""

from __future__ import annotations

from typing import Any

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.runtime import workspace_repository
from sheltergraph_backend.services.projections import assignment_view
from sheltergraph_backend.services.snapshot import read_workspace

ACTIVE = {"RESERVED", "PICKED_UP", "NEEDS_REVIEW"}


def my_assignments(actor: Actor) -> list[dict[str, Any]]:
    actor.require_role("RESPONDER")
    if not actor.team_id:
        raise ApiProblem(403, "TEAM_REQUIRED", "An active responder team is required.")
    shelters = workspace_repository("SHELTERS_TABLE", actor.workspace_id)
    rows = read_workspace(workspace_repository("ASSIGNMENTS_TABLE", actor.workspace_id))
    results = []
    for row in rows:
        if row.get("teamId") != actor.team_id or row["status"] not in ACTIVE:
            continue
        view = assignment_view(row)
        if row["status"] != "NEEDS_REVIEW":
            shelter = shelters.get(row["shelterId"])
            if shelter is None or shelter["status"] != "OPEN":
                view.update(status="NEEDS_REVIEW", previousStatus=row["status"])
        results.append(view)
    return results
