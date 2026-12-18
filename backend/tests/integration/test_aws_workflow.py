"""Opt-in assisted trip through a disposable HTTPS development stack."""

import json
import os
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from time import sleep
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
                if path.endswith("/pickup"):
                    assert response.headers.get("Cache-Control") == "no-store"
        except HTTPError as error:
            with error:
                status, raw = error.code, error.read(4096)
        allowed = expected if isinstance(expected, set) else {expected}
        assert status in allowed, f"{method} {path} returned HTTP {status}, expected {expected}"
        print(f"PASS {method} {path.split('/')[1]} HTTP {status}")
        return json.loads(raw) if 200 <= status < 300 else {"_status": status}

    call("GET", "/me", 401)
    for role in ("COMMUNITY", "COORDINATOR", "RESPONDER"):
        membership = call("GET", "/me", 200, role=role)
        assert membership["workspaceId"] == workspace and membership["role"] == role
    call("GET", "/state", 403, role="COMMUNITY")
    call("GET", "/state", 403, role="RESPONDER")
    if os.getenv("WINTERLINK_INTEGRATION_ID_TOKEN"):
        call("GET", "/me", 403, role="ID")
    stamp = datetime.now(UTC).isoformat()
    payload = {
        "source": "SELF",
        "groupSize": 1,
        "requirements": ["general"],
        "coarseCoordinates": {"lat": 28.6, "lng": 77.2},
        "transportPreference": "ASSISTED",
        "pickup": {
            "preciseCoordinates": {"lat": 28.61234, "lng": 77.23456},
            "capturedAt": stamp,
            "consentAt": stamp,
        },
    }

    def create_same_intent(_):
        return call(
            "POST",
            "/requests",
            {201, 409},
            role="COMMUNITY",
            body=payload,
            operation="create",
        )

    resume = os.getenv("WINTERLINK_ACCEPTANCE_RESUME_REQUEST")
    if resume:
        created = call("GET", f"/requests/{resume}", 200, role="COMMUNITY")
        assert created["status"] == "VERIFIED", "Resume only a verified unassigned request."
        print("Resuming the existing verified synthetic request.")
    else:
        with ThreadPoolExecutor(max_workers=2) as executor:
            creations = list(executor.map(create_same_intent, (1, 2)))
        created = call("POST", "/requests", 201, role="COMMUNITY", body=payload, operation="create")
        assert all(row.get("id", created["id"]) == created["id"] for row in creations)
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
    os.environ["WINTERLINK_ACCEPTANCE_CREATED_REQUEST"] = created["id"]
    path = f"/requests/{created['id']}"
    assert call("GET", path, 200, role="COMMUNITY")["id"] == created["id"]
    call("GET", path + "/pickup", 401)
    call("GET", path + "/pickup", 200, role="COMMUNITY")
    if os.getenv("WINTERLINK_INTEGRATION_ISOLATION_COMMUNITY_TOKEN"):
        call("GET", path, 404, role="ISOLATION_COMMUNITY")
        call("GET", path + "/pickup", 404, role="ISOLATION_COMMUNITY")
        call("GET", path + "/pickup", 404, role="ISOLATION_COORDINATOR")
    verification = {"urgency": 5, "approvedMode": "ASSISTED", "expectedVersion": created["version"]}
    call("POST", path + "/verify", 403, role="RESPONDER", body=verification, operation="forbidden")
    verified = (
        created
        if resume
        else call(
            "POST",
            path + "/verify",
            200,
            role="COORDINATOR",
            body=verification,
            operation="verify",
        )
    )
    assert verified["status"] == "VERIFIED"
    plan = call(
        "POST", "/plans", 201, role="COORDINATOR", body={"solver": "cpsat"}, operation="plan"
    )
    os.environ["WINTERLINK_ACCEPTANCE_PLAN_ID"] = plan["id"]
    print(
        "PASS real optimizer proposal:",
        json.dumps(
            {key: plan[key] for key in ("solver", "solverStatus", "runtimeMs", "routeSources")}
        ),
    )
    candidate = next(
        (row for row in plan["assignments"] if row["requestId"] == created["id"]), None
    )
    assert candidate, "Seed a free eligible team and open general shelter before this test."
    approval_path = f"/plans/{plan['id']}/approve"
    approval_input = {
        "assignmentIds": [candidate["id"]],
        "expectedPlanVersion": plan["version"],
        "snapshotVersion": plan["snapshotVersion"],
    }
    call("POST", approval_path, 403, role="COMMUNITY", body=approval_input, operation="role-denied")
    call("POST", approval_path, 403, role="RESPONDER", body=approval_input, operation="team-denied")
    if os.getenv("WINTERLINK_INTEGRATION_ISOLATION_COORDINATOR_TOKEN"):
        call(
            "POST",
            approval_path,
            404,
            role="ISOLATION_COORDINATOR",
            body=approval_input,
            operation="tenant-denied",
        )
    before_approval = call("GET", "/state", 200, role="COORDINATOR")
    assert before_approval["snapshotVersion"] == plan["snapshotVersion"]

    def approve(index):
        return index, call(
            "POST",
            approval_path,
            {200, 409},
            role="COORDINATOR",
            operation=f"approve-{index}",
            body=approval_input,
        )

    with ThreadPoolExecutor(max_workers=2) as executor:
        attempts = list(executor.map(approve, (1, 2)))
    winners = [(index, result) for index, result in attempts if "committedAssignmentIds" in result]
    assert len(winners) == 1
    winner_index, approved = winners[0]
    assert (
        call(
            "POST",
            approval_path,
            200,
            role="COORDINATOR",
            operation=f"approve-{winner_index}",
            body=approval_input,
        )
        == approved
    )
    call("POST", approval_path, 409, role="COORDINATOR", operation="stale", body=approval_input)
    (assignment_id,) = approved["committedAssignmentIds"]
    os.environ["WINTERLINK_ACCEPTANCE_ASSIGNMENT_ID"] = assignment_id
    assigned = call("GET", "/assignments/me", 200, role="RESPONDER")
    reservation = next((row for row in assigned if row["id"] == assignment_id), None)
    assert reservation and reservation["status"] == "RESERVED"
    assert "pickup" not in reservation and "exactCoordinates" not in reservation
    pickup = call("GET", path + "/pickup", 200, role="RESPONDER")
    if pickup["preciseCoordinates"] != payload["pickup"]["preciseCoordinates"]:
        pytest.fail("Authorized pickup did not match the synthetic submitted location.")
    assert "expiresAt" in pickup
    if os.getenv("WINTERLINK_INTEGRATION_OTHER_RESPONDER_TOKEN"):
        call("GET", path + "/pickup", 404, role="OTHER_RESPONDER")
        call(
            "PATCH",
            f"/assignments/{assignment_id}",
            404,
            role="OTHER_RESPONDER",
            operation="wrong-team",
            body={"status": "PICKED_UP", "expectedVersion": 1},
        )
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
    call("GET", path + "/pickup", 404, role="RESPONDER")
    call("GET", path + "/pickup", 404, role="COMMUNITY")
    after = call("GET", "/state", 200, role="COORDINATOR")
    assert not any(
        row["id"] == assignment_id for row in call("GET", "/assignments/me", 200, role="RESPONDER")
    )
    assert after["snapshotVersion"] > before_approval["snapshotVersion"]

    # Expire a separate unverified synthetic request without consuming shelter capacity.
    short_consent = datetime.now(UTC) - timedelta(hours=24) + timedelta(seconds=8)
    expiry_payload = {
        **payload,
        "pickup": {
            **payload["pickup"],
            "capturedAt": short_consent.isoformat(),
            "consentAt": short_consent.isoformat(),
        },
    }
    expiring = call(
        "POST", "/requests", 201, role="COMMUNITY", body=expiry_payload, operation="expiring"
    )
    expiry_path = f"/requests/{expiring['id']}/pickup"
    view = call("GET", expiry_path, 200, role="COMMUNITY")
    remaining = view["expiresAt"] - datetime.now(UTC).timestamp()
    assert remaining <= 10
    sleep(max(0, remaining + 1))
    call("GET", expiry_path, 404, role="COMMUNITY")
    call("GET", expiry_path, 404, role="COORDINATOR")
