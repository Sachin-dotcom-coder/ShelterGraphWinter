"""Bounded, revision-checked reads of operational state."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.repositories.dynamodb import WorkspaceRepository
from sheltergraph_backend.repositories.workspace import WorkspaceRevisionStore


def read_workspace(
    repository: WorkspaceRepository, *, max_records: int = 200
) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    next_id: str | None = None
    while True:
        page = repository.list_page(after_id=next_id, limit=min(max_records + 1 - len(items), 100))
        items.extend(page.items)
        if len(items) > max_records:
            raise ApiProblem(
                503, "WORKSPACE_TOO_LARGE", "The workspace exceeds the demo read limit."
            )
        if page.next_id is None:
            return items
        if next_id is not None and page.next_id <= next_id:
            # DynamoDB's sort ordering matches Python's for the application's ASCII IDs.
            raise ApiProblem(503, "INVALID_WORKSPACE_CURSOR", "The workspace could not be read.")
        next_id = page.next_id


def read_snapshot(
    workspace_id: str,
    revisions: WorkspaceRevisionStore,
    repositories: dict[str, WorkspaceRepository],
    *,
    attempts: int = 3,
) -> dict[str, Any]:
    """Accept the bounded read only if every relevant writer left the revision unchanged."""
    for _ in range(attempts):
        revision = revisions.read(workspace_id)
        if revision is None:
            raise ApiProblem(404, "WORKSPACE_NOT_FOUND", "Workspace not found.")
        snapshot = {name: read_workspace(repository) for name, repository in repositories.items()}
        if revisions.read(workspace_id) == revision:
            return {
                **snapshot,
                "snapshotVersion": revision,
                "generatedAt": datetime.now(UTC).isoformat().replace("+00:00", "Z"),
            }
    raise ApiProblem(503, "SNAPSHOT_BUSY", "Operational state changed. Try again.", retryable=True)
