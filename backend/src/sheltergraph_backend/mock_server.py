"""Tiny local mock API server serving contracts/fixtures so app works without AWS."""

from __future__ import annotations

import argparse
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

from sheltergraph_optimizer.models import ApiError, Snapshot


def find_fixtures_dir() -> Path:
    """Locate contracts/fixtures relative to the package or current working directory."""
    for parent in Path(__file__).resolve().parents:
        candidate = parent / "contracts" / "fixtures"
        if candidate.is_dir():
            return candidate
    cwd_candidate = Path.cwd() / "contracts" / "fixtures"
    if cwd_candidate.is_dir():
        return cwd_candidate
    raise FileNotFoundError("Could not locate contracts/fixtures directory")


def load_fixture_json(filename: str) -> dict[str, Any]:
    """Load and return a JSON fixture dictionary by filename."""
    path = find_fixtures_dir() / filename
    data: dict[str, Any] = json.loads(path.read_text(encoding="utf-8"))
    return data


def load_planning_proposal() -> dict[str, Any]:
    """Load the synthetic public proposal without running the optimizer."""
    path = find_fixtures_dir().parent / "examples" / "planning-proposal.json"
    proposal: dict[str, Any] = json.loads(path.read_text(encoding="utf-8"))
    return proposal


class MockApiHandler(BaseHTTPRequestHandler):
    """HTTP handler serving ShelterGraph contract fixtures and 501 stubs."""

    server_version = "ShelterGraphMock/0.1"

    def _send_cors_headers(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS")
        self.send_header(
            "Access-Control-Allow-Headers", "Content-Type, Authorization, Idempotency-Key"
        )

    def _send_json(self, status_code: int, payload: dict[str, Any] | str) -> None:
        body_bytes = (
            payload.encode("utf-8")
            if isinstance(payload, str)
            else json.dumps(payload).encode("utf-8")
        )
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body_bytes)))
        self._send_cors_headers()
        self.end_headers()
        self.wfile.write(body_bytes)

    def do_OPTIONS(self) -> None:  # noqa: N802
        self.send_response(204)
        self._send_cors_headers()
        self.end_headers()

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        if parsed.path == "/health":
            self._send_json(200, {"status": "ok"})
            return
        if parsed.path == "/state":
            query = parse_qs(parsed.query)
            scenario = query.get("scenario", ["sample"])[0]
            filename = (
                "snapshot_greedy_loses.json"
                if scenario == "greedy_loses"
                else "snapshot_sample.json"
            )
            snapshot = Snapshot.model_validate(load_fixture_json(filename))
            self._send_json(200, snapshot.model_dump_json())
            return
        err = ApiError(code="NOT_FOUND", message=f"Unknown GET route: {parsed.path}")
        self._send_json(404, err.model_dump_json())

    def do_POST(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        if parsed.path == "/plans":
            self._send_json(201, load_planning_proposal())
            return
        err = ApiError(
            code="NOT_IMPLEMENTED",
            message=f"Mock stub for POST {parsed.path} — implement real handler in backend/",
            details={"path": parsed.path},
        )
        self._send_json(501, err.model_dump_json())

    def do_PATCH(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        err = ApiError(
            code="NOT_IMPLEMENTED",
            message=f"Mock stub for PATCH {parsed.path} — implement real handler in backend/",
            details={"path": parsed.path},
        )
        self._send_json(501, err.model_dump_json())

    def log_message(self, format: str, *args: Any) -> None:
        print(f"[mock-api] {self.address_string()} - {format % args}")


def run_server(host: str = "127.0.0.1", port: int = 8000) -> None:
    """Start the local mock HTTP server until interrupted."""
    server = ThreadingHTTPServer((host, port), MockApiHandler)
    print(f"ShelterGraph mock API listening on http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down mock API server.")
    finally:
        server.server_close()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run local ShelterGraph mock API server.")
    parser.add_argument("--host", default="127.0.0.1", help="Bind host (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8000, help="Bind port (default: 8000)")
    args = parser.parse_args(argv)
    run_server(host=args.host, port=args.port)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
