# Contributing to ShelterGraphWinter

## Branch Naming
- `feat/<area>-<short-desc>` (e.g. `feat/optimizer-cpsat-placement`)
- `fix/<area>-<short-desc>` (e.g. `fix/backend-version-conflict`)
- `chore/<short-desc>` (e.g. `chore/scaffold`)

## Commit Style
Use Conventional Commits so individual ownership and milestones stay clear:
- `feat(optimizer): ...`
- `feat(backend): ...`
- `feat(app): ...`
- `fix(infra): ...`
- `test(e2e): ...`
- `chore: ...`

## Pull Request Flow
1. Pull latest `main` and re-run `scripts/setup.ps1` (or `make setup`) if dependencies or contracts changed.
2. Keep changes scoped to your subsystem; changes to `contracts/` require review from all three teammates.
3. Run all checks before opening a PR (`scripts/check.ps1` or `make check`).
4. Fill out `.github/pull_request_template.md` and wait for CI + CODEOWNERS approval.

## Running Checks & Tests
- **Windows:**
  ```powershell
  powershell -ExecutionPolicy Bypass -File scripts/check.ps1
  ```
- **macOS / Linux:**
  ```bash
  make check
  # or: ./scripts/check.sh
  ```
- **Run Expo mobile app dev server (after starting mock API or `scripts/dev.ps1`):**
  ```bash
  cd app
  npx expo start
  ```
