"""Create an auditable proposal without changing operational capacity or revision."""

from __future__ import annotations

import json
from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.handlers._common import json_response
from sheltergraph_backend.handlers.http import request_id
from sheltergraph_backend.models.operations import CreatePlanInput
from sheltergraph_backend.runtime import setting, workspace_repository
from sheltergraph_backend.services.coordinator_state import json_numbers
from sheltergraph_backend.services.idempotency import operation
from sheltergraph_backend.services.mutations import MutationStore
from sheltergraph_backend.services.optimizer_client import invoke_optimizer
from sheltergraph_backend.services.plan_validation import validate_result
from sheltergraph_backend.services.routing_gateway import EdgeKey, demo_matrix, usable_edges
from sheltergraph_backend.services.snapshot import read_snapshot
from sheltergraph_backend.transactions.common import Transaction

VIRTUAL_TEAM_PREFIX = "self-travel:"


def solver_snapshot(
    snapshot: dict[str, Any], edges: dict[EdgeKey, dict[str, Any]], solver: str
) -> dict[str, Any]:
    requests = snapshot["requests"]
    virtual = {
        row["id"]: VIRTUAL_TEAM_PREFIX + row["id"]
        for row in requests
        if row["approvedMode"] == "SELF_TRAVEL"
    }
    teams = [
        {
            "id": row["id"],
            "seats": row["seats"],
            "available": row["availability"] == "AVAILABLE" and not row.get("activeAssignmentId"),
            "version": row["version"],
            "lat": 0,
            "lng": 0,
        }
        for row in snapshot["teams"]
    ]
    if any(row["id"].startswith(VIRTUAL_TEAM_PREFIX) for row in teams):
        raise ApiProblem(
            503, "INVALID_TEAM_STATE", "The workspace contains an invalid team identifier."
        )
    travel = [
        {
            "fromId": origin,
            "toId": destination,
            "minutes": path["minutes"],
            "reachable": True,
            "source": "distance_fallback"
            if path["source"] == "synthetic_fixture"
            else path["source"],
        }
        for (leg, origin, destination), path in edges.items()
        if leg != "TEAM_TO_REQUEST" or destination not in virtual
    ]
    if solver == "greedy":
        for row in requests:
            if row["id"] in virtual:
                team_id = virtual[row["id"]]
                # The legacy greedy solver needs a team for each request.
                # Strip this synthetic identifier before validating the proposal.
                teams.append(
                    {
                        "id": team_id,
                        "seats": row["groupSize"],
                        "available": True,
                        "version": 1,
                        "lat": 0,
                        "lng": 0,
                    }
                )
                travel.append(
                    {
                        "fromId": team_id,
                        "toId": row["id"],
                        "minutes": 0,
                        "reachable": True,
                        "source": "distance_fallback",
                    }
                )
    result: dict[str, Any] = json_numbers(
        {
            "snapshotVersion": snapshot["snapshotVersion"],
            "generatedAt": snapshot["generatedAt"],
            "requests": [
                {
                    key: row[key]
                    for key in (
                        "id",
                        "groupSize",
                        "requirements",
                        "urgency",
                        "createdAt",
                        "version",
                    )
                }
                | {"lat": 0, "lng": 0, "status": "requested"}
                for row in requests
            ],
            "shelters": [
                {
                    key: row[key]
                    for key in (
                        "id",
                        "name",
                        "capacity",
                        "occupied",
                        "reserved",
                        "suitability",
                        "version",
                    )
                }
                | {"lat": 0, "lng": 0, "status": row["status"].lower()}
                for row in snapshot["shelters"]
            ],
            "teams": teams,
            "committedAssignments": [],
            "travel": {"entries": travel},
        }
    )
    return result


def create_plan(event: dict[str, Any], actor: Actor, payload: CreatePlanInput) -> dict[str, Any]:
    actor.require_role("COORDINATOR")
    attempt = operation(event, actor, "POST /plans", payload.model_dump(mode="json"))
    store = MutationStore.from_environment()
    if (receipt := store.receipts.replay(attempt)) is not None:
        return receipt
    snapshot = read_snapshot(
        actor.workspace_id,
        store.revisions,
        {
            name: workspace_repository(table, actor.workspace_id)
            for name, table in (
                ("requests", "REQUESTS_TABLE"),
                ("shelters", "SHELTERS_TABLE"),
                ("teams", "TEAMS_TABLE"),
                ("assignments", "ASSIGNMENTS_TABLE"),
            )
        },
    )
    revision = snapshot["snapshotVersion"]
    if payload.expectedSnapshotVersion is not None and payload.expectedSnapshotVersion != revision:
        raise ApiProblem(409, "STALE_SNAPSHOT", "Refresh operational state before planning.")
    committed = {
        row["requestId"] for row in snapshot["assignments"] if row["status"] != "CANCELLED"
    }
    snapshot["requests"] = [
        row
        for row in snapshot["requests"]
        if row["status"] == "VERIFIED"
        and row["id"] not in committed
        and row.get("approvedMode") in {"ASSISTED", "SELF_TRAVEL"}
    ]
    solver = payload.solver
    fallback = solver == "cpsat" and any(
        row["approvedMode"] == "ASSISTED" for row in snapshot["requests"]
    )
    if fallback:
        solver = "greedy"
    now = datetime.now(UTC)
    edges = usable_edges(demo_matrix(actor.workspace_id, snapshot, now), now)
    raw = invoke_optimizer(solver_snapshot(snapshot, edges, solver), solver)
    for candidate in raw.get("assignments", []) if isinstance(raw.get("assignments"), list) else []:
        if isinstance(candidate, dict) and candidate.get("teamId") == VIRTUAL_TEAM_PREFIX + str(
            candidate.get("requestId")
        ):
            candidate["teamId"] = None
    proposal = {"id": str(uuid4()), **validate_result(snapshot, raw, edges)}
    if fallback:
        proposal["solverFallbackReason"] = "ASSISTED_TRANSPORT_REQUIRES_GREEDY"
    if len(json.dumps(proposal).encode()) > 200 * 1024:
        raise ApiProblem(503, "PLAN_SIZE_LIMIT", "The proposal exceeds the demo storage limit.")
    txn = Transaction()
    txn.create(
        setting("PLANS_TABLE"), {"workspaceId": actor.workspace_id, "id": proposal["id"]}, proposal
    )
    return store.commit(
        txn,
        attempt,
        revision,
        event_type="PLAN_PROPOSED",
        entity_id=proposal["id"],
        correlation_id=request_id(event),
        response=json_response(201, proposal),
        advance_revision=False,
    )
