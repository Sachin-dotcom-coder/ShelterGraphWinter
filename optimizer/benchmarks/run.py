"""Seeded benchmark: greedy baseline vs CP-SAT placement (+ dispatch) on identical snapshots.

Run:  python optimizer/benchmarks/run.py --seed 42 --n-scenarios 100

Five runs are made per scenario so comparisons are like-with-like:

* ``greedy_placement``  greedy with a surplus of virtual teams, i.e. beds only (no vehicle limit)
* ``cpsat_placement``   ``solve_placement`` (stage 1)
* ``greedy_e2e``        greedy with the real teams (its placement is coupled to team availability)
* ``cpsat_e2e``         ``solve_placement`` followed by ``assign_dispatch`` (sequential)
* ``joint_e2e``         ``solve_joint``: bed and vehicle decided in one model

Every plan is passed through ``validate_plan``; ``violations`` must be 0. Results (raw rows, seeds
and a summary) go to ``--out`` (JSON) and next to it as CSV. Runtimes vary run to run; every other
field is a function of ``--seed`` only (when the solver finishes inside the time limit).
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import random
import statistics
import time
from collections import defaultdict
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

from sheltergraph_optimizer.dispatch import assign_dispatch
from sheltergraph_optimizer.greedy import solve_greedy
from sheltergraph_optimizer.joint import solve_joint
from sheltergraph_optimizer.models import (
    Assignment,
    AssignmentStage,
    Plan,
    Request,
    Shelter,
    Snapshot,
    Team,
    TravelMatrix,
    TravelMatrixEntry,
    TravelSource,
)
from sheltergraph_optimizer.placement import solve_placement
from sheltergraph_optimizer.validate import validate_plan

KINDS = [
    "balanced",
    "scarcity",
    "category_restriction",
    "indivisible_groups",
    "unreachable_routes",
    "team_shortage",
    "sudden_closure",
]
RUNS = ["greedy_placement", "cpsat_placement", "greedy_e2e", "cpsat_e2e", "joint_e2e"]
EXTRA_CATEGORIES = ["women", "family", "medical", "elderly"]
BASE_TIME = datetime(2026, 12, 17, 20, 0, tzinfo=UTC)

Minutes = dict[tuple[str, str], int]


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
        help="Output path for raw benchmark results (a .csv is written beside it)",
    )
    parser.add_argument("--scale", type=int, default=1, help="Multiply 20/50/3 base sizes")
    parser.add_argument("--time-limit-ms", type=int, default=2000, help="Per-solve wall-clock cap")
    return parser.parse_args(argv)


# ------------------------------------------------------------------ scenario generation


def _entry(a: str, b: str, minutes: int, reachable: bool = True) -> TravelMatrixEntry:
    return TravelMatrixEntry(
        fromId=a,
        toId=b,
        minutes=minutes,
        reachable=reachable,
        source=TravelSource.DISTANCE_FALLBACK,
    )


def generate_scenario(kind: str, seed: int, scale: int = 1) -> tuple[Snapshot, list[Assignment]]:
    """Build one deterministic snapshot of ``kind``; also returns the pending assignments in it.

    ``sudden_closure`` snapshots contain pending (proposed) assignments from an earlier optimal plan
    with one shelter now closed; all other kinds have no commitments.
    """
    rng = random.Random(seed)
    n_shelters, n_requests, n_teams = 20 * scale, 50 * scale, 3 * scale
    capacity_factor = 1.3
    size_range = (1, 4)
    seats_range = (4, 8)
    unreachable_rate = 0.0

    if kind == "scarcity":
        capacity_factor = 0.6
    elif kind == "indivisible_groups":
        capacity_factor, size_range = 1.0, (3, 6)
    elif kind == "unreachable_routes":
        unreachable_rate = 0.25
    elif kind == "team_shortage":
        n_teams, seats_range = max(1, n_teams - 1), (2, 4)
    elif kind == "sudden_closure":
        capacity_factor = 1.5

    sizes = [rng.randint(*size_range) for _ in range(n_requests)]
    demand = sum(sizes)
    shelters: list[Shelter] = []
    for i in range(n_shelters):
        suit = ["general"]
        if kind == "category_restriction":
            suit = ["general"] if rng.random() < 0.4 else rng.sample(EXTRA_CATEGORIES, 2)
        else:
            suit += [c for c in EXTRA_CATEGORIES if rng.random() < 0.3]
        capacity = max(1, round(demand * capacity_factor / n_shelters * rng.uniform(0.5, 1.5)))
        shelters.append(
            Shelter(
                id=f"s{i:03d}",
                name=f"Shelter {i}",
                lat=0.0,
                lng=0.0,
                capacity=capacity,
                occupied=0,
                reserved=0,
                suitability=suit,
                status="open",
                version=1,
            )  # type: ignore[arg-type]  # fmt: skip
        )
    requests: list[Request] = []
    for i in range(n_requests):
        need = ["general"]
        if kind == "category_restriction" and rng.random() < 0.6:
            need = [rng.choice(EXTRA_CATEGORIES)]
        requests.append(
            Request(
                id=f"r{i:03d}",
                lat=0.0,
                lng=0.0,
                groupSize=sizes[i],
                requirements=need,
                urgency=rng.randint(1, 5),
                createdAt=BASE_TIME + timedelta(minutes=i),
                status="requested",
                version=1,
            )  # type: ignore[arg-type]  # fmt: skip
        )
    teams = [
        Team(
            id=f"t{i:03d}",
            lat=0.0,
            lng=0.0,
            seats=rng.randint(*seats_range),
            available=True,
            version=1,
        )
        for i in range(n_teams)
    ]

    pos = {x.id: (rng.uniform(0, 100), rng.uniform(0, 100)) for x in [*shelters, *requests, *teams]}

    def minutes(a: str, b: str) -> int:
        return max(1, round(math.dist(pos[a], pos[b]) * 0.6))

    entries = []
    for r in requests:
        for s in shelters:
            entries.append(
                _entry(r.id, s.id, minutes(r.id, s.id), rng.random() >= unreachable_rate)
            )
        for t in teams:
            entries.append(
                _entry(t.id, r.id, minutes(t.id, r.id), rng.random() >= unreachable_rate)
            )

    snapshot = Snapshot(
        snapshotVersion=1, generatedAt=BASE_TIME, shelters=shelters, requests=requests,
        teams=teams, committedAssignments=[], travel=TravelMatrix(entries=entries),
    )  # fmt: skip
    if kind != "sudden_closure":
        return snapshot, []

    # Earlier plan (greedy, so the scenario is reproducible), then the busiest shelter
    # closes. Pending assignments carry over.
    earlier = solve_greedy(_surplus_teams(snapshot))  # deterministic, beds only
    pending = [
        a.model_copy(
            update={"stage": AssignmentStage.PROPOSED, "explanation": None, "teamId": None}
        )
        for a in earlier.assignments
    ]
    load: dict[str, int] = defaultdict(int)
    size_of = {r.id: r.groupSize for r in requests}
    for a in pending:
        load[a.shelterId] += size_of[a.requestId]
    closing = max(sorted(load), key=lambda sid: load[sid]) if load else shelters[0].id
    closed = [
        s.model_copy(update={"status": "closed", "version": 2}) if s.id == closing else s
        for s in shelters
    ]
    after = snapshot.model_copy(
        update={"snapshotVersion": 2, "shelters": closed, "committedAssignments": pending}
    )
    return after, pending


# ------------------------------------------------------------------ metrics


def _surplus_teams(snapshot: Snapshot) -> Snapshot:
    """Copy of ``snapshot`` with one huge zero-distance virtual team per request (beds only)."""
    teams = [
        Team(id=f"vt{i:04d}", lat=0.0, lng=0.0, seats=999, available=True, version=1)
        for i in range(len(snapshot.requests))
    ]
    entries = [*snapshot.travel.entries]
    # every virtual team can reach every request so any request can always get one
    entries += [_entry(t.id, r.id, 0) for t in teams for r in snapshot.requests]
    return snapshot.model_copy(update={"teams": teams, "travel": TravelMatrix(entries=entries)})


def _without_pending(snapshot: Snapshot) -> Snapshot:
    """Greedy has no notion of pending assignments, so it solves the same fresh snapshot."""
    return snapshot.model_copy(update={"committedAssignments": []})


def measure(snapshot: Snapshot, plan: Plan, pending: list[Assignment]) -> dict[str, Any]:
    """Metrics for one plan computed from first principles, not from the plan's own cost fields."""
    minutes: Minutes = {
        (e.fromId, e.toId): e.minutes for e in snapshot.travel.entries if e.reachable
    }
    req = {r.id: r for r in snapshot.requests}
    placed_people = sum(req[a.requestId].groupSize for a in plan.assignments)
    dispatched = [a for a in plan.assignments if a.teamId is not None]
    served = {a.requestId for a in dispatched}
    total_weight = sum(r.urgency * r.groupSize for r in snapshot.requests)
    placed_weight = sum(
        req[a.requestId].urgency * req[a.requestId].groupSize for a in plan.assignments
    )
    served_weight = sum(req[rid].urgency * req[rid].groupSize for rid in served)
    old_shelter = {a.requestId: a.shelterId for a in pending}
    new_shelter = {a.requestId: a.shelterId for a in plan.assignments}
    return {
        "weighted_unmatched_placement": total_weight - placed_weight,
        "weighted_unserved_dispatch": total_weight - served_weight,
        "placed_people": placed_people,
        "dispatched_people": sum(req[rid].groupSize for rid in served),
        "shelter_minutes": sum(minutes[(a.requestId, a.shelterId)] for a in plan.assignments),
        "team_minutes": sum(minutes[(a.teamId, a.requestId)] for a in dispatched if a.teamId),
        "churn": sum(1 for rid, sid in old_shelter.items() if new_shelter.get(rid) != sid),
        "violations": len(validate_plan(snapshot, plan)),
        "status": plan.solverStatus.value,
    }


