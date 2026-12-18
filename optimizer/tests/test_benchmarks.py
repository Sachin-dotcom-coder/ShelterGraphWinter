"""Smoke tests for the benchmark scenario generator and metrics (not the full benchmark)."""

from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

import pytest

_PATH = Path(__file__).resolve().parents[1] / "benchmarks" / "run.py"
_spec = importlib.util.spec_from_file_location("sg_bench_run", _PATH)
assert _spec is not None and _spec.loader is not None
bench = importlib.util.module_from_spec(_spec)
sys.modules["sg_bench_run"] = bench
_spec.loader.exec_module(bench)


@pytest.mark.parametrize("kind", bench.KINDS)
def test_generator_is_deterministic(kind: str) -> None:
    a, pa = bench.generate_scenario(kind, 5)
    b, pb = bench.generate_scenario(kind, 5)
    assert a.model_dump() == b.model_dump()
    assert [x.model_dump() for x in pa] == [x.model_dump() for x in pb]


def test_closure_scenario_has_pending_assignments_and_a_closed_shelter() -> None:
    snap, pending = bench.generate_scenario("sudden_closure", 3)
    assert pending and snap.snapshotVersion == 2
    assert any(s.status == "closed" for s in snap.shelters)


@pytest.mark.parametrize("kind", bench.KINDS)
def test_every_run_is_valid_and_reports_every_run(kind: str) -> None:
    rows = bench.run_scenario(kind, 11, 1, 1000)
    assert [r["run"] for r in rows] == bench.RUNS
    assert all(r["violations"] == 0 for r in rows)


def test_summary_counts_cover_every_scenario() -> None:
    rows = bench.run_scenario("scarcity", 1, 1, 1000) + bench.run_scenario("balanced", 2, 1, 1000)
    summary = bench.summarize(rows)
    assert sum(summary["placement_weighted_unmatched_vs_greedy"].values()) == 2
    assert sum(summary["e2e_weighted_unserved_vs_greedy"].values()) == 2
