import argparse
import json
import sys

import boto3

PROTECTED_TYPES = {
    "AWS::DynamoDB::Table",
    "AWS::Cognito::UserPool",
    "AWS::Cognito::UserPoolClient",
    "AWS::Cognito::UserPoolDomain",
    "AWS::ApiGatewayV2::Api",
    "AWS::IAM::Role",
    "AWS::IAM::Policy",
    "AWS::S3::Bucket",
}

DESTRUCTIVE_ACTIONS = {"Remove", "Replace"}


def find_change_set(client, stack: str) -> str:
    result = client.list_change_sets(StackName=stack)
    summaries = sorted(
        result.get("Summaries", []),
        key=lambda item: item.get("CreationTime", ""),
        reverse=True,
    )
    for summary in summaries:
        if summary.get("Status") == "CREATE_COMPLETE":
            return summary["ChangeSetId"]
    raise RuntimeError("No executable CloudFormation change set was found")


def inspect(client, change_set_id: str) -> dict:
    change_set = client.describe_change_set(ChangeSetName=change_set_id)
    changes = change_set.get("Changes", [])
    report = {
        "change_set_id": change_set_id,
        "status": change_set["Status"],
        "additions": [],
        "modifications": [],
        "removals": [],
        "replacements": [],
        "destructive": [],
    }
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


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--stack", default="sheltergraph-dev")
    parser.add_argument("--region", default="ap-southeast-2")
    parser.add_argument("--change-set")
    parser.add_argument("--require-review", action="store_true")
    parser.add_argument("--github-output")
    args = parser.parse_args()

    client = boto3.client("cloudformation", region_name=args.region)
    change_set_id = args.change_set or find_change_set(client, args.stack)
    report = inspect(client, change_set_id)
    print(json.dumps(report, indent=2, default=str))

    if report["destructive"]:
        print(
            "Deployment blocked: destructive or protected-resource changes detected.",
            file=sys.stderr,
        )
        return 2
    if args.require_review:
        print("Change set contains no deletion, replacement, or protected-resource modification.")
    if args.github_output:
        with open(args.github_output, "a", encoding="utf-8") as output:
            output.write(f"change_set_id={change_set_id}\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