def run_scenario(kind: str, seed: int, scale: int, time_limit_ms: int) -> list[dict[str, Any]]:
    """Run all five runs on one scenario and return one metrics row per run."""
    snapshot, pending = generate_scenario(kind, seed, scale)
    fresh = _without_pending(snapshot)
    rows: list[dict[str, Any]] = []

    def record(run: str, seen: Snapshot, plan: Plan, started: float, extra_ms: float = 0.0) -> None:
        elapsed = (time.perf_counter() - started) * 1000 + extra_ms
        row = measure(seen, plan, pending)
        row.update(kind=kind, seed=seed, run=run, runtime_ms=round(elapsed, 2))
        rows.append(row)

    surplus = _surplus_teams(fresh)
    started = time.perf_counter()
    record("greedy_placement", surplus, solve_greedy(surplus), started)
    started = time.perf_counter()
    placed = solve_placement(snapshot, time_limit_ms=time_limit_ms)
    record("cpsat_placement", snapshot, placed, started)
    started = time.perf_counter()
    record("greedy_e2e", fresh, solve_greedy(fresh), started)
    started = time.perf_counter()
    dispatched = assign_dispatch(snapshot, placed, time_limit_ms=time_limit_ms)
    record("cpsat_e2e", snapshot, dispatched, started, extra_ms=placed.runtimeMs)
    started = time.perf_counter()
    record("joint_e2e", snapshot, solve_joint(snapshot, time_limit_ms=time_limit_ms), started)
    return rows


