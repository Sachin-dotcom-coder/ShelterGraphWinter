import importlib.util
import io
import json
from pathlib import Path

import pytest

MODULE_SPEC = importlib.util.spec_from_file_location(
    "smoke_test_optimizer",
    Path(__file__).resolve().parents[2] / "scripts" / "smoke_test_optimizer.py",
)
assert MODULE_SPEC is not None and MODULE_SPEC.loader is not None
MODULE = importlib.util.module_from_spec(MODULE_SPEC)
MODULE_SPEC.loader.exec_module(MODULE)


class FakeLambda:
    def __init__(self, response):
        self.response = response
        self.request = None

    def invoke(self, **kwargs):
        self.request = kwargs
        return {
            "StatusCode": 200,
            "Payload": io.BytesIO(json.dumps(self.response).encode("utf-8")),
        }


def test_optimizer_smoke_invokes_solver_with_synthetic_snapshot():
    client = FakeLambda(
        {
            "solver": "cpsat",
            "solverStatus": "optimal",
            "snapshotVersion": 1,
            "assignments": [{"requestId": "request-1"}],
        }
    )

    plan = MODULE.verify_optimizer(client, "sheltergraph-dev-OptimizerFunction")

    request = json.loads(client.request["Payload"])
    assert client.request["FunctionName"] == "sheltergraph-dev-OptimizerFunction"
    assert client.request["InvocationType"] == "RequestResponse"
    assert request["solver"] == "cpsat"
    assert request["snapshot"]["snapshotVersion"] == 1
    assert plan["assignments"]


def test_optimizer_smoke_rejects_function_errors():
    class FailedLambda:
        def invoke(self, **kwargs):
            return {
                "StatusCode": 200,
                "FunctionError": "Unhandled",
                "Payload": io.BytesIO(b'{"errorMessage":"failed"}'),
            }

    with pytest.raises(RuntimeError, match="Optimizer invocation failed"):
        MODULE.verify_optimizer(FailedLambda(), "sheltergraph-dev-OptimizerFunction")
