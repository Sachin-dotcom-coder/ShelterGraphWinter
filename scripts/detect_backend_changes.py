import json
import os
import subprocess
import urllib.parse
import urllib.request
from collections.abc import Callable
from typing import Any

DEPLOYMENT_JOB_NAMES = {"deploy verified backend", "deploy"}
EXECUTE_STEP = "execute reviewed change set"
VERIFY_STEP = "check post-deployment cloudwatch errors"
NO_CHANGE_STEP = "report empty change set"
DEPLOYMENT_PATHS = [
    "backend/src/",
    "backend/optimizer_lambda/",
    "optimizer/",
    "infra/template.yaml",
    "scripts/inspect_change_set.py",
    ".github/workflows/deploy.yml",
]


def _request_json(url: str, token: str) -> dict[str, Any]:
    request = urllib.request.Request(
        url,
        headers={
            "Accept": "application/vnd.github+json",
            "Authorization": f"Bearer {token}",
            "X-GitHub-Api-Version": "2022-11-28",
        },
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def _paginated(url: str, token: str, key: str) -> list[dict[str, Any]]:
    entries = []
    page = 1
    while True:
        separator = "&" if "?" in url else "?"
        result = _request_json(f"{url}{separator}per_page=100&page={page}", token)
        current = result.get(key, [])
        entries.extend(current)
        if len(current) < 100:
            return entries
        page += 1


def _is_deployment_job(job: dict[str, Any]) -> bool:
    name = job.get("name", "").strip().lower()
    return any(
        name == candidate or name.startswith(f"{candidate} /") for candidate in DEPLOYMENT_JOB_NAMES
    )


def _step_succeeded(job: dict[str, Any], step_name: str) -> bool:
    return any(
        step.get("name", "").strip().lower() == step_name and step.get("conclusion") == "success"
        for step in job.get("steps", [])
    )


def job_completed_deployment(job: dict[str, Any]) -> bool:
    """A deployment counts only if a change set was executed and verified,
    or inspection confirmed there was nothing to deploy. A skipped execute
    step does not count even when the job itself concluded successfully."""
    if job.get("conclusion") != "success":
        return False
    if _step_succeeded(job, NO_CHANGE_STEP):
        return True
    return _step_succeeded(job, EXECUTE_STEP) and _step_succeeded(job, VERIFY_STEP)


def last_successful_deployment_sha(
    runs: list[dict[str, Any]],
    fetch_jobs: Callable[[dict[str, Any]], list[dict[str, Any]]],
) -> str | None:
    for run in runs:
        if run.get("conclusion") != "success":
            continue
        for job in fetch_jobs(run):
            if _is_deployment_job(job) and job_completed_deployment(job):
                return run.get("head_sha")
    return None


def backend_changed(base_sha: str | None, head_sha: str) -> bool:
    if not base_sha:
        return True
    base_exists = subprocess.run(
        ["git", "cat-file", "-e", f"{base_sha}^{{commit}}"],
        check=False,
        capture_output=True,
    )
    if base_exists.returncode != 0:
        return True
    result = subprocess.run(
        ["git", "diff", "--quiet", base_sha, head_sha, "--", *DEPLOYMENT_PATHS],
        check=False,
    )
    if result.returncode not in {0, 1}:
        raise RuntimeError(f"git diff failed with exit code {result.returncode}")
    return result.returncode == 1


def main() -> int:
    repository = os.environ["GITHUB_REPOSITORY"]
    token = os.environ["GH_TOKEN"]
    head_sha = os.environ["GITHUB_SHA"]
    query = urllib.parse.urlencode({"branch": "main", "event": "push", "status": "completed"})
    runs_url = f"https://api.github.com/repos/{repository}/actions/workflows/ci.yml/runs?{query}"
    runs = _paginated(runs_url, token, "workflow_runs")

    def fetch_jobs(run: dict[str, Any]) -> list[dict[str, Any]]:
        return _paginated(run["jobs_url"], token, "jobs")

    deployment_sha = last_successful_deployment_sha(runs, fetch_jobs)
    changed = backend_changed(deployment_sha, head_sha)
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
        output.write(f"backend={str(changed).lower()}\n")
        output.write(f"last_deployed_sha={deployment_sha or 'none'}\n")
    print(f"Last successful deployment SHA: {deployment_sha or 'none'}")
    print(f"Deployment-related changes since then: {changed}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
