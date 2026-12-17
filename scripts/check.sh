#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

if [ ! -x "$REPO_ROOT/.venv/bin/pytest" ]; then
  echo "ERROR: .venv not initialized. Run ./scripts/setup.sh first." >&2
  exit 1
fi

echo "==> Python: ruff check"
"$REPO_ROOT/.venv/bin/ruff" check .

echo "==> Python: ruff format --check"
"$REPO_ROOT/.venv/bin/ruff" format --check .

echo "==> Python: mypy"
"$REPO_ROOT/.venv/bin/mypy"

echo "==> Python: pytest"
"$REPO_ROOT/.venv/bin/pytest"

echo "==> Frontend: eslint"
npm --prefix "$REPO_ROOT/frontend" run lint

echo "==> Frontend: prettier --check"
npm --prefix "$REPO_ROOT/frontend" run format:check

echo "==> Frontend: typecheck"
npm --prefix "$REPO_ROOT/frontend" run typecheck

echo "==> Frontend: vitest"
npm --prefix "$REPO_ROOT/frontend" run test

echo "==> Frontend: build"
npm --prefix "$REPO_ROOT/frontend" run build

echo "All checks passed."
