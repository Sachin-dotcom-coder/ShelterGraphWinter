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
