"""Checks for the DynamoDB access patterns declared in AWS SAM."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import pytest
import yaml

OPERATIONAL_TABLES = (
    "SheltersTable",
    "RequestsTable",
    "TeamsTable",
    "PlansTable",
    "AssignmentsTable",
)
AUXILIARY_TABLES = (
    ("UsersTable", "id", None, False),
    ("PrivatePickupTable", "workspaceId", "requestId", True),
    ("WorkspaceStateTable", "workspaceId", None, False),
    ("ReceiptsTable", "workspaceId", "actorKey", True),
    ("RequestLimitsTable", "actorWindow", None, True),
    ("EventsTable", "workspaceId", "eventKey", False),
)


@pytest.fixture(scope="module")
def template() -> dict[str, Any]:
    path = Path(__file__).resolve().parents[2] / "infra" / "template.yaml"
    # BaseLoader reads CloudFormation short tags as scalar or sequence values.
    document: dict[str, Any] = yaml.load(path.read_text(encoding="utf-8"), Loader=yaml.BaseLoader)
    return document


@pytest.mark.parametrize("table_name", OPERATIONAL_TABLES)
def test_operational_table_supports_workspace_query(
    template: dict[str, Any], table_name: str
) -> None:
    resource = template["Resources"][table_name]
    props = resource["Properties"]
    assert resource["Type"] == "AWS::DynamoDB::Table"
    assert resource["UpdateReplacePolicy"] == "Retain"
    assert props["TableName"].endswith("-v2")
    assert props["BillingMode"] == "PAY_PER_REQUEST"
    assert props["KeySchema"] == [
        {"AttributeName": "workspaceId", "KeyType": "HASH"},
        {"AttributeName": "id", "KeyType": "RANGE"},
    ]
    assert {
        attr["AttributeName"]: attr["AttributeType"] for attr in props["AttributeDefinitions"]
    } == {
        "workspaceId": "S",
        "id": "S",
    }


@pytest.mark.parametrize(("table_name", "partition", "sort", "ttl"), AUXILIARY_TABLES)
def test_auxiliary_table_keys_and_expiry(
    template: dict[str, Any], table_name: str, partition: str, sort: str | None, ttl: bool
) -> None:
    resource = template["Resources"][table_name]
    props = resource["Properties"]
    expected_keys = [{"AttributeName": partition, "KeyType": "HASH"}]
    if sort is not None:
        expected_keys.append({"AttributeName": sort, "KeyType": "RANGE"})

    assert resource["Type"] == "AWS::DynamoDB::Table"
    assert props["BillingMode"] == "PAY_PER_REQUEST"
    assert props["KeySchema"] == expected_keys
    assert props["AttributeDefinitions"] == [
        {"AttributeName": key["AttributeName"], "AttributeType": "S"} for key in expected_keys
    ]
    assert props.get("TimeToLiveSpecification") == (
        {"AttributeName": "expiresAt", "Enabled": "true"} if ttl else None
    )


def test_identity_and_revision_reads_have_scoped_permissions(template: dict[str, Any]) -> None:
    resources = template["Resources"]
    health = resources["HealthFunction"]["Properties"]
    assert "Policies" not in health and "Role" not in health

    for function, variable, table in (
        ("GetMembershipFunction", "USERS_TABLE", "UsersTable"),
        ("GetStateFunction", "WORKSPACE_STATE_TABLE", "WorkspaceStateTable"),
    ):
        props = resources[function]["Properties"]
        assert props["Environment"]["Variables"][variable] == table
        assert {"Effect": "Allow", "Action": "dynamodb:GetItem", "Resource": f"{table}.Arn"} in (
            props["Policies"][0]["Statement"]
        )
        assert "PrivatePickupTable" not in str(props["Policies"])


def test_public_routes_and_private_data_permissions(template: dict[str, Any]) -> None:
    resources = template["Resources"]
    auth = resources["ShelterGraphHttpApi"]["Properties"]["Auth"]
    assert auth["DefaultAuthorizer"] == "CognitoAccessToken"
    assert auth["Authorizers"]["CognitoAccessToken"]["AuthorizationScopes"] == ["winterlink/api"]
    public = set()
    private = set()
    for name, resource in resources.items():
        if resource["Type"] != "AWS::Serverless::Function":
            continue
        props = resource["Properties"]
        if "PrivatePickupTable" in str(props.get("Policies", [])):
            private.add(name)
        for event in props.get("Events", {}).values():
            if event["Type"] == "HttpApi":
                route = event["Properties"]
                if route.get("Auth", {}).get("Authorizer") == "NONE":
                    public.add((route["Method"], route["Path"]))
    assert public == {("GET", "/health"), ("GET", "/shelters")}
    assert private == {"CreateRequestFunction", "GetPickupFunction"}
    assert resources["MobileUserPoolClient"]["Properties"]["GenerateSecret"] == "false"
    statements = resources["RunSimulationFunction"]["Properties"]["Policies"][0]["Statement"]
    assert statements == [
        {"Effect": "Allow", "Action": "dynamodb:GetItem", "Resource": "UsersTable.Arn"},
        {"Effect": "Allow", "Action": "lambda:InvokeFunction", "Resource": "OptimizerFunction.Arn"},
    ]
    bucket = resources["ArtifactsBucket"]["Properties"]["PublicAccessBlockConfiguration"]
    assert len(bucket) == 4 and set(bucket.values()) == {"true"}


def test_synchronous_solver_timeouts_fit_inside_the_http_budget(template: dict[str, Any]) -> None:
    resources = template["Resources"]
    optimizer = resources["OptimizerFunction"]["Properties"]
    plan = resources["CreatePlanFunction"]["Properties"]
    simulation = resources["RunSimulationFunction"]["Properties"]
    assert int(optimizer["Timeout"]) < 24 < int(plan["Timeout"]) < 30
    assert int(simulation["Timeout"]) == int(plan["Timeout"])
    assert optimizer["Environment"]["Variables"]["OPENBLAS_NUM_THREADS"] == "1"
    assert int(optimizer["MemorySize"]) >= 1769
