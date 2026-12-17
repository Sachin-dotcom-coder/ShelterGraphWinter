$ErrorActionPreference = "Stop"

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
Set-Location $RepoRoot

$VenvScripts = Join-Path $RepoRoot ".venv\Scripts"
$RuffExe = Join-Path $VenvScripts "ruff.exe"
$MypyExe = Join-Path $VenvScripts "mypy.exe"
$PytestExe = Join-Path $VenvScripts "pytest.exe"

if (-not (Test-Path $PytestExe)) {
    Write-Host "ERROR: .venv not initialized. Run scripts/setup.ps1 first." -ForegroundColor Red
    exit 1
}

Write-Host "==> Python: ruff check" -ForegroundColor Cyan
& $RuffExe check .
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "==> Python: ruff format --check" -ForegroundColor Cyan
& $RuffExe format --check .
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "==> Python: mypy" -ForegroundColor Cyan
& $MypyExe
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "==> Python: pytest" -ForegroundColor Cyan
& $PytestExe
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Push-Location (Join-Path $RepoRoot "frontend")
try {
    Write-Host "==> Frontend: eslint" -ForegroundColor Cyan
    npm run lint
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    Write-Host "==> Frontend: prettier --check" -ForegroundColor Cyan
    npm run format:check
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    Write-Host "==> Frontend: typecheck" -ForegroundColor Cyan
    npm run typecheck
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    Write-Host "==> Frontend: vitest" -ForegroundColor Cyan
    npm run test
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    Write-Host "==> Frontend: build" -ForegroundColor Cyan
    npm run build
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
    Pop-Location
}

Write-Host "All checks passed." -ForegroundColor Green
