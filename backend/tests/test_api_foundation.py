"""Behavior checks for synthetic fixtures, revision reads and HTTP inputs."""

from __future__ import annotations

import base64
import json
from pathlib import Path
from unittest.mock import Mock

import pytest
from pydantic import ValidationError

from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.handlers.http import json_body, serve
from sheltergraph_backend.models.requests import request_input
from sheltergraph_backend.models.shelters import ShelterRecord
from sheltergraph_backend.repositories.dynamodb import WorkspacePage
from sheltergraph_backend.seed_workspace import seed_actions, write_seed
from sheltergraph_backend.services.snapshot import read_snapshot

ROOT = Path(__file__).resolve().parents[2]
REPORT = {
    "source": "COMMUNITY",
    "groupSize": 2,
    "requirements": ["family"],
    "coarseCoordinates": {"lat": 28.64, "lng": 77.21},
}


def test_seed_is_one_workspace_scoped_create_only_transaction() -> None:
    fixture = json.loads((ROOT / "contracts/examples/demo-workspace.json").read_text())
    actions = seed_actions(fixture, "demo-test", "dev")
    assert actions == seed_actions(fixture, "demo-test", "dev")
    client = Mock()
    write_seed(client, actions)
    client.transact_write_items.assert_called_once_with(TransactItems=actions)
    assert all(item["Put"]["Item"]["workspaceId"] == {"S": "demo-test"} for item in actions)
    assert all("attribute_not_exists" in item["Put"]["ConditionExpression"] for item in actions)
    with pytest.raises(ValueError):
        seed_actions(fixture, "production", "dev")


def test_snapshot_retries_when_revision_moves_and_uses_all_pages() -> None:
    revisions = Mock()
    revisions.read.side_effect = [1, 2, 2, 2]
    repository = Mock()
    repository.list_page.side_effect = [
        WorkspacePage([{"id": "a"}], "a"),
        WorkspacePage([], None),
        WorkspacePage([{"id": "a"}, {"id": "b"}], None),
    ]
    snapshot = read_snapshot("demo-test", revisions, {"shelters": repository})
    assert snapshot["snapshotVersion"] == 2
    assert snapshot["shelters"] == [{"id": "a"}, {"id": "b"}]
    assert repository.list_page.call_args_list[1].kwargs["after_id"] == "a"


def test_snapshot_exhaustion_is_retryable() -> None:
    revisions = Mock()
    revisions.read.side_effect = [1, 2, 2, 3]
    with pytest.raises(ApiProblem) as error:
        read_snapshot("demo-test", revisions, {}, attempts=2)
    assert error.value.retryable


@pytest.mark.parametrize(
    "changes",
    [
        {"urgency": 5},
        {"groupSize": True},
        {"groupSize": 0},
        {"coarseCoordinates": {"lat": 91, "lng": 77}},
        {"requirements": ["family", "family"]},
        {"pickup": {}},
    ],
)
def test_request_rejects_invalid_or_privileged_fields(changes: dict[str, object]) -> None:
    assert request_input.validate_python(REPORT).groupSize == 2
    with pytest.raises(ValidationError):
        request_input.validate_python(REPORT | changes)


def test_error_does_not_echo_failed_input_and_supports_api_gateway_base64() -> None:
    event = {"body": '{"urgency":"sensitive"}', "requestContext": {"requestId": "abc"}}
    response = serve(event, lambda: request_input.validate_python(json_body(event)))
    assert response["statusCode"] == 400
    assert json.loads(response["body"]) == {
        "code": "INVALID_INPUT",
        "message": "The request fields are invalid.",
        "requestId": "abc",
        "retryable": False,
    }
    encoded = base64.b64encode(b'{"ok":true}').decode()
    assert json_body({"body": encoded, "isBase64Encoded": True}) == {"ok": True}


def test_shelter_capacity_must_balance_and_closed_shelters_hide_availability() -> None:
    fixture = json.loads((ROOT / "contracts/examples/demo-workspace.json").read_text())
    shelter = fixture["shelters"][0]
    assert (
        ShelterRecord.model_validate(shelter | {"status": "CLOSED"}).public_view()["availableBeds"]
        == 0
    )
    with pytest.raises(ValidationError):
        ShelterRecord.model_validate(shelter | {"reserved": 4})
