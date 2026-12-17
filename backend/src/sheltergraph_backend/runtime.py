"""Lazy AWS configuration for Lambda entry points."""

from __future__ import annotations

import os
from functools import lru_cache
from typing import Any

import boto3

from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.repositories.dynamodb import WorkspaceRepository


@lru_cache
def dynamodb() -> Any:
    return boto3.client("dynamodb")


def setting(name: str) -> str:
    value = os.environ.get(name)
    if not value:
        raise ApiProblem(503, "SERVICE_UNCONFIGURED", "The service is not configured.")
    return value


def workspace_repository(table_setting: str, workspace_id: str) -> WorkspaceRepository:
    return WorkspaceRepository(dynamodb(), setting(table_setting), workspace_id)
