from __future__ import annotations

import json
from datetime import UTC, datetime
from unittest.mock import Mock

import pytest

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.handlers.outbox_forwarder import handler as forward
from sheltergraph_backend.handlers.solve_job import handler as worker
from sheltergraph_backend.models.operations import CreatePlanInput
from sheltergraph_backend.repositories.serialization import serialize_item
from sheltergraph_backend.services.jobs import enqueue, process_job
from sheltergraph_backend.services.mutations import MutationStore


def test_job_and_outbox_write_share_a_transaction(monkeypatch: pytest.MonkeyPatch) -> None:
    client = Mock()
    client.get_item.side_effect = lambda **parameters: (
        {"Item": serialize_item({"revision": 5})} if parameters["TableName"] == "revisions" else {}
    )
    monkeypatch.setattr(
        MutationStore,
        "from_environment",
        lambda: MutationStore(client, "revisions", "receipts", "events"),
    )
    monkeypatch.setenv("PLANNING_JOBS_TABLE", "jobs")
    monkeypatch.setenv("PLANNING_OUTBOX_TABLE", "outbox")
    result = enqueue(
        {"headers": {"idempotency-key": "test-key"}},
        Actor("coord", "demo-w", "COORDINATOR"),
        CreatePlanInput(execution="ASYNC", expectedSnapshotVersion=5),
    )
    message = json.loads(result["body"])
    assert result["statusCode"] == 202
    actions = client.transact_write_items.call_args.kwargs["TransactItems"]
    assert actions[0]["Put"]["Item"]["id"] == {"S": message["jobId"]}
    assert actions[1]["Put"]["TableName"] == "outbox"
    assert actions[2]["ConditionCheck"]["TableName"] == "revisions"


def test_outbox_and_worker_report_failed_items_only(monkeypatch: pytest.MonkeyPatch) -> None:
    sender = Mock()
    sender.send_message.side_effect = [RuntimeError("transient"), None]
    monkeypatch.setenv("PLANNING_QUEUE_URL", "test")
    monkeypatch.setattr(
        "sheltergraph_backend.handlers.outbox_forwarder.queue_client", lambda: sender
    )
    rows = [
        {
            "eventName": "INSERT",
            "dynamodb": {
                "SequenceNumber": seq,
                "NewImage": serialize_item(
                    {
                        "workspaceId": "demo-w",
                        "id": seq,
                        "type": "PLAN_JOB_QUEUED",
                    }
                ),
            },
        }
        for seq in ("a", "b")
    ]
    assert forward({"Records": rows}, None) == {"batchItemFailures": [{"itemIdentifier": "a"}]}
    assert json.loads(sender.send_message.call_args.kwargs["MessageBody"]) == {
        "workspaceId": "demo-w",
        "jobId": "b",
    }
    run = Mock(side_effect=[None, RuntimeError("transient")])
    monkeypatch.setattr("sheltergraph_backend.handlers.solve_job.process_job", run)
    messages = [
        {
            "messageId": seq,
            "body": json.dumps({"workspaceId": "demo-w", "jobId": seq}),
            "attributes": {"ApproximateReceiveCount": "1"},
        }
        for seq in ("a", "b")
    ]
    assert worker({"Records": messages}, None) == {"batchItemFailures": [{"itemIdentifier": "b"}]}


def test_job_uses_one_fenced_attempt_and_ignores_terminal_redeliveries(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    repository = Mock()
    repository.get.return_value = {
        "status": "QUEUED",
        "solver": "cpsat",
        "snapshotVersion": 3,
        "actorId": "coord",
        "expiresAt": int(datetime.now(UTC).timestamp()) + 100,
    }
    monkeypatch.setattr(
        "sheltergraph_backend.services.jobs.workspace_repository", lambda *_: repository
    )
    client = Mock()
    monkeypatch.setattr("sheltergraph_backend.services.jobs.dynamodb", lambda: client)
    monkeypatch.setenv("PLANNING_JOBS_TABLE", "jobs")
    monkeypatch.setenv("USERS_TABLE", "users")
    monkeypatch.setattr(
        "sheltergraph_backend.services.jobs.resolve_actor",
        lambda *_: Actor("coord", "demo-w", "COORDINATOR"),
    )
    solve = Mock(return_value={"body": '{"id":"plan-1"}'})
    monkeypatch.setattr("sheltergraph_backend.services.jobs.create_plan", solve)
    process_job("demo-w", "job", 1)
    first, second = client.update_item.call_args_list
    assert (
        first.kwargs["ExpressionAttributeValues"][":lease"]
        == second.kwargs["ExpressionAttributeValues"][":lease"]
    )
    assert second.kwargs["ExpressionAttributeValues"][":next"] == {"S": "SUCCEEDED"}
    assert solve.call_args.args[0]["headers"]["Idempotency-Key"] == "job-job"
    repository.get.return_value = {"status": "SUCCEEDED"}
    process_job("demo-w", "job", 2)
    solve.assert_called_once()
