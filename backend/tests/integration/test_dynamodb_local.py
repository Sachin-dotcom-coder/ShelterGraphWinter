"""Exercise reservation and receipt conditions using a disposable loopback database."""

import json
import os
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier, local
from urllib.parse import urlsplit
from uuid import uuid4

import boto3
import pytest

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.models.operations import ApprovePlanInput
from sheltergraph_backend.repositories.serialization import deserialize_item, serialize_item
from sheltergraph_backend.services.approval import approve_plan

KEYS = {
    "PLANS": "id",
    "REQUESTS": "id",
    "SHELTERS": "id",
    "TEAMS": "id",
    "ASSIGNMENTS": "id",
    "WORKSPACE_STATE": None,
    "RECEIPTS": "actorKey",
    "EVENTS": "eventKey",
}


@pytest.fixture
def database(monkeypatch):
    url = os.environ.get("WINTERLINK_DYNAMODB_LOCAL_URL")
    if not url:
        pytest.skip("Set WINTERLINK_DYNAMODB_LOCAL_URL to a disposable loopback instance.")
    parts = urlsplit(url)
    assert parts.scheme == "http" and parts.hostname == "127.0.0.1" and parts.port
    assert not (parts.username or parts.password or parts.query or parts.fragment or parts.path)
    client = boto3.client(
        "dynamodb",
        endpoint_url=url,
        region_name="ap-south-1",
        aws_access_key_id="local",
        aws_secret_access_key="local",
    )
    run = uuid4().hex
    tables = {}
    try:
        for role, sort in KEYS.items():
            name = f"race-{run}-{role}"
            keys = [{"AttributeName": "workspaceId", "KeyType": "HASH"}]
            if sort:
                keys.append({"AttributeName": sort, "KeyType": "RANGE"})
            client.create_table(
                TableName=name,
                BillingMode="PAY_PER_REQUEST",
                KeySchema=keys,
                AttributeDefinitions=[
                    {"AttributeName": key["AttributeName"], "AttributeType": "S"} for key in keys
                ],
            )
            tables[role] = name
            monkeypatch.setenv(f"{role}_TABLE", name)
        yield client, tables
    finally:
        for name in tables.values():
            client.delete_table(TableName=name)
        client.close()


def test_two_approvals_contend_for_the_last_beds_and_team(database, monkeypatch):
    client, tables = database
    workspace = "demo-race"

    def put(table, **fields):
        client.put_item(
            TableName=tables[table], Item=serialize_item({"workspaceId": workspace, **fields})
        )

    def rows(table):
        return [
            deserialize_item(row)
            for row in client.scan(TableName=tables[table], ConsistentRead=True)["Items"]
        ]

    put("WORKSPACE_STATE", revision=5)
    put(
        "SHELTERS",
        id="shelter",
        version=1,
        name="Synthetic",
        status="OPEN",
        coordinates={"lat": 1, "lng": 2},
        capacity=10,
        occupied=7,
        reserved=0,
        available=3,
        suitability=["family"],
        updatedAt="2026-12-17T00:00:00Z",
    )
    put("TEAMS", id="team", version=1, availability="AVAILABLE", seats=3)
    for index in (1, 2):
        put(
            "REQUESTS",
            id=f"request-{index}",
            version=1,
            status="VERIFIED",
            groupSize=3,
            approvedMode="ASSISTED",
            requirements=["family"],
        )
        put(
            "PLANS",
            id=f"plan-{index}",
            version=1,
            status="PROPOSED",
            snapshotVersion=5,
            assignments=[
                {
                    "id": "candidate",
                    "requestId": f"request-{index}",
                    "shelterId": "shelter",
                    "teamId": "team",
                    "mode": "ASSISTED",
                }
            ],
        )
    barrier = Barrier(2)
    real_transaction = client.transact_write_items

    # Synchronize at the database write, after both workers completed their preflight.
    thread = local()

    def first_transaction(**kwargs):
        if not getattr(thread, "entered", False):
            thread.entered = True
            barrier.wait(timeout=10)
        return real_transaction(**kwargs)

    monkeypatch.setattr(client, "transact_write_items", first_transaction)
    monkeypatch.setattr("sheltergraph_backend.runtime.dynamodb", lambda: client)
    monkeypatch.setattr("sheltergraph_backend.services.mutations.dynamodb", lambda: client)

    def attempt(index, revision=5):
        return approve_plan(
            {"headers": {"Idempotency-Key": f"race-{index}"}},
            Actor(f"staff-{index}", workspace, "COORDINATOR"),
            f"plan-{index}",
            ApprovePlanInput(
                assignmentIds=["candidate"],
                expectedPlanVersion=1,
                snapshotVersion=revision,
            ),
        )

    def run(index):
        try:
            return index, attempt(index)
        except ApiProblem as exc:
            return index, {"statusCode": exc.status}

    with ThreadPoolExecutor(max_workers=2) as executor:
        results = list(executor.map(run, (1, 2)))
    assert sorted(result["statusCode"] for _, result in results) == [200, 409]
    index, winner = next((i, result) for i, result in results if result["statusCode"] == 200)
    assignment_id = json.loads(winner["body"])["committedAssignmentIds"][0]
    (shelter,) = rows("SHELTERS")
    assert (shelter["occupied"], shelter["reserved"], shelter["available"]) == (7, 3, 0)
    assert [row["id"] for row in rows("ASSIGNMENTS")] == [assignment_id]
    assert rows("TEAMS")[0]["activeAssignmentId"] == assignment_id
    assert rows("WORKSPACE_STATE")[0]["revision"] == 6
    assert attempt(index) == winner
    with pytest.raises(ApiProblem) as error:
        attempt(index, revision=6)
    assert error.value.status == 409
    assert len(rows("RECEIPTS")) == len(rows("EVENTS")) == 1
