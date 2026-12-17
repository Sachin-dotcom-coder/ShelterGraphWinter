# ADR-001: Optimization Engine Design

- **Owner:** Sachin
- **Status:** Proposed (Template)
- **Date:** 2026-12-17

## Context
TODO: Summarize the cold-wave shelter placement and rescue team dispatch problem, indivisible family groups, and strict eligibility/capacity constraints.

## Decision
- Use OR-Tools CP-SAT for exact/time-bounded placement optimization (`placement.py`) with a deterministic nearest-eligible greedy baseline (`greedy.py`).
- Decompose dispatch (`dispatch.py`) as a second stage after placement in the MVP.

## Alternatives Considered
- Pure greedy heuristic (fails counterexamples with scarce specialized shelters).
- Min-cost flow (handles unit demand cleanly, cannot directly enforce indivisible family groups without binary constraints).

## Consequences & Limitations
- TODO: Document objective weights, timeout fallback behavior, sequential placement-vs-dispatch suboptimality, and benchmark findings.