# ------------------------------------------------------------------ summary


def _pct(values: list[float], q: float) -> float:
    ordered = sorted(values)
    return ordered[min(len(ordered) - 1, math.ceil(q * len(ordered)) - 1)]


def summarize(rows: list[dict[str, Any]]) -> dict[str, Any]:
    """Per-run aggregates, per-kind aggregates and greedy-vs-cpsat win/tie/loss counts."""
    by_run: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for row in rows:
        by_run[row["run"]].append(row)
    per_run = {}
    for run, items in by_run.items():
        rt = [r["runtime_ms"] for r in items]
        per_run[run] = {
            "n": len(items),
            "mean_weighted_unmatched_placement": statistics.fmean(
                r["weighted_unmatched_placement"] for r in items
            ),
            "mean_weighted_unserved_dispatch": statistics.fmean(
                r["weighted_unserved_dispatch"] for r in items
            ),
            "mean_placed_people": statistics.fmean(r["placed_people"] for r in items),
            "mean_dispatched_people": statistics.fmean(r["dispatched_people"] for r in items),
            "mean_shelter_minutes": statistics.fmean(r["shelter_minutes"] for r in items),
            "mean_team_minutes": statistics.fmean(r["team_minutes"] for r in items),
            "total_churn": sum(r["churn"] for r in items),
            "runtime_p50_ms": _pct(rt, 0.5),
            "runtime_p95_ms": _pct(rt, 0.95),
            "violations": sum(r["violations"] for r in items),
            "statuses": dict(sorted(_count(r["status"] for r in items).items())),
        }

    def compare(baseline: str, candidate: str, metric: str) -> dict[str, int]:
        g = {(r["kind"], r["seed"]): r[metric] for r in by_run[baseline]}
        out = {"candidate_better": 0, "tie": 0, "baseline_better": 0}
        for r in by_run[candidate]:
            gv, cv = g[(r["kind"], r["seed"])], r[metric]
            out["candidate_better" if cv < gv else "baseline_better" if cv > gv else "tie"] += 1
        return out

    return {
        "per_run": per_run,
        "placement_weighted_unmatched_vs_greedy": compare(
            "greedy_placement", "cpsat_placement", "weighted_unmatched_placement"
        ),
        "e2e_weighted_unserved_vs_greedy": compare(
            "greedy_e2e", "cpsat_e2e", "weighted_unserved_dispatch"
        ),
        "joint_vs_sequential_weighted_unserved": compare(
            "cpsat_e2e", "joint_e2e", "weighted_unserved_dispatch"
        ),
        "joint_vs_greedy_e2e_weighted_unserved": compare(
            "greedy_e2e", "joint_e2e", "weighted_unserved_dispatch"
        ),
        "per_kind_mean_weighted_unmatched_placement": {
            kind: {
                run: round(
                    statistics.fmean(
                        r["weighted_unmatched_placement"] for r in by_run[run] if r["kind"] == kind
                    ),
                    2,
                )
                for run in ("greedy_placement", "cpsat_placement")
            }
            for kind in sorted({r["kind"] for r in rows})
        },
    }


