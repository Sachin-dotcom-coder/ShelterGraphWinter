"""Contract fixture parsing tests and solver stub placeholders."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from sheltergraph_optimizer.greedy import solve_greedy
from sheltergraph_optimizer.models import Plan, Snapshot
from sheltergraph_optimizer.placement import solve_placement

FIXTURES_DIR = Path(__file__).resolve().parents[2] / "contracts" / "fixtures"


def _load_fixture_files() -> list[Path]:
    files = sorted(FIXTURES_DIR.glob("*.json"))
    assert files, f"Expected fixture JSON files in {FIXTURES_DIR}"
    return files


@pytest.mark.parametrize("fixture_path", _load_fixture_files(), ids=lambda p: p.name)
def test_contract_fixtures_parse_cleanly(fixture_path: Path) -> None:
    """Every JSON fixture in contracts/fixtures/ must validate against Snapshot or Plan."""
    payload = json.loads(fixture_path.read_text(encoding="utf-8"))
    if fixture_path.name.startswith("snapshot_"):
        snapshot = Snapshot.model_validate(payload)
        assert snapshot.snapshotVersion >= 0
    elif fixture_path.name.startswith("plan_"):
        plan = Plan.model_validate(payload)
        assert plan.snapshotVersion >= 0
    else:
        pytest.fail(f"Unknown fixture prefix for {fixture_path.name}; expected snapshot_ or plan_")


def test_greedy_loses_counterexample_fixture_shape() -> None:
    """Verify the greedy-loses counterexample fixture captures the 2-shelter constraint."""
    snap_path = FIXTURES_DIR / "snapshot_greedy_loses.json"
    snapshot = Snapshot.model_validate_json(snap_path.read_text(encoding="utf-8"))
    assert len(snapshot.shelters) == 2
    assert len(snapshot.requests) == 2
    shelter_a, shelter_b = snapshot.shelters
    assert "women" in shelter_a.suitability
    assert "women" not in shelter_b.suitability


@pytest.mark.skip(reason="TODO(Sachin): implement solve_greedy and solve_placement")
def test_solver_beats_greedy_on_counterexample() -> None:
    """Stub: CP-SAT must serve more weighted people than greedy on snapshot_greedy_loses."""
    snap_path = FIXTURES_DIR / "snapshot_greedy_loses.json"
    snapshot = Snapshot.model_validate_json(snap_path.read_text(encoding="utf-8"))
    greedy_plan = solve_greedy(snapshot)
    cpsat_plan = solve_placement(snapshot)
    assert len(cpsat_plan.assignments) > len(greedy_plan.assignments)
