#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VENV_PYTHON="$REPO_ROOT/.venv/bin/python"

if [ ! -x "$VENV_PYTHON" ]; then
  echo "ERROR: .venv not found. Run ./scripts/setup.sh first." >&2
  exit 1
fi

echo "==> Starting mock API server on http://127.0.0.1:8000..."
"$VENV_PYTHON" -m sheltergraph_backend.mock_server --host 127.0.0.1 --port 8000 &
MOCK_PID=$!

cleanup() {
  if kill -0 "$MOCK_PID" >/dev/null 2>&1; then
    echo "==> Stopping mock API server (PID $MOCK_PID)..."
    kill "$MOCK_PID" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT INT TERM

echo "==> Starting Vite frontend dev server on http://127.0.0.1:5173..."
npm --prefix "$REPO_ROOT/frontend" run dev
