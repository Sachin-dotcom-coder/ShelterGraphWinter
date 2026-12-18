import importlib.util
from pathlib import Path
from unittest.mock import Mock

import pytest

from sheltergraph_backend.repositories.serialization import serialize_item


@pytest.fixture
def provisioning(monkeypatch):
    scripts = Path(__file__).resolve().parents[2] / "scripts"
    monkeypatch.syspath_prepend(str(scripts))
    spec = importlib.util.spec_from_file_location(
        "demo_provisioning", scripts / "provision-demo-users.py"
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_confirmed_existing_user_is_not_reset(provisioning, monkeypatch):
    session = Mock()
    cognito, database = Mock(), Mock()
    session.client.side_effect = lambda name: cognito if name == "cognito-idp" else database
    tables = {"UsersTable": "users"}
    monkeypatch.setattr(
        provisioning,
        "deployment",
        lambda *_: (session, {"CognitoIssuer": "https://issuer/pool"}, tables),
    )
    monkeypatch.setattr(
        provisioning,
        "ACCOUNTS",
        {
            "acceptance-community@example.com": ("COMMUNITY", "demo-public", None),
        },
    )
    monkeypatch.setattr(provisioning, "credentials", lambda: {})
    cognito.admin_get_user.return_value = {
        "UserStatus": "CONFIRMED",
        "UserAttributes": [{"Name": "sub", "Value": "existing-sub"}],
    }
    database.get_item.return_value = {
        "Item": serialize_item(
            {
                "id": "existing-sub",
                "createdAt": "2026-12-18T00:00:00Z",
                "workspaceId": "demo-public",
                "role": "COMMUNITY",
                "active": True,
            }
        )
    }
    provisioning.provision("profile", "region", "stack", True)
    cognito.admin_set_user_password.assert_not_called()
    cognito.admin_create_user.assert_not_called()
    database.put_item.assert_not_called()


def test_conflicting_membership_is_preserved(provisioning, monkeypatch):
    session = Mock()
    cognito, database = Mock(), Mock()
    session.client.side_effect = lambda name: cognito if name == "cognito-idp" else database
    monkeypatch.setattr(
        provisioning,
        "deployment",
        lambda *_: (
            session,
            {"CognitoIssuer": "https://issuer/pool"},
            {"UsersTable": "users"},
        ),
    )
    monkeypatch.setattr(
        provisioning,
        "ACCOUNTS",
        {
            "acceptance-community@example.com": ("COMMUNITY", "demo-public", None),
        },
    )
    monkeypatch.setattr(provisioning, "credentials", lambda: {})
    cognito.admin_get_user.return_value = {
        "UserStatus": "CONFIRMED",
        "UserAttributes": [{"Name": "sub", "Value": "existing-sub"}],
    }
    database.get_item.return_value = {
        "Item": serialize_item(
            {
                "id": "existing-sub",
                "workspaceId": "another-workspace",
                "role": "COMMUNITY",
                "active": True,
            }
        )
    }
    with pytest.raises(RuntimeError, match="conflicting membership"):
        provisioning.provision("profile", "region", "stack", True)
    database.put_item.assert_not_called()
