"""Run both solvers against one isolated synthetic workspace snapshot."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from random import Random
from typing import Any, Literal

from pydantic import Field

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.models.requests import StrictInput
from sheltergraph_backend.services.optimizer_client import invoke_optimizer
from sheltergraph_backend.services.plan_validation import validate_result
from sheltergraph_backend.services.planning import VIRTUAL_TEAM_PREFIX, solver_snapshot
from sheltergraph_backend.services.routing_gateway import demo_matrix, usable_edges


class SimulationInput(StrictInput):
    scenario: Literal["scarce_capacity", "shelter_closure"]
    seed: int = Field(strict=True, ge=0, le=1_000_000)


def synthetic_snapshot(payload: SimulationInput) -> dict[str, Any]:
    random = Random(payload.seed)
    group = random.randint(2, 5)
    lat, lng = round(random.uniform(28, 29), 3), round(random.uniform(77, 78), 3)
    stamp = "2026-12-17T00:00:00Z"
    coordinates = {"lat": lat, "lng": lng}
    base = {
        "status": "OPEN",
        "capacity": group,
        "occupied": 0,
        "reserved": 0,
        "available": group,
        "coordinates": coordinates,
        "version": 1,
    }
    return {
        "snapshotVersion": 0,
        "generatedAt": stamp,
        "assignments": [],
        "teams": [],
        "shelters": [
            {
                **base,
                "id": "s-family",
                "name": "Synthetic family shelter",
                "suitability": ["general", "family"],
            },
            {
                **base,
                "id": "s-general",
                "name": "Synthetic general shelter",
                "suitability": ["general"],
                "coordinates": {"lat": lat + 0.01, "lng": lng},
                "status": "CLOSED" if payload.scenario == "shelter_closure" else "OPEN",
            },
        ],
        "requests": [
            {
                "id": f"r-{index}",
                "status": "VERIFIED",
                "approvedMode": "SELF_TRAVEL",
                "urgency": 4,
                "groupSize": group,
                "requirements": requirements,
                "coarseCoordinates": coordinates,
                "createdAt": stamp,
                "version": 1,
            }
            for index, requirements in enumerate((["general"], ["family"]), 1)
        ],
    }


def run_simulation(actor: Actor, payload: SimulationInput) -> dict[str, Any]:
    actor.require_role("COORDINATOR")
    snapshot = synthetic_snapshot(payload)
    now = datetime.now(UTC)
    routes = usable_edges(demo_matrix("demo-simulation", snapshot, now), now)

    def solve(solver: str) -> dict[str, Any]:
        raw = invoke_optimizer(solver_snapshot(snapshot, routes, solver), solver)
        for assignment in (
            raw.get("assignments", []) if isinstance(raw.get("assignments"), list) else []
        ):
            if isinstance(assignment, dict) and assignment.get(
                "teamId"
            ) == VIRTUAL_TEAM_PREFIX + str(assignment.get("requestId")):
                assignment["teamId"] = None
        proposal = validate_result(snapshot, raw, routes)
        return {"id": f"simulation-{payload.scenario}-{payload.seed}-{solver}", **proposal}

    with ThreadPoolExecutor(max_workers=2) as executor:
        greedy, optimized = executor.map(solve, ("greedy", "cpsat"))
    return {
        "scenario": payload.scenario,
        "seed": payload.seed,
        "isolated": True,
        "greedy": greedy,
        "optimized": optimized,
    }
