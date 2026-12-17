from __future__ import annotations

from unittest.mock import Mock

import pytest

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.services.coordinator_state import coordinator_requests, coordinator_state
from sheltergraph_backend.services.request_limits import add_intake_limit
from sheltergraph_backend.transactions.common import Transaction


def test_coordinator_state_rejects_other_roles_before_storage(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    db = Mock()
    monkeypatch.setattr("sheltergraph_backend.services.coordinator_state.dynamodb", db)
    with pytest.raises(ApiProblem) as problem:
        coordinator_state(Actor("user", "workspace", "COMMUNITY"))
    assert problem.value.status == 403
    db.assert_not_called()


def test_duplicate_hints_are_coarse_and_scoped_to_pending_community_reports() -> None:
    row = {
        "id": "r1",
        "source": "COMMUNITY",
        "requirements": [],
        "groupSize": 2,
        "createdAt": "2026-12-17T00:00:00Z",
        "status": "PENDING_VERIFICATION",
        "version": 1,
        "coarseCoordinates": {"lat": 28.64, "lng": 77.21},
        "preciseCoordinates": {"lat": 28.64123, "lng": 77.21543},
    }
    views = coordinator_requests([row, row | {"id": "r2"}, row | {"id": "r3", "source": "SELF"}])
    assert [entry["possibleDuplicateIds"] for entry in views] == [["r2"], ["r1"], []]
    assert "preciseCoordinates" not in str(views)


def test_rate_limit_update_is_atomic_and_actor_scoped() -> None:
    from datetime import UTC, datetime

    txn = Transaction()
    assert (
        add_intake_limit(txn, "limits", Actor("actor", "workspace", "COMMUNITY"), datetime.now(UTC))
        == 0
    )
    update = txn.actions[0]["Update"]
    assert "OR #count < :limit" in update["ConditionExpression"]
    assert update["ExpressionAttributeValues"][":limit"] == {"N": "5"}
    assert "actor" not in update["Key"]["actorWindow"]["S"]
