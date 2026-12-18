import importlib.util
from pathlib import Path

MODULE_SPEC = importlib.util.spec_from_file_location(
    "inspect_change_set",
    Path(__file__).resolve().parents[2] / "scripts" / "inspect_change_set.py",
)
assert MODULE_SPEC is not None and MODULE_SPEC.loader is not None
MODULE = importlib.util.module_from_spec(MODULE_SPEC)
MODULE_SPEC.loader.exec_module(MODULE)
inspect = MODULE.inspect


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
        FakeCloudFormation(
            [
                resource_change("Add", "AWS::Lambda::Function", "HealthFunction"),
            ]
        ),
        "change-set-id",
    )
    assert report["destructive"] == []
    assert len(report["additions"]) == 1


def test_guard_blocks_dynamodb_replacement():
    report = inspect(
        FakeCloudFormation(
            [
                resource_change(
                    "Modify",
                    "AWS::DynamoDB::Table",
                    "RequestsTable",
                    "True",
                ),
            ]
        ),
        "change-set-id",
    )
    assert report["destructive"]


def test_guard_blocks_resource_removal():
    report = inspect(
        FakeCloudFormation(
            [
                resource_change("Remove", "AWS::Cognito::UserPool", "UserPool"),
            ]
        ),
        "change-set-id",
    )
    assert report["destructive"]


def test_guard_blocks_api_replacement_and_iam_addition():
    report = inspect(
        FakeCloudFormation(
            [
                resource_change(
                    "Modify", "AWS::ApiGatewayV2::Api", "ShelterGraphHttpApi", "Conditional"
                ),
                resource_change("Add", "AWS::IAM::Role", "NewFunctionRole"),
            ]
        ),
        "change-set-id",
    )
    assert len(report["replacements"]) == 1
    assert len(report["destructive"]) == 2
