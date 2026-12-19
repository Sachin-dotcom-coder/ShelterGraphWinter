"""Add memberships in the demo-video workspace for Cognito users that already exist.

Create the three users first (Cognito console, permanent password of your choice), then run this
script. It only inserts: it never changes a Cognito password, never overwrites a membership and
never touches other workspaces. Run without --apply for a dry run.
"""

from __future__ import annotations

import argparse
import importlib.util
from pathlib import Path

from demo_support import deployment

from sheltergraph_backend.repositories.serialization import deserialize_item, serialize_item

_spec = importlib.util.spec_from_file_location(
    "provision_demo_users", Path(__file__).with_name("provision-demo-users.py")
)
assert _spec and _spec.loader
_provision = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_provision)


def provision(args: argparse.Namespace) -> None:
    accounts = {
        args.coordinator: ("COORDINATOR", None),
        args.community: ("COMMUNITY", None),
        args.responder: ("RESPONDER", args.team),
    }
    if len(accounts) != 3:
        raise SystemExit("Use three different email addresses.")
    session, outputs, tables = deployment(args.profile, args.region, args.stack)
    cognito = session.client("cognito-idp")
    database = session.client("dynamodb")
    pool = outputs["CognitoIssuer"].rsplit("/", 1)[-1]
    for email, (role, team_id) in accounts.items():
        user = cognito.admin_get_user(UserPoolId=pool, Username=email)
        if user["UserStatus"] != "CONFIRMED":
            raise SystemExit(f"{email} must be CONFIRMED (set a permanent password first).")
        subject = next(i["Value"] for i in user["UserAttributes"] if i["Name"] == "sub")
        membership = {"id": subject, "workspaceId": args.workspace, "role": role, "active": True}
        if team_id:
            membership["teamId"] = team_id
        existing = database.get_item(
            TableName=tables["UsersTable"], Key={"id": {"S": subject}}, ConsistentRead=True
        ).get("Item")
        print(f"{'Apply' if args.apply else 'Dry run'}: {email} -> {role} in {args.workspace}")
        if existing:
            if deserialize_item(existing) != membership:
                raise SystemExit(f"{email} already has a different membership. Nothing changed.")
            print("  membership already present")
        elif args.apply:
            database.put_item(
                TableName=tables["UsersTable"],
                Item=serialize_item(membership),
                ConditionExpression="attribute_not_exists(id)",
            )
        if role == "RESPONDER" and args.apply:
            _provision.link_team(database, tables, args.workspace, team_id, subject)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--profile", default=None, help="AWS profile; omit in CloudShell")
    parser.add_argument("--region", default="ap-southeast-2")
    parser.add_argument("--stack", default="sheltergraph-dev")
    parser.add_argument("--workspace", default="demo-video")
    parser.add_argument("--team", default="video-team-a")
    parser.add_argument("--coordinator", required=True)
    parser.add_argument("--community", required=True)
    parser.add_argument("--responder", required=True)
    parser.add_argument("--apply", action="store_true")
    provision(parser.parse_args())
