"""Translate application values to and from DynamoDB AttributeValues."""

from __future__ import annotations

import math
from collections.abc import Mapping
from decimal import Decimal
from typing import Any

from boto3.dynamodb.types import TypeDeserializer, TypeSerializer

_SERIALIZER = TypeSerializer()
_DESERIALIZER = TypeDeserializer()


def _normalize_numbers(value: Any) -> Any:
    if isinstance(value, float):
        if not math.isfinite(value):
            raise ValueError("DynamoDB numbers must be finite")
        return Decimal(str(value))
    if isinstance(value, Mapping):
        return {key: _normalize_numbers(item) for key, item in value.items()}
    if isinstance(value, list):
        return [_normalize_numbers(item) for item in value]
    return value


def serialize_item(item: Mapping[str, Any]) -> dict[str, Any]:
    """Encode nested values, including coordinates supplied as JSON floats."""
    return {key: _SERIALIZER.serialize(_normalize_numbers(value)) for key, value in item.items()}


def deserialize_item(item: Mapping[str, Any]) -> dict[str, Any]:
    """Decode an item, retaining Decimal for lossless numeric storage round trips."""
    return {key: _DESERIALIZER.deserialize(value) for key, value in item.items()}
