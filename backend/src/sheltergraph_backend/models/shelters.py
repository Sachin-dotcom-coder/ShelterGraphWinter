"""Counter and public-projection models for shelter records."""

from __future__ import annotations

from decimal import Decimal
from typing import Annotated, Literal, Self

from pydantic import BaseModel, Field, field_validator, model_validator

from sheltergraph_backend.models.requests import Coordinates, Requirement, Version

Nonnegative = Annotated[int, Field(strict=True, ge=0)]


class ShelterRecord(BaseModel):
    id: str
    name: str
    coordinates: Coordinates
    capacity: Nonnegative
    occupied: Nonnegative
    reserved: Nonnegative
    available: Nonnegative
    status: Literal["OPEN", "CLOSED"]
    suitability: list[Requirement]
    updatedAt: str
    version: Version

    @field_validator("capacity", "occupied", "reserved", "available", "version", mode="before")
    @classmethod
    def integral_dynamodb_number(cls, value: object) -> object:
        if isinstance(value, Decimal) and value.is_finite() and value == value.to_integral_value():
            return int(value)
        return value

    @model_validator(mode="after")
    def enforce_capacity(self) -> Self:
        if self.available != self.capacity - self.occupied - self.reserved:
            raise ValueError("Shelter capacity counters must balance")
        return self

    def public_view(self) -> dict[str, object]:
        return {
            "id": self.id,
            "name": self.name,
            "coordinates": self.coordinates.model_dump(),
            "status": self.status,
            "suitability": self.suitability,
            "availableBeds": self.available if self.status == "OPEN" else 0,
            "updatedAt": self.updatedAt,
        }
