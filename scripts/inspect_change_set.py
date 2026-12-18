import argparse
import json
import sys
import time
from pathlib import Path
from typing import Any

import boto3
from botocore.exceptions import ClientError

PROTECTED_TYPES = {
    "AWS::DynamoDB::Table",
    "AWS::Cognito::UserPool",
    "AWS::Cognito::UserPoolClient",
    "AWS::Cognito::UserPoolDomain",
    "AWS::Cognito::UserPoolResourceServer",
    "AWS::ApiGatewayV2::Api",
    "AWS::IAM::Role",
    "AWS::IAM::Policy",
    "AWS::S3::Bucket",
}

DESTRUCTIVE_ACTIONS = {"Remove", "Replace"}
EXECUTABLE_STATUS = "AVAILABLE"
EMPTY_CHANGE_REASONS = (
    "didn't contain changes",
    "did not contain changes",
    "no changes",
    "no updates are to be performed",
)
CHANGE_SET_PREFIX = "winterlink-"


def list_change_sets(client: Any, stack: str) -> list[dict[str, Any]]:
    paginator = client.get_paginator("list_change_sets")
    return [
        summary
        for page in paginator.paginate(StackName=stack)
        for summary in page.get("Summaries", [])
    ]


def find_change_set(client: Any, stack: str, change_set_name: str) -> str | None:
    matches = [
        summary
        for summary in list_change_sets(client, stack)
        if summary.get("ChangeSetName") == change_set_name
    ]
    if len(matches) > 1:
        raise RuntimeError(f"Multiple change sets found with exact name {change_set_name!r}")
    return matches[0].get("ChangeSetId") if matches else None


def _is_empty_failure(status: str, reason: str, changes: list[dict[str, Any]]) -> bool:
    lowered = reason.lower()
    return (
        not changes
        and status == "FAILED"
        and any(phrase in lowered for phrase in EMPTY_CHANGE_REASONS)
    )


def inspect(client: Any, change_set_id: str, stack: str | None = None) -> dict[str, Any]:
    request: dict[str, str] = {"ChangeSetName": change_set_id}
    if stack:
        request["StackName"] = stack
    change_set = client.describe_change_set(**request)
    changes = change_set.get("Changes", [])
    status = change_set.get("Status", "UNKNOWN")
    reason = change_set.get("StatusReason", "")
    execution_status = change_set.get("ExecutionStatus", "UNKNOWN")
    change_set_name = change_set.get("ChangeSetName")
    if not change_set_name or not change_set_name.startswith(CHANGE_SET_PREFIX):
        raise RuntimeError(f"Refusing to inspect non-WinterLink change set {change_set_id}")
    is_empty = _is_empty_failure(status, reason, changes) or (
        status == "CREATE_COMPLETE" and not changes
    )
    report: dict[str, Any] = {
        "change_set_id": change_set.get("ChangeSetId", change_set_id),
        "change_set_name": change_set_name,
        "status": status,
        "status_reason": reason,
        "execution_status": execution_status,
        "has_changes": bool(changes),
        "executable": status == "CREATE_COMPLETE"
        and execution_status == EXECUTABLE_STATUS
        and bool(changes),
        "additions": [],
        "modifications": [],
        "removals": [],
        "replacements": [],
        "destructive": [],
    }

    if is_empty:
        report["has_changes"] = False
        report["executable"] = False
        return report

    if status != "CREATE_COMPLETE":
        raise RuntimeError(
            f"Change set {change_set_id} is not complete: {status}: {reason or 'no status reason'}"
        )
    if execution_status != EXECUTABLE_STATUS:
        raise RuntimeError(f"Change set {change_set_id} is not executable: {execution_status}")

    for change in changes:
        resource = change["ResourceChange"]
        action = resource["Action"]
        logical_id = resource["LogicalResourceId"]
        resource_type = resource["ResourceType"]
        replacement = resource.get("Replacement", "False")
        item = {
            "logical_id": logical_id,
            "resource_type": resource_type,
            "action": action,
            "replacement": replacement,
        }
        if action == "Add":
            report["additions"].append(item)
        elif action == "Modify":
            report["modifications"].append(item)
        elif action == "Remove":
            report["removals"].append(item)
        if replacement != "False":
            report["replacements"].append(item)
        if (
            action in DESTRUCTIVE_ACTIONS
            or replacement != "False"
            or action not in {"Add", "Modify"}
            or (action in {"Add", "Modify"} and resource_type in PROTECTED_TYPES)
        ):
            report["destructive"].append(item)
    return report


