"""Use real Cognito PKCE sessions to run the development acceptance suite."""

from __future__ import annotations

import argparse
import base64
import hashlib
import http.cookiejar
import json
import os
import secrets
import subprocess
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import parse_qs, urlencode, urljoin, urlsplit
from urllib.request import HTTPCookieProcessor, HTTPRedirectHandler, Request, build_opener

import pytest
from demo_support import credentials, deployment


class NoRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class LoginForm(HTMLParser):
    def __init__(self):
        super().__init__()
        self.action = None
        self.fields = {}

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if tag == "form" and attributes.get("method", "").lower() == "post":
            self.action = attributes.get("action")
        if tag == "input" and attributes.get("name"):
            self.fields[attributes["name"]] = attributes.get("value", "")


def authenticate(auth_url, client_id, email, password):
    verifier = secrets.token_urlsafe(48)
    challenge = (
        base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
    )
    state = secrets.token_urlsafe(32)
    callback = "sheltergraph://auth/callback"
    query = urlencode(
        {
            "client_id": client_id,
            "response_type": "code",
            "redirect_uri": callback,
            "scope": "openid winterlink/api",
            "state": state,
            "code_challenge": challenge,
            "code_challenge_method": "S256",
        }
    )
    cookies = http.cookiejar.CookieJar()
    opener = build_opener(HTTPCookieProcessor(cookies))
    with opener.open(auth_url + "/oauth2/authorize?" + query, timeout=20) as response:
        if urlsplit(response.url).netloc != urlsplit(auth_url).netloc:
            raise RuntimeError("Unexpected login origin.")
        form = LoginForm()
        form.feed(response.read(1024 * 1024).decode())
        action = urljoin(response.url, form.action or "")
    if urlsplit(action).netloc != urlsplit(auth_url).netloc or "_csrf" not in form.fields:
        raise RuntimeError("The expected Cognito login form was unavailable.")
    form.fields.update(username=email, password=password, signInSubmitButton="Sign in")
    opener = build_opener(HTTPCookieProcessor(cookies), NoRedirects())
    try:
        with opener.open(
            Request(
                action,
                data=urlencode(form.fields).encode(),
                headers={"Content-Type": "application/x-www-form-urlencoded"},
            ),
            timeout=20,
        ):
            raise RuntimeError("Cognito did not complete sign-in.")
    except HTTPError as response:
        with response:
            if response.code not in {302, 303}:
                raise RuntimeError(f"Cognito sign-in returned HTTP {response.code}.") from None
            location = response.headers.get("Location", "")
    redirect = urlsplit(location)
    expected = urlsplit(callback)
    parameters = parse_qs(redirect.query)
    if (
        (redirect.scheme, redirect.netloc, redirect.path)
        != (expected.scheme, expected.netloc, expected.path)
        or parameters.get("state") != [state]
        or len(parameters.get("code", [])) != 1
    ):
        raise RuntimeError("The Cognito callback failed state or URI validation.")
    with opener.open(
        Request(
            auth_url + "/oauth2/token",
            data=urlencode(
                {
                    "grant_type": "authorization_code",
                    "client_id": client_id,
                    "code": parameters["code"][0],
                    "redirect_uri": callback,
                    "code_verifier": verifier,
                }
            ).encode(),
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        ),
        timeout=20,
    ) as response:
        tokens = json.loads(response.read(64 * 1024))
    if "access_token" not in tokens:
        raise RuntimeError("Cognito returned no access token.")
    return tokens


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--profile", default="winterlink-dev")
    parser.add_argument("--region", default="ap-southeast-2")
    parser.add_argument("--stack", default="sheltergraph-dev")
    parser.add_argument("--allow-writes", action="store_true")
    parser.add_argument(
        "--resume-request", help="Resume a verified request owned by the acceptance account."
    )
    args = parser.parse_args()
    session, outputs, tables = deployment(args.profile, args.region, args.stack)
    stored = credentials()
    os.environ["WINTERLINK_API_BASE_URL"] = outputs["HttpApiUrl"]
    for role, email in (
        ("COMMUNITY", "acceptance-community@example.com"),
        ("COORDINATOR", "coordinator@example.com"),
        ("RESPONDER", "responder@example.com"),
        ("ISOLATION_COMMUNITY", "isolation-community@example.com"),
        ("ISOLATION_COORDINATOR", "isolation-coordinator@example.com"),
        ("OTHER_RESPONDER", "other-responder@example.com"),
    ):
        if email not in stored:
            raise RuntimeError("Provision the synthetic acceptance accounts first.")
        tokens = authenticate(
            outputs["CognitoAuthBaseUrl"],
            outputs["CognitoClientId"],
            email,
            stored[email],
        )
        os.environ[f"WINTERLINK_INTEGRATION_{role}_TOKEN"] = tokens["access_token"]
        if role == "COMMUNITY":
            os.environ["WINTERLINK_INTEGRATION_ID_TOKEN"] = tokens.get("id_token", "")
        with build_opener(NoRedirects()).open(
            Request(
                outputs["CognitoAuthBaseUrl"] + "/oauth2/token",
                data=urlencode(
                    {
                        "grant_type": "refresh_token",
                        "client_id": outputs["CognitoClientId"],
                        "refresh_token": tokens["refresh_token"],
                    }
                ).encode(),
                headers={"Content-Type": "application/x-www-form-urlencoded"},
            ),
            timeout=20,
        ) as response:
            refreshed = json.loads(response.read(64 * 1024))
        assert refreshed.get("access_token"), "Cognito refresh failed."
        os.environ[f"WINTERLINK_INTEGRATION_{role}_TOKEN"] = refreshed["access_token"]
        with build_opener(NoRedirects()).open(
            Request(
                outputs["HttpApiUrl"] + "/me",
                headers={"Authorization": "Bearer " + refreshed["access_token"]},
            ),
            timeout=20,
        ) as response:
            membership = json.loads(response.read(4096))
        assert membership["role"] == role.split("_")[-1]
        assert membership["workspaceId"] == (
            "demo-isolation" if role.startswith("ISOLATION_") else "demo-public"
        )
        print(f"PASS {role}: PKCE, refresh and authenticated membership.")
    os.environ["WINTERLINK_INTEGRATION_WORKSPACE"] = "demo-public"
    if args.allow_writes:
        os.environ["WINTERLINK_INTEGRATION_ALLOW_WRITES"] = "1"
    if args.resume_request:
        os.environ["WINTERLINK_ACCEPTANCE_RESUME_REQUEST"] = args.resume_request
    database = session.client("dynamodb")

    def counters():
        response = database.get_item(
            TableName=tables["SheltersTable"],
            Key={"workspaceId": {"S": "demo-public"}, "id": {"S": "demo-shelter-a"}},
            ConsistentRead=True,
        )["Item"]
        return {
            key: int(response[key]["N"])
            for key in ("capacity", "occupied", "reserved", "available")
        }

    before = counters()
    print("Shelter counters before:", json.dumps(before))
    probe = subprocess.run(
        [
            "node",
            "--experimental-strip-types",
            str(Path(__file__).resolve().parent / "probe-mobile-client.mjs"),
        ],
        input=json.dumps(
            {
                "baseUrl": outputs["HttpApiUrl"],
                "allowWrites": args.allow_writes,
                "tokens": {
                    role: os.environ[f"WINTERLINK_INTEGRATION_{role}_TOKEN"]
                    for role in ("COMMUNITY", "COORDINATOR", "RESPONDER")
                },
            }
        ),
        capture_output=True,
        text=True,
        check=False,
    )
    if probe.returncode:
        raise RuntimeError("The actual mobile TypeScript client probe failed.")
    print(probe.stdout.strip())
    try:
        result = pytest.main(
            [
                "backend/tests/integration/test_api_boundary.py",
                "backend/tests/integration/test_aws_workflow.py",
                "-q",
                "-s",
                "-p",
                "no:cacheprovider",
                "--tb=short",
            ]
        )
        after = counters()
        evidence_name = (
            "last-acceptance.json" if args.allow_writes else "last-acceptance-smoke.json"
        )
        Path(".aws-sam", evidence_name).write_text(
            json.dumps(
                {
                    "exitCode": result,
                    "mutatingWorkflow": args.allow_writes,
                    "requestId": os.environ.get("WINTERLINK_ACCEPTANCE_CREATED_REQUEST"),
                    "planId": os.environ.get("WINTERLINK_ACCEPTANCE_PLAN_ID"),
                    "assignmentId": os.environ.get("WINTERLINK_ACCEPTANCE_ASSIGNMENT_ID"),
                    "before": before,
                    "after": after,
                },
                indent=2,
            )
        )
        print("Shelter counters after:", json.dumps(after))
        assert after["occupied"] + after["reserved"] + after["available"] == after["capacity"]
        if args.allow_writes and result == 0:
            assert after["occupied"] == before["occupied"] + 1
            assert after["reserved"] == before["reserved"]
            assert after["available"] == before["available"] - 1
        if result == 0:
            for scenario in ("scarce_capacity", "shelter_closure"):
                with build_opener(NoRedirects()).open(
                    Request(
                        outputs["HttpApiUrl"] + "/simulation/runs",
                        data=json.dumps({"scenario": scenario, "seed": 9}).encode(),
                        headers={
                            "Content-Type": "application/json",
                            "Authorization": "Bearer "
                            + os.environ["WINTERLINK_INTEGRATION_COORDINATOR_TOKEN"],
                        },
                    ),
                    timeout=35,
                ) as response:
                    comparison = json.loads(response.read(1024 * 1024))
                assert comparison["isolated"] is True
                print(
                    "PASS AWS simulation:",
                    json.dumps(
                        {
                            "scenario": scenario,
                            "greedyAssignedGroups": len(comparison["greedy"]["assignments"]),
                            "optimizedAssignedGroups": len(comparison["optimized"]["assignments"]),
                            "optimizedStatus": comparison["optimized"]["solverStatus"],
                        }
                    ),
                )
            assert counters() == after, "Simulation changed operational counters."
        return result
    finally:
        for name in list(os.environ):
            if name.startswith("WINTERLINK_INTEGRATION_") and name.endswith("TOKEN"):
                os.environ.pop(name, None)


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        # Avoid exposing OAuth response bodies, redirects or credentials in tracebacks.
        print(f"Acceptance stopped ({type(error).__name__}). Inspect redacted diagnostics locally.")
        raise SystemExit(1) from None
