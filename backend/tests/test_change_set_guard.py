import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from scripts.inspect_change_set import inspect


class FakeCloudFormation:
    def __init__(self, changes):
        self.changes = changes

    def describe_change_set(self, ChangeSetName):
        return {
            "Status": "CREATE_COMPLETE",
            "Changes": self.changes,
        }


def resource_change(action, resource_type, logical_id, replacement="False"):
    return {
        "ResourceChange": {
            "Action": action,
            "ResourceType": resource_type,
            "LogicalResourceId": logical_id,
            "Replacement": replacement,
        }
    }


def test_guard_accepts_only_additions():
    report = inspect(
        FakeCloudFormation([
            resource_change("Add", "AWS::Lambda::Function", "HealthFunction"),
        ]),
        "change-set-id",
    )
    assert report["destructive"] == []
    assert len(report["additions"]) == 1


def test_guard_blocks_dynamodb_replacement():
    report = inspect(
        FakeCloudFormation([
            resource_change(
                "Modify",
                "AWS::DynamoDB::Table",
                "RequestsTable",
                "True",
            ),
        ]),
        "change-set-id",
    )
    assert report["destructive"]


def test_guard_blocks_resource_removal():
    report = inspect(
        FakeCloudFormation([
            resource_change("Remove", "AWS::Cognito::UserPool", "UserPool"),
        ]),
        "change-set-id",
    )
    assert report["destructive"]