def _write_output(path: str | None, key: str, value: str) -> None:
    if path:
        with Path(path).open("a", encoding="utf-8") as output:
            output.write(f"{key}={value}\n")


def _find_existing_run_change_set(
    client: Any,
    stack: str,
    change_set_name: str,
    client_token: str,
) -> str | None:
    change_set_id = find_change_set(client, stack, change_set_name)
    if not change_set_id:
        return None
    existing = client.describe_change_set(
        ChangeSetName=change_set_id,
        StackName=stack,
    )
    if existing.get("ClientToken") != client_token:
        raise RuntimeError(
            f"Change set name {change_set_name!r} exists with a different client token"
        )
    return change_set_id


def _cleanup_change_set(client: Any, stack: str, change_set_id: str) -> bool:
    change_set = client.describe_change_set(
        ChangeSetName=change_set_id,
        StackName=stack,
    )
    status = change_set.get("Status")
    execution_status = change_set.get("ExecutionStatus")
    change_set_name = change_set.get("ChangeSetName")
    if not change_set_name or not change_set_name.startswith(CHANGE_SET_PREFIX):
        raise ValueError(f"Refusing to clean non-WinterLink change set {change_set_id}")
    if status not in {"CREATE_COMPLETE", "FAILED"}:
        return False
    if execution_status not in {"AVAILABLE", "UNAVAILABLE"}:
        return False
    client.delete_change_set(
        ChangeSetName=change_set_name,
        StackName=stack,
    )
    return True


def cleanup_stale_change_sets(
    client: Any,
    stack: str,
    current_name: str,
    prefix: str = CHANGE_SET_PREFIX,
) -> list[str]:
    deleted = []
    for summary in list_change_sets(client, stack):
        name = summary.get("ChangeSetName", "")
        if name == current_name or not name.startswith(prefix):
            continue
        if summary.get("Status") not in {"CREATE_COMPLETE", "FAILED"}:
            continue
        change_set_id = summary.get("ChangeSetId")
        if change_set_id and _cleanup_change_set(client, stack, change_set_id):
            deleted.append(change_set_id)
    return deleted


def _wait_for_change_set(
    client: Any,
    stack: str,
    change_set_id: str,
    timeout_seconds: int = 900,
    poll_interval: float = 5,
) -> dict[str, Any]:
    deadline = time.monotonic() + timeout_seconds
    while True:
        change_set = client.describe_change_set(
            ChangeSetName=change_set_id,
            StackName=stack,
        )
        status = change_set.get("Status")
        if status in {"CREATE_COMPLETE", "FAILED"}:
            return inspect(client, change_set_id, stack)
        if status not in {"CREATE_PENDING", "CREATE_IN_PROGRESS"}:
            raise RuntimeError(f"Unexpected change-set status {status!r}")
        if time.monotonic() >= deadline:
            raise TimeoutError(f"Timed out creating change set {change_set_id}")
        time.sleep(poll_interval)


