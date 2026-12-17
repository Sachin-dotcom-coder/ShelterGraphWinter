"""Durable planning jobs and fencing for at-least-once workers."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from botocore.exceptions import ClientError

from sheltergraph_backend.auth.identity import Actor, resolve_actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.handlers._common import json_response
from sheltergraph_backend.handlers.http import request_id
from sheltergraph_backend.models.operations import CreatePlanInput
from sheltergraph_backend.repositories.serialization import serialize_item
from sheltergraph_backend.runtime import dynamodb, setting, workspace_repository
from sheltergraph_backend.services.approval import load_operational
from sheltergraph_backend.services.coordinator_state import json_numbers
from sheltergraph_backend.services.idempotency import operation
from sheltergraph_backend.services.mutations import MutationStore
from sheltergraph_backend.services.planning import create_plan
from sheltergraph_backend.transactions.common import Transaction

FINAL = {"SUCCEEDED", "STALE", "FAILED"}


def enqueue(event: dict[str, Any], actor: Actor, payload: CreatePlanInput) -> dict[str, Any]:
    actor.require_role("COORDINATOR")
    attempt = operation(event, actor, "POST /plans", payload.model_dump(mode="json"))
    store = MutationStore.from_environment()
    if (receipt := store.receipts.replay(attempt)) is not None:
        return receipt
    revision = store.revision(attempt)
    if payload.expectedSnapshotVersion is not None and payload.expectedSnapshotVersion != revision:
        raise ApiProblem(409, "STALE_SNAPSHOT", "Refresh the workspace before planning.")
    job_id = str(uuid4())
    now = datetime.now(UTC)
    txn = Transaction()
    key = {"workspaceId": actor.workspace_id, "id": job_id}
    expires = int(now.timestamp()) + 7 * 86400
    txn.create(
        setting("PLANNING_JOBS_TABLE"),
        key,
        {
            "actorId": actor.id,
            "status": "QUEUED",
            "solver": payload.solver,
            "snapshotVersion": revision,
            "createdAt": now.isoformat(),
            "expiresAt": expires,
        },
    )
    txn.create(
        setting("PLANNING_OUTBOX_TABLE"),
        key,
        {
            "type": "PLAN_JOB_QUEUED",
            "expiresAt": expires,
        },
    )
    return store.commit(
        txn,
        attempt,
        revision,
        event_type="PLAN_JOB_QUEUED",
        entity_id=job_id,
        correlation_id=request_id(event),
        response=json_response(202, {"jobId": job_id, "status": "QUEUED"}),
        now=now,
        advance_revision=False,
    )


def read_job(actor: Actor, job_id: str) -> dict[str, Any]:
    actor.require_role("COORDINATOR")
    row = workspace_repository("PLANNING_JOBS_TABLE", actor.workspace_id).get(job_id)
    if (
        row is None
        or row["actorId"] != actor.id
        or int(row["expiresAt"]) <= int(datetime.now(UTC).timestamp())
    ):
        raise ApiProblem(404, "JOB_NOT_FOUND", "Planning job not found.")
    result = {
        "jobId": job_id,
        "status": row["status"],
        "snapshotVersion": int(row["snapshotVersion"]),
    }
    if row.get("planId"):
        proposal = load_operational("PLANS_TABLE", actor.workspace_id, row["planId"])
        result["plan"] = json_numbers(
            {key: value for key, value in proposal.items() if key != "workspaceId"}
        )
    if row.get("errorCode"):
        result["errorCode"] = row["errorCode"]
    return result


def _job_key(workspace: str, job_id: str) -> dict[str, Any]:
    return serialize_item({"workspaceId": workspace, "id": job_id})


def _conditional_update(client: Any, **params: Any) -> bool:
    try:
        client.update_item(**params)
        return True
    except ClientError as exc:
        if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
            return False
        raise


def _finish(
    workspace: str, job_id: str, lease: str, status: str, *, plan_id: str = "", error: str = ""
) -> None:
    _conditional_update(
        dynamodb(),
        TableName=setting("PLANNING_JOBS_TABLE"),
        Key=_job_key(workspace, job_id),
        UpdateExpression=(
            "SET #status = :next, planId = :plan, errorCode = :error REMOVE leaseId, leaseUntil"
        ),
        ConditionExpression="#status = :running AND leaseId = :lease",
        ExpressionAttributeNames={"#status": "status"},
        ExpressionAttributeValues=serialize_item(
            {
                ":next": status,
                ":running": "RUNNING",
                ":lease": lease,
                ":plan": plan_id,
                ":error": error,
            }
        ),
    )


def process_job(workspace: str, job_id: str, receive_count: int) -> None:
    import json

    repository = workspace_repository("PLANNING_JOBS_TABLE", workspace)
    row = repository.get(job_id)
    if row is None or row["status"] in FINAL:
        return
    now = int(datetime.now(UTC).timestamp())
    if int(row["expiresAt"]) <= now:
        return
    lease = str(uuid4())
    acquired = _conditional_update(
        dynamodb(),
        TableName=setting("PLANNING_JOBS_TABLE"),
        Key=_job_key(workspace, job_id),
        UpdateExpression="SET #status = :running, leaseId = :lease, leaseUntil = :until",
        ConditionExpression="#status = :queued OR (#status = :running AND leaseUntil <= :now)",
        ExpressionAttributeNames={"#status": "status"},
        ExpressionAttributeValues=serialize_item(
            {
                ":queued": "QUEUED",
                ":running": "RUNNING",
                ":lease": lease,
                ":until": now + 60,
                ":now": now,
            }
        ),
    )
    if not acquired:
        # An active lease can belong to a worker that will crash. Keep this message retryable.
        latest = repository.get(job_id)
        if latest is None or latest["status"] in FINAL:
            return
        raise ApiProblem(503, "JOB_LEASE_ACTIVE", "The planning job is running.", retryable=True)
    try:
        actor = resolve_actor(
            {
                "requestContext": {
                    "authorizer": {
                        "jwt": {"claims": {"sub": row["actorId"], "token_use": "access"}}
                    }
                }
            },
            dynamodb(),
            setting("USERS_TABLE"),
        )
        if actor.workspace_id != workspace:
            raise ApiProblem(403, "JOB_ACCESS_REVOKED", "Planning permissions changed.")
        response = create_plan(
            {
                "headers": {"Idempotency-Key": f"job-{job_id}"},
                "requestContext": {"requestId": job_id},
            },
            actor,
            CreatePlanInput(
                solver=row["solver"], expectedSnapshotVersion=int(row["snapshotVersion"])
            ),
        )
        _finish(workspace, job_id, lease, "SUCCEEDED", plan_id=json.loads(response["body"])["id"])
    except ApiProblem as exc:
        if exc.status == 409:
            _finish(workspace, job_id, lease, "STALE", error="STALE_SNAPSHOT")
        elif exc.status in {401, 403, 404}:
            _finish(workspace, job_id, lease, "FAILED", error="JOB_ACCESS_REVOKED")
        else:
            _finish(
                workspace,
                job_id,
                lease,
                "FAILED" if receive_count >= 4 else "QUEUED",
                error="SOLVER_FAILED",
            )
            raise
    except Exception:
        _finish(
            workspace,
            job_id,
            lease,
            "FAILED" if receive_count >= 4 else "QUEUED",
            error="JOB_FAILED",
        )
        raise
