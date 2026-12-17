"""Save a mutation with a durable receipt and recover ambiguous SDK outcomes."""

from __future__ import annotations

from datetime import UTC, datetime
from random import uniform
from time import sleep
from typing import Any

from botocore.exceptions import BotoCoreError, ClientError

from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.repositories.workspace import WorkspaceRevisionStore
from sheltergraph_backend.runtime import dynamodb, setting
from sheltergraph_backend.services.idempotency import Operation, ReceiptStore
from sheltergraph_backend.transactions.common import Transaction, record_mutation


class MutationStore:
    def __init__(self, client: Any, revisions: str, receipts: str, events: str) -> None:
        self.client = client
        self.revisions_table = revisions
        self.revisions = WorkspaceRevisionStore(client, revisions)
        self.receipts = ReceiptStore(client, receipts)
        self.events = events

    @classmethod
    def from_environment(cls) -> MutationStore:
        return cls(
            dynamodb(),
            setting("WORKSPACE_STATE_TABLE"),
            setting("RECEIPTS_TABLE"),
            setting("EVENTS_TABLE"),
        )

    def revision(self, attempt: Operation) -> int:
        revision = self.revisions.read(attempt.actor.workspace_id)
        if revision is None:
            raise ApiProblem(404, "WORKSPACE_NOT_FOUND", "Workspace not found.")
        return revision

    def commit(
        self,
        txn: Transaction,
        attempt: Operation,
        revision: int,
        *,
        event_type: str,
        entity_id: str,
        correlation_id: str,
        response: dict[str, Any],
        now: datetime | None = None,
        conditional_problems: dict[int, ApiProblem] | None = None,
        advance_revision: bool = True,
    ) -> dict[str, Any]:
        record_mutation(
            txn,
            revisions_table=self.revisions_table,
            receipts_table=self.receipts.table,
            events_table=self.events,
            operation=attempt,
            revision=revision,
            event_type=event_type,
            entity_id=entity_id,
            correlation_id=correlation_id,
            response=response,
            now=now or datetime.now(UTC),
            advance_revision=advance_revision,
        )
        for retry in range(3):
            try:
                txn.commit(self.client)
                return response
            except (ClientError, BotoCoreError) as exc:
                previous = self.receipts.replay(attempt)
                if previous is not None:
                    return previous
                if isinstance(exc, ClientError):
                    reasons = exc.response.get("CancellationReasons") or []
                    for index, reason in enumerate(reasons):
                        if reason.get("Code") != "ConditionalCheckFailed":
                            continue
                        problem = (conditional_problems or {}).get(index)
                        raise (
                            problem
                            or ApiProblem(
                                409, "STATE_CONFLICT", "Operational state changed. Refresh it."
                            )
                        ) from exc
                    if retry < 2 and any(
                        reason.get("Code") == "TransactionConflict" for reason in reasons
                    ):
                        sleep(uniform(0.015, 0.04) * (2**retry))
                        continue
                raise ApiProblem(
                    503, "WRITE_UNCERTAIN", "Retry with the same operation key.", retryable=True
                ) from exc
        raise AssertionError("Mutation retry loop did not return or raise")