def prepare_change_set(
    client: Any,
    stack: str,
    template_file: str,
    change_set_name: str,
    client_token: str,
    output_file: str | None = None,
) -> tuple[str, dict[str, Any]]:
    stack_detail = client.describe_stacks(StackName=stack)["Stacks"][0]
    if stack_detail.get("StackStatus") not in {"CREATE_COMPLETE", "UPDATE_COMPLETE"}:
        raise RuntimeError(
            f"Refusing to create a change set for stack in state {stack_detail.get('StackStatus')}"
        )

    deleted = cleanup_stale_change_sets(client, stack, change_set_name)
    _write_output(output_file, "cleaned_change_sets", ",".join(deleted))

    change_set_id = _find_existing_run_change_set(
        client,
        stack,
        change_set_name,
        client_token,
    )
    if not change_set_id:
        template_body = Path(template_file).read_text(encoding="utf-8")
        if len(template_body.encode("utf-8")) > 51_200:
            raise ValueError(
                "Packaged CloudFormation template exceeds the 51,200-byte TemplateBody limit"
            )
        parameters = [
            {"ParameterKey": parameter["ParameterKey"], "UsePreviousValue": True}
            for parameter in stack_detail.get("Parameters", [])
        ]
        try:
            response = client.create_change_set(
                StackName=stack,
                ChangeSetName=change_set_name,
                ClientToken=client_token,
                ChangeSetType="UPDATE",
                TemplateBody=template_body,
                Parameters=parameters,
                Capabilities=["CAPABILITY_IAM"],
                Description=f"GitHub Actions run {change_set_name}",
            )
            change_set_id = response["Id"]
        except ClientError as error:
            if error.response.get("Error", {}).get("Code") != "AlreadyExistsException":
                raise
            change_set_id = _find_existing_run_change_set(
                client,
                stack,
                change_set_name,
                client_token,
            )
            if not change_set_id:
                raise RuntimeError(
                    f"Change set {change_set_name!r} already exists but could not be found"
                ) from error

    _write_output(output_file, "change_set_id", change_set_id)
    report = _wait_for_change_set(client, stack, change_set_id)
    _write_output(output_file, "has_changes", str(report["has_changes"]).lower())
    return change_set_id, report


def _print_report(report: dict[str, Any]) -> None:
    print(json.dumps(report, indent=2, default=str))


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=["prepare", "inspect", "cleanup"])
    parser.add_argument("--stack", default="sheltergraph-dev")
    parser.add_argument("--region", default="ap-southeast-2")
    parser.add_argument("--template-file")
    parser.add_argument("--change-set-id")
    parser.add_argument("--change-set-name")
    parser.add_argument("--client-token")
    parser.add_argument("--github-output")
    args = parser.parse_args()
    client = boto3.client("cloudformation", region_name=args.region)

    if args.command == "prepare":
        if not args.template_file or not args.change_set_name or not args.client_token:
            parser.error("prepare requires --template-file, --change-set-name, and --client-token")
        change_set_id, report = prepare_change_set(
            client,
            args.stack,
            args.template_file,
            args.change_set_name,
            args.client_token,
            args.github_output,
        )
        _print_report(report)
        if not report["executable"] and report["has_changes"]:
            return 3
        return 0

    if args.command == "inspect":
        if args.change_set_id:
            change_set_id = args.change_set_id
        elif args.change_set_name:
            found_change_set_id = find_change_set(client, args.stack, args.change_set_name)
            if not found_change_set_id:
                raise RuntimeError(f"No change set found with exact name {args.change_set_name!r}")
            change_set_id = found_change_set_id
        else:
            parser.error("inspect requires --change-set-id or --change-set-name")
        report = inspect(client, change_set_id, args.stack)
        _print_report(report)
        if not report["has_changes"]:
            _write_output(args.github_output, "has_changes", "false")
            return 0
        _write_output(args.github_output, "change_set_id", change_set_id)
        _write_output(args.github_output, "has_changes", "true")
        if report["destructive"]:
            print(
                "Deployment blocked: destructive or protected-resource changes detected.",
                file=sys.stderr,
            )
            return 2
        return 0

    if not args.change_set_id:
        parser.error("cleanup requires --change-set-id")
    deleted = _cleanup_change_set(client, args.stack, args.change_set_id)
    print(json.dumps({"change_set_id": args.change_set_id, "deleted": deleted}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
