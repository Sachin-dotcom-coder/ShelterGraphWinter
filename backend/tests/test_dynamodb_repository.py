"""Verify the repository's actual SDK requests without using AWS credentials."""

from __future__ import annotations

from decimal import Decimal
from typing import Any

import boto3
import pytest
from botocore.exceptions import ClientError
from botocore.stub import Stubber

from sheltergraph_backend.repositories.dynamodb import (
    ItemAlreadyExistsError,
    WorkspaceRepository,
)
from sheltergraph_backend.repositories.serialization import deserialize_item, serialize_item

TABLE = "test-shelters"
WORKSPACE = "workspace-a"
ENTITY_ID = "shelter-1"
KEY = {"workspaceId": {"S": WORKSPACE}, "id": {"S": ENTITY_ID}}
ITEM = {**KEY, "capacity": {"N": "12"}}


@pytest.fixture
def client() -> Any:
    return boto3.client(
        "dynamodb",
        region_name="ap-south-1",
        aws_access_key_id="test",
        aws_secret_access_key="test",
    )


def test_reads_do_not_cross_workspace_keys(client: Any) -> None:
    with Stubber(client) as stub:
        stub.add_response(
            "get_item", {"Item": ITEM}, {"TableName": TABLE, "Key": KEY, "ConsistentRead": True}
        )
        stub.add_response(
            "get_item",
            {},
            {
                "TableName": TABLE,
                "Key": {**KEY, "workspaceId": {"S": "workspace-b"}},
                "ConsistentRead": False,
            },
        )

        assert WorkspaceRepository(client, TABLE, WORKSPACE).get(ENTITY_ID) == {
            "workspaceId": WORKSPACE,
            "id": ENTITY_ID,
            "capacity": Decimal("12"),
        }
        assert (
            WorkspaceRepository(client, TABLE, "workspace-b").get(ENTITY_ID, consistent_read=False)
            is None
        )
        stub.assert_no_pending_responses()


def test_pagination_rebuilds_the_key_inside_the_bound_workspace(client: Any) -> None:
    parameters = {
        "TableName": TABLE,
        "KeyConditionExpression": "#workspace = :workspace",
        "ExpressionAttributeNames": {"#workspace": "workspaceId"},
        "ExpressionAttributeValues": {":workspace": {"S": WORKSPACE}},
        "Limit": 1,
        "ConsistentRead": True,
    }
    with Stubber(client) as stub:
        stub.add_response("query", {"Items": [ITEM], "LastEvaluatedKey": KEY}, parameters)
        stub.add_response("query", {"Items": []}, {**parameters, "ExclusiveStartKey": KEY})

        repository = WorkspaceRepository(client, TABLE, WORKSPACE)
        page = repository.list_page(limit=1)
        assert len(page.items) == 1
        assert page.next_id == ENTITY_ID
        final_page = repository.list_page(limit=1, after_id=page.next_id)
        assert final_page.items == []
        assert final_page.next_id is None
        stub.assert_no_pending_responses()


def test_create_is_conditional_and_preserves_other_sdk_failures(client: Any) -> None:
    parameters = {
        "TableName": TABLE,
        "Item": ITEM,
        "ConditionExpression": "attribute_not_exists(#entityId)",
        "ExpressionAttributeNames": {"#entityId": "id"},
    }
    with Stubber(client) as stub:
        stub.add_response("put_item", {}, parameters)
        stub.add_client_error(
            "put_item",
            service_error_code="ConditionalCheckFailedException",
            expected_params=parameters,
        )
        stub.add_client_error(
            "put_item",
            service_error_code="ProvisionedThroughputExceededException",
            expected_params=parameters,
        )

        repository = WorkspaceRepository(client, TABLE, WORKSPACE)
        repository.create(ENTITY_ID, {"capacity": 12})
        with pytest.raises(ItemAlreadyExistsError):
            repository.create(ENTITY_ID, {"capacity": 12})
        with pytest.raises(ClientError) as error:
            repository.create(ENTITY_ID, {"capacity": 12})
        assert error.value.response["Error"]["Code"] == "ProvisionedThroughputExceededException"
        stub.assert_no_pending_responses()


def test_rejects_invalid_keys_and_workspace_overrides(client: Any) -> None:
    with Stubber(client):
        repository = WorkspaceRepository(client, TABLE, WORKSPACE)
        with pytest.raises(ValueError, match="workspace"):
            repository.create(ENTITY_ID, {"workspaceId": "workspace-b"})
        with pytest.raises(ValueError, match="Entity ID"):
            repository.get("")
        with pytest.raises(ValueError, match="Page limit"):
            repository.list_page(limit=0)


def test_serialization_preserves_decimal_coordinates_and_other_values() -> None:
    encoded = serialize_item(
        {
            "coordinates": {"lat": 28.6401, "lng": 77.2101},
            "values": [True, None, 2, Decimal("0.000000000000000001")],
        }
    )
    assert encoded["coordinates"]["M"]["lat"] == {"N": "28.6401"}
    assert deserialize_item(encoded) == {
        "coordinates": {"lat": Decimal("28.6401"), "lng": Decimal("77.2101")},
        "values": [True, None, Decimal(2), Decimal("0.000000000000000001")],
    }
    with pytest.raises(ValueError, match="finite"):
        serialize_item({"coordinates": {"lat": float("nan")}})
