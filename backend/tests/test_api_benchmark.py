import runpy
from pathlib import Path

import pytest

benchmark = runpy.run_path(str(Path(__file__).resolve().parents[2] / "scripts/benchmark-api.py"))[
    "benchmark"
]


@pytest.mark.parametrize(
    "url",
    ["https://example.com", "http://localhost:8000", "http://127.0.0.1:8000?secret=x"],
)
def test_benchmark_refuses_non_loopback_target(url):
    with pytest.raises(ValueError):
        benchmark(url, 10, 2)


def test_benchmark_caps_concurrency():
    with pytest.raises(ValueError):
        benchmark("http://127.0.0.1:8000", 10, 21)
