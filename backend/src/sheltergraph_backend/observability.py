"""Emit sanitized, low-cardinality CloudWatch embedded metrics."""

from __future__ import annotations

import json
import re
from time import time
from typing import Any

_ROUTES = {
    "GET /health",
    "GET /shelters",
    "GET /me",
    "GET /state",
    "POST /requests",
    "GET /requests/{id}",
    "GET /requests/{id}/pickup",
    "POST /requests/{id}/verify",
    "POST /plans",
    "GET /jobs/{id}",
    "POST /plans/{id}/approve",
    "GET /assignments/me",
    "PATCH /assignments/{id}",
    "POST /shelters/{id}/closure",
    "POST /simulation/runs",
}
_CORRELATION = re.compile(r"[A-Za-z0-9=_-]{1,128}")
_CODE = re.compile(r"[A-Z0-9_]{1,56}")


def _emit(dimension: str, label: str, metrics: dict[str, tuple[float, str]], **fields: Any) -> None:
    print(
        json.dumps(
            {
                "_aws": {
                    "Timestamp": int(time() * 1000),
                    "CloudWatchMetrics": [
                        {
                            "Namespace": "WinterLink/Operations",
                            "Dimensions": [[dimension]],
                            "Metrics": [
                                {"Name": key, "Unit": unit} for key, (_, unit) in metrics.items()
                            ],
                        }
                    ],
                },
                dimension: label,
                **{key: value for key, (value, _) in metrics.items()},
                **fields,
            },
            separators=(",", ":"),
        )
    )


def http_metrics(event: dict[str, Any], response: dict[str, Any], duration_ms: float) -> None:
    route = event.get("routeKey")
    status = int(response["statusCode"])
    context = event.get("requestContext") or {}
    correlation = context.get("requestId")
    fields: dict[str, Any] = {"status": status, "event": "api_request"}
    if isinstance(correlation, str) and _CORRELATION.fullmatch(correlation):
        fields["requestId"] = correlation
    if status >= 400:
        try:
            code = json.loads(response["body"]).get("code")
            if isinstance(code, str) and _CODE.fullmatch(code):
                fields["code"] = code
        except (TypeError, ValueError, AttributeError):
            pass
    _emit(
        "Route",
        route if isinstance(route, str) and route in _ROUTES else "unknown",
        {
            "Requests": (1, "Count"),
            "Duration": (round(duration_ms, 2), "Milliseconds"),
            "Conflicts": (int(status == 409), "Count"),
            "ServerErrors": (int(status >= 500), "Count"),
        },
        **fields,
    )


def solver_metrics(solver: str, duration_ms: float, succeeded: bool) -> None:
    _emit(
        "Solver",
        solver if solver in {"cpsat", "cpsat_joint", "greedy"} else "unknown",
        {
            "SolverDuration": (round(duration_ms, 2), "Milliseconds"),
            "SolverErrors": (int(not succeeded), "Count"),
        },
        event="optimizer_invocation",
    )
