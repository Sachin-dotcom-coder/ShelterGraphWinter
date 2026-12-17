#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

echo "==> Checking prerequisites..."

# 1. Git
if ! command -v git >/dev/null 2>&1; then
  echo "ERROR: git is not installed. Install git and retry." >&2
  exit 1
fi
echo "  [ok] $(git --version)"

# 2. Node 20+
if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: Node.js 20+ is not installed." >&2
  echo "Fix: Install Node 20 LTS via nvm ('nvm install 20') or https://nodejs.org/" >&2
  exit 1
fi
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "ERROR: Node.js $(node -v) found, but Node 20+ is required." >&2
  echo "Fix: Upgrade to Node 20 LTS ('nvm install 20 && nvm use 20')." >&2
  exit 1
fi
echo "  [ok] node $(node -v) / npm $(npm -v)"

# 3. Python 3.12
PYTHON_BIN=""
for candidate in python3.12 python3 python; do
  if command -v "$candidate" >/dev/null 2>&1; then
    ver="$("$candidate" -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}")' 2>/dev/null || true)"
    if [ "$ver" = "3.12" ]; then
      PYTHON_BIN="$candidate"
      break
    fi
  fi
done
if [ -z "$PYTHON_BIN" ] && command -v uv >/dev/null 2>&1; then
  uv_py="$(uv python find --managed-python 3.12 2>/dev/null || true)"
  if [ -n "$uv_py" ]; then
    PYTHON_BIN="$uv_py"
  fi
fi
if [ -z "$PYTHON_BIN" ]; then
  echo "ERROR: Python 3.12 was not found." >&2
  echo "Fix: Install Python 3.12 via pyenv ('pyenv install 3.12'), uv ('uv python install 3.12'), or Homebrew/apt." >&2
  exit 1
fi
echo "  [ok] Python 3.12 ($PYTHON_BIN)"

# 4. Optional AWS & SAM CLIs
if command -v aws >/dev/null 2>&1; then
  echo "  [ok] aws CLI installed"
else
  echo "  [optional] aws CLI not found (only needed for infra/ deployment)"
fi
if command -v sam >/dev/null 2>&1; then
  echo "  [ok] sam CLI installed"
else
  echo "  [optional] sam CLI not found (only needed for infra/ deployment)"
fi

# 5. Create .venv if missing
if [ ! -x "$REPO_ROOT/.venv/bin/python" ]; then
  echo "==> Creating Python 3.12 virtual environment at .venv..."
  "$PYTHON_BIN" -m venv "$REPO_ROOT/.venv"
else
  echo "==> Reusing existing .venv"
fi

# 6. Install Python deps
echo "==> Installing Python dependencies from requirements-dev.txt..."
"$REPO_ROOT/.venv/bin/python" -m pip install --upgrade pip
"$REPO_ROOT/.venv/bin/python" -m pip install -r "$REPO_ROOT/requirements-dev.txt"

# 7. Install frontend dependencies
if [ -f "$REPO_ROOT/frontend/package-lock.json" ]; then
  echo "==> Installing frontend dependencies (npm ci)..."
  npm --prefix "$REPO_ROOT/frontend" ci
else
  echo "==> Generating lockfile and installing frontend dependencies (npm install)..."
  npm --prefix "$REPO_ROOT/frontend" install
fi

# 8. Install pre-commit hooks
echo "==> Installing pre-commit git hooks..."
"$REPO_ROOT/.venv/bin/pre-commit" install

# 9. Copy .env.example -> .env if missing
if [ ! -f "$REPO_ROOT/.env" ]; then
  cp "$REPO_ROOT/.env.example" "$REPO_ROOT/.env"
  echo "==> Created .env from .env.example"
else
  echo "==> Keeping existing .env"
fi

# 10. Run checks
echo "==> Running verification checks..."
"$REPO_ROOT/scripts/check.sh"

echo ""
echo "✅ Ready! Next commands:"
echo "  Start mock API + frontend : ./scripts/dev.sh (or: make dev)"
echo "  Run all lint & tests      : ./scripts/check.sh (or: make check)"
echo "  Run Playwright E2E        : cd frontend && npx playwright test"
