"""Benchmark CLI stub comparing greedy baseline and CP-SAT optimizer."""

from __future__ import annotations

import argparse
from pathlib import Path


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    """Parse CLI arguments for reproducible scenario benchmarks."""
    parser = argparse.ArgumentParser(
        description="Run ShelterGraph greedy vs CP-SAT benchmarks.",
    )
    parser.add_argument("--seed", type=int, default=42, help="Random seed for scenario generator")
    parser.add_argument(
        "--n-scenarios",
        type=int,
        default=100,
        help="Number of seeded scenarios to evaluate",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=Path("optimizer/benchmarks/results/latest.json"),
        help="Output path for raw benchmark results",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    """Entrypoint for benchmark runner.

    TODO(Sachin): Generate seeded scenarios, run solve_greedy and solve_placement,
    validate outputs, and write summary + raw metrics JSON/CSV to --out.
    """
    args = parse_args(argv)
    raise NotImplementedError(
        f"TODO: implement benchmark runner "
        f"(seed={args.seed}, n_scenarios={args.n_scenarios}, out={args.out})"
    )


if __name__ == "__main__":
    raise SystemExit(main())
