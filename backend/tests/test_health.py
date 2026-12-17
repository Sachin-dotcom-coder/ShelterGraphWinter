"""Tests for the health Lambda response and dependency isolation."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from sheltergraph_backend.handlers.health import handler as health_handler


def test_health_returns_minimal_http_api_response() -> None:
    event = {
        "version": "2.0",
        "routeKey": "GET /health",
        "rawPath": "/health",
        "headers": {"authorization": "Bearer synthetic-test-token"},
        "requestContext": {"http": {"method": "GET", "path": "/health"}},
    }

    response = health_handler(event, None)

    assert response["statusCode"] == 200
    assert response["headers"] == {"Content-Type": "application/json"}
    assert json.loads(response["body"]) == {"status": "ok"}


def test_health_imports_with_only_backend_source() -> None:
    backend_source = Path(__file__).resolve().parents[1] / "src"
    command = (
        "import importlib, sys; "
        "sys.path.insert(0, sys.argv[1]); "
        "health = importlib.import_module('sheltergraph_backend.handlers.health'); "
        "assert health.handler({}, None)['statusCode'] == 200"
    )
    result = subprocess.run(
        [sys.executable, "-I", "-S", "-c", command, str(backend_source)],
        capture_output=True,
        text=True,
        timeout=10,
        check=False,
    )
    assert result.returncode == 0, result.stderr
