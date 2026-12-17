"""Versioned inputs for planning and assignment mutations."""

from typing import Annotated, Literal

from pydantic import Field

from sheltergraph_backend.models.requests import StrictInput, Version

Id = Annotated[str, Field(min_length=1)]
Revision = Annotated[int, Field(strict=True, ge=0)]


class CreatePlanInput(StrictInput):
    solver: Literal["greedy", "cpsat"] = "cpsat"
    execution: Literal["SYNC", "ASYNC"] = "SYNC"
    expectedSnapshotVersion: Revision | None = None


class ApprovePlanInput(StrictInput):
    assignmentIds: Annotated[list[Id], Field(min_length=1, max_length=1)]
    expectedPlanVersion: Version
    snapshotVersion: Revision


class UpdateAssignmentInput(StrictInput):
    status: Literal["PICKED_UP", "ADMITTED", "CANCELLED"]
    expectedVersion: Version


class CloseShelterInput(StrictInput):
    expectedVersion: Version
    reason: Annotated[str, Field(max_length=256)] | None = None
