"""Opt-in HTTPS smoke tests for a deployed WinterLink development stack."""

from __future__ import annotations

import json
import os
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

import pytest


class NoRedirects(HTTPRedirectHandler):
    """Validate the configured endpoint without following redirects."""

    def redirect_request(
        self,
        req: Request,
        fp: object,
        code: int,
        msg: str,
        headers: object,
        newurl: str,
    ) -> None:
        return None


@pytest.fixture(scope="module")
def api_url() -> str:
    value = os.environ.get("WINTERLINK_API_BASE_URL")
    if not value:
        pytest.skip("WINTERLINK_API_BASE_URL is unset. Live smoke checks are opt-in.")
    parts = urlsplit(value)
    assert parts.scheme == "https" and parts.hostname, "Use the HTTPS stack output."
    assert not (parts.username or parts.password or parts.query or parts.fragment), (
        "The API base URL must omit credentials, query parameters, and fragments."
    )
    return value.rstrip("/")


def get(api_url: str, path: str, *, token: str | None = None) -> tuple[int, bytes]:
    headers = {"Accept": "application/json"}
    if token is not None:
        headers["Authorization"] = f"Bearer {token}"
    opener = build_opener(NoRedirects())
    try:
        with opener.open(Request(f"{api_url}{path}", headers=headers), timeout=10) as response:
            return response.status, response.read(4096)
    except HTTPError as exc:
        with exc:
            return exc.code, exc.read(4096)


def test_public_health(api_url: str) -> None:
    status, payload = get(api_url, "/health")
    assert status == 200
    assert json.loads(payload) == {"status": "ok"}


@pytest.mark.parametrize("token", [None, "invalid-smoke-test-token"])
def test_membership_rejects_unauthenticated_requests(api_url: str, token: str | None) -> None:
    status, _ = get(api_url, "/me", token=token)
    assert status == 401