def _count(items: Any) -> dict[str, int]:
    out: dict[str, int] = defaultdict(int)
    for item in items:
        out[item] += 1
    return out


def main(argv: list[str] | None = None) -> int:
    """Generate seeded scenarios, run all solvers, write JSON + CSV, print the summary."""
    args = parse_args(argv)
    rows: list[dict[str, Any]] = []
    for i in range(args.n_scenarios):
        kind = KINDS[i % len(KINDS)]
        rows.extend(run_scenario(kind, args.seed + i, args.scale, args.time_limit_ms))
    summary = summarize(rows)

    args.out.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "command": f"python optimizer/benchmarks/run.py --seed {args.seed} "
        f"--n-scenarios {args.n_scenarios} --scale {args.scale} "
        f"--time-limit-ms {args.time_limit_ms}",
        "args": {k: str(v) for k, v in vars(args).items()},
        "summary": summary,
        "rows": rows,
    }
    args.out.write_text(json.dumps(payload, indent=2, sort_keys=True), encoding="utf-8")
    csv_path = args.out.with_suffix(".csv")
    with csv_path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=sorted(rows[0])) if rows else None
        if writer:
            writer.writeheader()
            writer.writerows(rows)
    print(json.dumps(summary, indent=2, sort_keys=True))
    print(f"wrote {args.out} and {csv_path}")
    return (
        0
        if summary["per_run"] and all(v["violations"] == 0 for v in summary["per_run"].values())
        else 1
    )


if __name__ == "__main__":
    raise SystemExit(main())
