$ErrorActionPreference = "Stop"

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$VenvPython = Join-Path $RepoRoot ".venv\Scripts\python.exe"

if (-not (Test-Path $VenvPython)) {
    Write-Host "ERROR: .venv not found. Run scripts/setup.ps1 first." -ForegroundColor Red
    exit 1
}

Write-Host "==> Starting mock API server on http://127.0.0.1:8000..." -ForegroundColor Cyan
$MockProc = Start-Process -FilePath $VenvPython `
    -ArgumentList "-m", "sheltergraph_backend.mock_server", "--host", "127.0.0.1", "--port", "8000" `
    -WorkingDirectory $RepoRoot `
    -NoNewWindow `
    -PassThru

try {
    Write-Host "==> Starting Vite frontend dev server on http://127.0.0.1:5173..." -ForegroundColor Cyan
    Push-Location (Join-Path $RepoRoot "frontend")
    try {
        npm run dev
    } finally {
        Pop-Location
    }
} finally {
    if ($MockProc -and -not $MockProc.HasExited) {
        Write-Host "==> Stopping mock API server (PID $($MockProc.Id))..." -ForegroundColor Yellow
        Stop-Process -Id $MockProc.Id -Force -ErrorAction SilentlyContinue
    }
}
