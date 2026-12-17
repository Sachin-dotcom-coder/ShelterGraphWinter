"""Pydantic v2 models matching contracts/schemas/*.schema.json."""

from __future__ import annotations

from datetime import datetime
from enum import StrEnum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class StrictModel(BaseModel):
    """Base model forbidding unexpected fields to mirror JSON Schema additionalProperties=false."""

    model_config = ConfigDict(extra="forbid")


class SuitabilityCategory(StrEnum):
    """Shelter suitability and request requirement categories."""

    GENERAL = "general"
    WOMEN = "women"
    FAMILY = "family"
    MEDICAL = "medical"
    ELDERLY = "elderly"


class ShelterStatus(StrEnum):
    """Operational availability status of a shelter."""

    OPEN = "open"
    CLOSED = "closed"
    FULL = "full"


class RequestStatus(StrEnum):
    """Lifecycle status of an outreach request."""

    REQUESTED = "requested"
    PLANNED = "planned"
    RESERVED = "reserved"
    PICKED_UP = "picked_up"
    ADMITTED = "admitted"
    CANCELLED = "cancelled"


class AssignmentStage(StrEnum):
    """Lifecycle stage of a shelter/team assignment."""

    PROPOSED = "proposed"
    APPROVED = "approved"
    RESERVED = "reserved"
    PICKED_UP = "picked_up"
    ADMITTED = "admitted"
    CANCELLED = "cancelled"


class TravelSource(StrEnum):
    """Provenance of a travel time estimate."""

    AMAZON_LOCATION = "amazon_location"
    DISTANCE_FALLBACK = "distance_fallback"


class UnassignedReason(StrEnum):
    """Reason why a request could not be assigned."""

    NO_COMPATIBLE_SHELTER = "no_compatible_shelter"
    INSUFFICIENT_CAPACITY = "insufficient_capacity"
    NO_ROUTE = "no_route"
    OUTCOMPETED = "outcompeted"
    NO_TEAM = "no_team"


class SolverStatus(StrEnum):
    """Termination status returned by a solver."""

    OPTIMAL = "optimal"
    FEASIBLE = "feasible"
    TIMEOUT_FALLBACK = "timeout_fallback"
    INFEASIBLE = "infeasible"
    ERROR = "error"


class SolverType(StrEnum):
    """Solver implementation identifier."""

    GREEDY = "greedy"
    CPSAT = "cpsat"


class Shelter(StrictModel):
    """Shelter capacity and suitability state."""

    id: str = Field(min_length=1)
    name: str = Field(min_length=1)
    lat: float = Field(ge=-90.0, le=90.0)
    lng: float = Field(ge=-180.0, le=180.0)
    capacity: int = Field(ge=0)
    occupied: int = Field(ge=0)
    reserved: int = Field(ge=0)
    suitability: list[SuitabilityCategory]
    status: ShelterStatus
    version: int = Field(ge=1)


class Request(StrictModel):
    """Outreach request with coarse coordinates and group requirements."""

    id: str = Field(min_length=1)
    lat: float = Field(ge=-90.0, le=90.0)
    lng: float = Field(ge=-180.0, le=180.0)
    groupSize: int = Field(ge=1)
    requirements: list[SuitabilityCategory]
    urgency: int = Field(ge=1, le=5)
    createdAt: datetime
    status: RequestStatus
    version: int = Field(ge=1)


class Team(StrictModel):
    """Mobile outreach dispatch team."""

    id: str = Field(min_length=1)
    lat: float = Field(ge=-90.0, le=90.0)
    lng: float = Field(ge=-180.0, le=180.0)
    seats: int = Field(ge=1)
    available: bool
    version: int = Field(ge=1)


class TravelMatrixEntry(StrictModel):
    """Directed travel-time estimate between two entity IDs."""

    fromId: str = Field(min_length=1)
    toId: str = Field(min_length=1)
    minutes: int = Field(ge=0)
    reachable: bool
    source: TravelSource


class TravelMatrix(StrictModel):
    """Collection of directed travel-time entries."""

    entries: list[TravelMatrixEntry]


class RejectedCandidate(StrictModel):
    """A shelter that was considered for an assignment and disqualified."""

    shelterId: str = Field(min_length=1)
    reason: UnassignedReason


class AssignmentExplanation(StrictModel):
    """Solver-backed reasons for an assignment, rendered by the explainability panel."""

    travelMinutes: int = Field(ge=0)
    freeBedsBefore: int = Field(ge=0)
    urgency: int = Field(ge=1, le=5)
    rejected: list[RejectedCandidate]


class Assignment(StrictModel):
    """Proposed or committed assignment of a request to a shelter and optional team."""

    id: str = Field(min_length=1)
    requestId: str = Field(min_length=1)
    shelterId: str = Field(min_length=1)
    teamId: str | None = None
    stage: AssignmentStage
    version: int = Field(ge=1)
    explanation: AssignmentExplanation | None = None


class Snapshot(StrictModel):
    """Point-in-time operational snapshot consumed by the optimizer."""

    snapshotVersion: int = Field(ge=0)
    generatedAt: datetime
    shelters: list[Shelter]
    requests: list[Request]
    teams: list[Team]
    committedAssignments: list[Assignment]
    travel: TravelMatrix


class UnassignedItem(StrictModel):
    """Record of an unassigned request and its primary cause."""

    requestId: str = Field(min_length=1)
    reason: UnassignedReason


class CostBreakdown(StrictModel):
    """Integer objective cost components for a generated plan."""

    weightedUnmatchedPeople: int = Field(ge=0)
    travelMinutes: int = Field(ge=0)
    churn: int = Field(ge=0)


class Plan(StrictModel):
    """Solver output proposing assignments and reporting costs/status."""

    id: str = Field(min_length=1)
    snapshotVersion: int = Field(ge=0)
    assignments: list[Assignment]
    unassigned: list[UnassignedItem]
    costBreakdown: CostBreakdown
    solverStatus: SolverStatus
    solver: SolverType
    runtimeMs: int = Field(ge=0)


class ApiError(StrictModel):
    """Structured error payload matching Error.schema.json."""

    code: str = Field(min_length=1)
    message: str = Field(min_length=1)
    details: dict[str, Any] | None = None
