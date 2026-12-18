import importlib.util
from pathlib import Path

MODULE_SPEC = importlib.util.spec_from_file_location(
    "detect_backend_changes",
    Path(__file__).resolve().parents[2] / "scripts" / "detect_backend_changes.py",
)
assert MODULE_SPEC is not None and MODULE_SPEC.loader is not None
MODULE = importlib.util.module_from_spec(MODULE_SPEC)
MODULE_SPEC.loader.exec_module(MODULE)


def test_last_successful_deployment_requires_successful_deploy_job():
    runs = [
        {"id": 4, "conclusion": "failure", "head_sha": "failed-sha"},
        {"id": 3, "conclusion": "success", "head_sha": "ci-only-sha"},
        {"id": 2, "conclusion": "success", "head_sha": "deployed-sha"},
    ]
    jobs = {
        4: [{"name": "Deploy verified backend", "conclusion": "cancelled"}],
        3: [{"name": "Deploy verified backend", "conclusion": "skipped"}],
        2: [{"name": "Deploy verified backend", "conclusion": "success"}],
    }

    result = MODULE.last_successful_deployment_sha(runs, lambda run: jobs[run["id"]])

    assert result == "deployed-sha"


def test_missing_successful_deployment_forces_backend_catchup():
    runs = [
        {"id": 3, "conclusion": "success", "head_sha": "ci-only-sha"},
        {"id": 2, "conclusion": "failure", "head_sha": "failed-sha"},
    ]

    result = MODULE.last_successful_deployment_sha(runs, lambda run: [])

    assert result is None


def test_workflow_run_pagination_fetches_every_page(monkeypatch):
    requests = []
    responses = [
        {"workflow_runs": [{"id": run_id} for run_id in range(100)]},
        {"workflow_runs": [{"id": 100}]},
    ]

    def request_json(url, token):
        requests.append((url, token))
        return responses.pop(0)

    monkeypatch.setattr(MODULE, "_request_json", request_json)

    runs = MODULE._paginated("https://api.github.com/workflow-runs", "token", "workflow_runs")

    assert len(runs) == 101
    assert requests == [
        ("https://api.github.com/workflow-runs?per_page=100&page=1", "token"),
        ("https://api.github.com/workflow-runs?per_page=100&page=2", "token"),
    ]
