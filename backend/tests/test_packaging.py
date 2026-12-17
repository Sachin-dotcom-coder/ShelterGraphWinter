"""Check that the SAM code directory can run without development dependencies."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path
from zipfile import ZipFile


def test_lambda_handlers_run_from_a_source_zip(tmp_path: Path) -> None:
    source = Path(__file__).resolve().parents[1] / "src"
    archive = tmp_path / "lambda.zip"
    with ZipFile(archive, "w") as package:
        for path in source.rglob("*.py"):
            package.write(path, path.relative_to(source).as_posix())

    command = """
import json
import sys

sys.path.insert(0, sys.argv[1])
from sheltergraph_backend.handlers import get_state_handler, health_handler

assert get_state_handler({}, None)["statusCode"] == 501
health = health_handler({}, None)
assert health["statusCode"] == 200 and json.loads(health["body"]) == {"status": "ok"}
"""
    result = subprocess.run(
        [sys.executable, "-I", "-S", "-c", command, str(archive)],
        capture_output=True,
        text=True,
        timeout=10,
        check=False,
    )
    assert result.returncode == 0, result.stderr
