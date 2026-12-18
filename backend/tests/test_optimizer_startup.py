import subprocess
import sys
from pathlib import Path


def test_lambda_module_does_not_initialize_the_scientific_stack():
    wrapper = Path(__file__).resolve().parents[1] / "optimizer_lambda/handler.py"
    program = """
import runpy, sys
runpy.run_path(sys.argv[1])
assert not any(name.split('.')[0] in {'ortools', 'numpy', 'pandas'} for name in sys.modules)
"""
    result = subprocess.run(
        [sys.executable, "-I", "-c", program, str(wrapper)],
        capture_output=True,
        text=True,
        timeout=10,
    )
    assert result.returncode == 0, result.stderr
