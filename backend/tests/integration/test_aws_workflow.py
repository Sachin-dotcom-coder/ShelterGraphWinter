"""Opt-in assisted trip through a disposable HTTPS development stack."""

import json
import os
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import Request, build_opener
from uuid import uuid4

import pytest
from test_api_boundary import NoRedirects


def test_authenticated_assisted_trip():
    if os.getenv("WINTERLINK_INTEGRATION_ALLOW_WRITES") != "1":
        pytest.skip("The live workflow requires explicit writes to a disposable demo workspace.")
    base = os.environ["WINTERLINK_API_BASE_URL"].rstrip("/")
    endpoint = urlsplit(base)
    assert endpoint.scheme == "https" and endpoint.hostname
    assert endpoint.path in {"/dev", "/staging"}
    assert not (endpoint.username or endpoint.password or endpoint.query or endpoint.fragment)
    workspace = os.environ["WINTERLINK_INTEGRATION_WORKSPACE"]
    assert workspace.startswith("demo-")
    run = uuid4().hex
    opener = build_opener(NoRedirects())

    def call(method, path, expected, *, role=None, body=None, operation=None):
        headers = {"Accept": "application/json"}
        if role:
            headers["Authorization"] = (
                f"Bearer {os.environ[f'WINTERLINK_INTEGRATION_{role}_TOKEN']}"
            )
        if operation:
            headers["Idempotency-Key"] = f"{run}-{operation}"
        data = None
        if body is not None:
            headers["Content-Type"] = "application/json"
            data = json.dumps(body).encode()
        request = Request(base + path, data=data, headers=headers, method=method)
        try:
            with opener.open(request, timeout=35) as response:
                status, raw = response.status, response.read(1024 * 1024)
        except HTTPError as error:
            with error:
                status, raw = error.code, error.read(4096)
        assert status == expected, f"{method} {path} returned HTTP {status}, expected {expected}"
        return json.loads(raw) if 200 <= status < 300 else None

    call("GET", "/me", 401)
    for role in ("COMMUNITY", "COORDINATOR", "RESPONDER"):
        membership = call("GET", "/me", 200, role=role)
        assert membership["workspaceId"] == workspace and membership["role"] == role
    call("GET", "/state", 403, role="COMMUNITY")
    payload = {
        "source": "SELF",
        "groupSize": 1,
        "requirements": ["general"],
        "coarseCoordinates": {"lat": 28.6, "lng": 77.2},
        "transportPreference": "ASSISTED",
    }
    created = call("POST", "/requests", 201, role="COMMUNITY", body=payload, operation="create")
    assert created["status"] == "PENDING_VERIFICATION"
    assert (
        call("POST", "/requests", 201, role="COMMUNITY", body=payload, operation="create")
        == created
    )
    call(
        "POST",
        "/requests",
        409,
        role="COMMUNITY",
        body={**payload, "groupSize": 2},
        operation="create",
    )
    path = f"/requests/{created['id']}"
    assert call("GET", path, 200, role="COMMUNITY")["id"] == created["id"]
    verification = {"urgency": 5, "approvedMode": "ASSISTED", "expectedVersion": created["version"]}
    call("POST", path + "/verify", 403, role="RESPONDER", body=verification, operation="forbidden")
    verified = call(
        "POST",
        path + "/verify",
        200,
        role="COORDINATOR",
        body=verification,
        operation="verify",
    )
    assert verified["status"] == "VERIFIED"
    plan = call(
        "POST", "/plans", 201, role="COORDINATOR", body={"solver": "greedy"}, operation="plan"
    )
    candidate = next(
        (row for row in plan["assignments"] if row["requestId"] == created["id"]), None
    )
    assert candidate, "Seed a free eligible team and open general shelter before this test."
    approved = call(
        "POST",
        f"/plans/{plan['id']}/approve",
        200,
        role="COORDINATOR",
        operation="approve",
        body={
            "assignmentIds": [candidate["id"]],
            "expectedPlanVersion": plan["version"],
            "snapshotVersion": plan["snapshotVersion"],
        },
    )
    (assignment_id,) = approved["committedAssignmentIds"]
    assigned = call("GET", "/assignments/me", 200, role="RESPONDER")
    reservation = next((row for row in assigned if row["id"] == assignment_id), None)
    assert reservation and reservation["status"] == "RESERVED"
    assert "pickup" not in reservation and "exactCoordinates" not in reservation
    assignment_path = f"/assignments/{assignment_id}"
    picked_up = call(
        "PATCH",
        assignment_path,
        200,
        role="RESPONDER",
        operation="pickup",
        body={"status": "PICKED_UP", "expectedVersion": reservation["version"]},
    )
    assert picked_up["status"] == "PICKED_UP"
    admitted = call(
        "PATCH",
        assignment_path,
        200,
        role="RESPONDER",
        operation="admit",
        body={"status": "ADMITTED", "expectedVersion": picked_up["version"]},
    )
    assert admitted["status"] == "ADMITTED"
    assert call("GET", path, 200, role="COMMUNITY")["status"] == "ADMITTED"
