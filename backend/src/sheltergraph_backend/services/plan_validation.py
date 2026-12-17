"""Independently validate the backend constraints before storing a proposal."""

from __future__ import annotations

from collections import Counter
from typing import Any

from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.services.routing_gateway import EdgeKey

UNASSIGNED = {
    "no_compatible_shelter",
    "insufficient_capacity",
    "no_route",
    "outcompeted",
    "no_team",
}


def validate_result(
    snapshot: dict[str, Any],
    raw: dict[str, Any],
    routes: dict[EdgeKey, dict[str, Any]],
) -> dict[str, Any]:
    def invalid() -> ApiProblem:
        return ApiProblem(
            503, "INVALID_SOLVER_RESULT", "The optimizer returned an invalid proposal."
        )

    try:
        return _validate(snapshot, raw, routes)
    except (KeyError, TypeError, ValueError, AttributeError) as exc:
        raise invalid() from exc


def _validate(
    snapshot: dict[str, Any],
    raw: dict[str, Any],
    routes: dict[EdgeKey, dict[str, Any]],
) -> dict[str, Any]:
    revision = snapshot["snapshotVersion"]
    score = raw["costBreakdown"]
    runtime = raw["runtimeMs"]
    status = raw["solverStatus"]
    solver = raw["solver"]
    if raw["snapshotVersion"] != revision or solver not in {"cpsat", "greedy"}:
        raise ValueError
    if status not in {"feasible", "optimal", "timeout_fallback"} or (
        solver == "greedy" and status == "optimal"
    ):
        raise ValueError
    if type(runtime) is not int or runtime < 0:
        raise ValueError
    if any(
        type(score[k]) is not int or score[k] < 0
        for k in ("churn", "weightedUnmatchedPeople", "travelMinutes")
    ):
        raise ValueError
    already = {
        row["requestId"]
        for row in snapshot.get("assignments", [])
        if row["status"] in {"RESERVED", "PICKED_UP", "NEEDS_REVIEW", "ADMITTED"}
    }
    requests = {
        row["id"]: row
        for row in snapshot["requests"]
        if row["status"] == "VERIFIED" and row["id"] not in already
    }
    shelters = {row["id"]: row for row in snapshot["shelters"]}
    teams = {row["id"]: row for row in snapshot["teams"]}
    consumed: Counter[str] = Counter()
    handled: set[str] = set()
    assigned_teams: set[str] = set()
    identities: set[str] = set()
    candidates = []
    sources: set[str] = set()
    travel = 0
    for assignment in raw["assignments"]:
        candidate, request_id, shelter_id = (
            assignment["id"],
            assignment["requestId"],
            assignment["shelterId"],
        )
        if (
            not isinstance(candidate, str)
            or not candidate
            or candidate in identities
            or request_id in handled
        ):
            raise ValueError
        if assignment["stage"] != "proposed":
            raise ValueError
        request, shelter = requests[request_id], shelters[shelter_id]
        count = int(request["groupSize"])
        consumed[shelter_id] += count
        if (
            count < 1
            or shelter["status"] != "OPEN"
            or shelter["available"]
            != shelter["capacity"] - shelter["occupied"] - shelter["reserved"]
            or consumed[shelter_id] > shelter["available"]
            or not set(request["requirements"]).issubset(shelter["suitability"])
        ):
            raise ValueError
        to_shelter = routes["REQUEST_TO_SHELTER", request_id, shelter_id]
        selected = [to_shelter]
        mode, team_id = request["approvedMode"], assignment["teamId"]
        if mode == "ASSISTED":
            team = teams[team_id]
            if (
                team_id in assigned_teams
                or team["seats"] < count
                or team.get("activeAssignmentId")
                or team["availability"] != "AVAILABLE"
            ):
                raise ValueError
            assigned_teams.add(team_id)
            selected.append(routes["TEAM_TO_REQUEST", team_id, request_id])
        elif mode != "SELF_TRAVEL" or team_id is not None:
            raise ValueError
        sources.update(edge["source"] for edge in selected)
        travel += sum(edge["minutes"] for edge in selected)
        candidates.append(
            {
                "id": candidate,
                "requestId": request_id,
                "shelterId": shelter_id,
                "mode": mode,
                "teamId": team_id,
            }
        )
        handled.add(request_id)
        identities.add(candidate)
    rejected = []
    weighted = 0
    for entry in raw["unassigned"]:
        reason, request_id = entry["reason"], entry["requestId"]
        if reason not in UNASSIGNED or request_id in handled:
            raise ValueError
        request = requests[request_id]
        handled.add(request_id)
        weighted += int(request["urgency"]) * int(request["groupSize"])
        rejected.append({"requestId": request_id, "reason": reason})
    if handled != set(requests):
        raise ValueError
    return {
        "snapshotVersion": revision,
        "status": "PROPOSED",
        "version": 1,
        "assignments": candidates,
        "unassigned": rejected,
        "routeSources": sorted(sources),
        "solver": solver,
        "solverStatus": status.upper(),
        "runtimeMs": runtime,
        "costBreakdown": {
            "weightedUnmatchedPeople": weighted,
            "travelMinutes": travel,
            "churn": score["churn"],
        },
    }
