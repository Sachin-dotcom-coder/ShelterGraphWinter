"""Provision synthetic development roles without resetting confirmed users' passwords."""

from __future__ import annotations

import argparse
import secrets
from datetime import UTC, datetime
from uuid import uuid4

from demo_support import credentials, deployment

from sheltergraph_backend.repositories.serialization import deserialize_item, serialize_item

ACCOUNTS = {
    "acceptance-community@example.com": ("COMMUNITY", "demo-public", None),
    "coordinator@example.com": ("COORDINATOR", "demo-public", None),
    "responder@example.com": ("RESPONDER", "demo-public", "demo-team-a"),
    "isolation-community@example.com": ("COMMUNITY", "demo-isolation", None),
    "isolation-coordinator@example.com": ("COORDINATOR", "demo-isolation", None),
    "other-responder@example.com": ("RESPONDER", "demo-public", "demo-other-team"),
}


def provision(profile: str, region: str, stack: str, apply: bool) -> None:
    session, outputs, tables = deployment(profile, region, stack)
    cognito = session.client("cognito-idp")
    database = session.client("dynamodb")
    pool = outputs["CognitoIssuer"].rsplit("/", 1)[-1]
    for email, (role, workspace, _) in ACCOUNTS.items():
        print(f"{'Apply' if apply else 'Dry run'}: {email} -> {role} in {workspace}")
    if not apply:
        return
    stored = credentials()
    for email, (role, workspace, team_id) in ACCOUNTS.items():
        created = False
        try:
            user = cognito.admin_get_user(UserPoolId=pool, Username=email)
        except cognito.exceptions.UserNotFoundException:
            if email not in stored:
                stored[email] = "Wl9!" + secrets.token_urlsafe(32)
                credentials(save=stored)
            user = cognito.admin_create_user(
                UserPoolId=pool,
                Username=email,
                MessageAction="SUPPRESS",
                TemporaryPassword=stored[email],
                UserAttributes=[{"Name": "email", "Value": email}],
            )["User"]
            created = True
        status = user["UserStatus"]
        if created or status == "FORCE_CHANGE_PASSWORD" and email in stored:
            cognito.admin_set_user_password(
                UserPoolId=pool,
                Username=email,
                Password=stored[email],
                Permanent=True,
            )
        elif status != "CONFIRMED":
            raise RuntimeError(f"{email} requires manual account reconciliation.")
        user = cognito.admin_get_user(UserPoolId=pool, Username=email)
        subject = next(item["Value"] for item in user["UserAttributes"] if item["Name"] == "sub")
        membership = {"id": subject, "workspaceId": workspace, "role": role, "active": True}
        if role == "RESPONDER":
            membership["teamId"] = team_id
        key = {"id": {"S": subject}}
        existing = database.get_item(
            TableName=tables["UsersTable"],
            Key=key,
            ConsistentRead=True,
        ).get("Item")
        if existing:
            current = deserialize_item(existing)
            if any(current.get(key) != value for key, value in membership.items()):
                raise RuntimeError(f"{email} has a conflicting membership. No overwrite performed.")
        else:
            database.put_item(
                TableName=tables["UsersTable"],
                Item=serialize_item(membership),
                ConditionExpression="attribute_not_exists(id)",
            )
        if role == "RESPONDER" and team_id == "demo-team-a":
            link_team(database, tables, workspace, team_id, subject)
        print(f"Verified: {role} account confirmed with matching active membership.")
    print("Generated passwords are in the local Windows-protected store. No tokens were printed.")


def link_team(database, tables, workspace: str, team_id: str, subject: str) -> None:
    key = serialize_item({"workspaceId": workspace, "id": team_id})
    team = deserialize_item(
        database.get_item(
            TableName=tables["TeamsTable"],
            Key=key,
            ConsistentRead=True,
        )["Item"]
    )
    if subject in team.get("memberIds", []):
        return
    revision_key = serialize_item({"workspaceId": workspace})
    revision = deserialize_item(
        database.get_item(
            TableName=tables["WorkspaceStateTable"],
            Key=revision_key,
            ConsistentRead=True,
        )["Item"]
    )["revision"]
    event = {
        "workspaceId": workspace,
        "eventKey": f"{datetime.now(UTC).isoformat()}#{uuid4()}",
        "eventType": "DEMO_TEAM_MEMBER_LINKED",
        "entityId": team_id,
        "actorId": "development-provisioning",
        "revision": revision + 1,
    }
    database.transact_write_items(
        TransactItems=[
            {
                "Put": {
                    "TableName": tables["TeamsTable"],
                    "Item": serialize_item(
                        {
                            **team,
                            "memberIds": [*team.get("memberIds", []), subject],
                            "version": team["version"] + 1,
                        }
                    ),
                    "ConditionExpression": "#version = :version",
                    "ExpressionAttributeNames": {"#version": "version"},
                    "ExpressionAttributeValues": serialize_item({":version": team["version"]}),
                }
            },
            {
                "Update": {
                    "TableName": tables["WorkspaceStateTable"],
                    "Key": revision_key,
                    "UpdateExpression": "SET revision = :next",
                    "ConditionExpression": "revision = :old",
                    "ExpressionAttributeValues": serialize_item(
                        {":next": revision + 1, ":old": revision}
                    ),
                }
            },
            {
                "Put": {
                    "TableName": tables["EventsTable"],
                    "Item": serialize_item(event),
                    "ConditionExpression": "attribute_not_exists(eventKey)",
                }
            },
        ]
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--profile", default="winterlink-dev")
    parser.add_argument("--region", default="ap-southeast-2")
    parser.add_argument("--stack", default="sheltergraph-dev")
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    provision(args.profile, args.region, args.stack, args.apply)
