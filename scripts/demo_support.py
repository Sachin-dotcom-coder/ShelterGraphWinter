"""Local development helpers. Secrets use Windows current-user DPAPI storage."""

from __future__ import annotations

import json
import os
import subprocess
from pathlib import Path

import boto3

SECRET_FILE = Path(__file__).resolve().parents[1] / ".aws-sam/secrets/demo-users.clixml"


def credentials(*, save: dict[str, str] | None = None) -> dict[str, str]:
    if os.name != "nt":
        raise RuntimeError("This credential store requires Windows current-user DPAPI.")
    SECRET_FILE.parent.mkdir(parents=True, exist_ok=True)
    environment = {**os.environ, "WINTERLINK_CREDENTIAL_FILE": str(SECRET_FILE)}
    if save is not None:
        command = """
        $ErrorActionPreference='Stop'
        $data=[Console]::In.ReadToEnd() | ConvertFrom-Json
        $entries=foreach($property in $data.PSObject.Properties) {
            $secure=ConvertTo-SecureString $property.Value -AsPlainText -Force
            [pscredential]::new($property.Name,$secure)
        }
        $temporary=$env:WINTERLINK_CREDENTIAL_FILE+'.tmp'
        $entries | Export-Clixml -LiteralPath $temporary
        Move-Item -LiteralPath $temporary -Destination $env:WINTERLINK_CREDENTIAL_FILE -Force
        """
    else:
        if not SECRET_FILE.exists():
            return {}
        command = """
        $ErrorActionPreference='Stop'
        $data=@{}
        Import-Clixml -LiteralPath $env:WINTERLINK_CREDENTIAL_FILE | ForEach-Object {
            $data[$_.UserName]=$_.GetNetworkCredential().Password
        }
        ConvertTo-Json -InputObject $data -Compress
        """
    result = subprocess.run(
        ["powershell", "-NoProfile", "-NonInteractive", "-Command", command],
        input=json.dumps(save) if save is not None else "",
        capture_output=True,
        text=True,
        env=environment,
        check=False,
    )
    if result.returncode:
        raise RuntimeError("Windows protected credential storage failed.")
    return save if save is not None else json.loads(result.stdout)


def deployment(profile: str, region: str, stack_name: str):
    session = boto3.Session(profile_name=profile, region_name=region)
    stack = session.client("cloudformation").describe_stacks(StackName=stack_name)["Stacks"][0]
    parameters = {item["ParameterKey"]: item["ParameterValue"] for item in stack["Parameters"]}
    if parameters["EnvironmentName"] not in {"dev", "staging"}:
        raise ValueError("Use a development or staging stack.")
    outputs = {item["OutputKey"]: item["OutputValue"] for item in stack["Outputs"]}
    tables = {}
    paginator = session.client("cloudformation").get_paginator("list_stack_resources")
    for page in paginator.paginate(StackName=stack_name):
        for resource in page["StackResourceSummaries"]:
            tables[resource["LogicalResourceId"]] = resource["PhysicalResourceId"]
    return session, outputs, tables
