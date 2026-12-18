import runpy
from pathlib import Path

import pytest

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.services.simulation import (
    SimulationInput,
    run_simulation,
    synthetic_snapshot,
)

OPTIMIZER = Path(__file__).resolve().parents[1] / "optimizer_lambda/handler.py"


@pytest.mark.parametrize("scenario,capacity", [("scarce_capacity", 2), ("shelter_closure", 1)])
def test_simulation_runs_real_solvers_without_operational_state(monkeypatch, scenario, capacity):
    handler = runpy.run_path(str(OPTIMIZER))["handler"]
    monkeypatch.setattr(
        "sheltergraph_backend.services.simulation.invoke_optimizer",
        lambda snapshot, solver: handler({"snapshot": snapshot, "solver": solver}, None),
    )
    payload = SimulationInput(scenario=scenario, seed=9)
    assert synthetic_snapshot(payload) == synthetic_snapshot(payload)
    result = run_simulation(Actor("staff", "other-workspace", "COORDINATOR"), payload)
    assert result["isolated"] is True
    assert result["seed"] == 9
    assert result["greedy"]["solver"] == "greedy"
    assert result["optimized"]["solver"] == "cpsat"
    assert len(result["optimized"]["assignments"]) == capacity
    for proposal in (result["greedy"], result["optimized"]):
        assert proposal["status"] == "PROPOSED"
        for assignment in proposal["assignments"]:
            assert assignment["teamId"] is None
            if scenario == "shelter_closure":
                assert assignment["shelterId"] != "s-general"


def test_simulation_requires_coordinator():
    with pytest.raises(ApiProblem) as error:
        run_simulation(
            Actor("resident", "demo", "COMMUNITY"),
            SimulationInput(scenario="scarce_capacity", seed=9),
        )
    assert error.value.status == 403
