param(
    [Parameter(Mandatory = $true)]
    [ValidateNotNullOrEmpty()]
    [string]$BaseUrl
)

$ErrorActionPreference = 'Stop'
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Python = Join-Path $RepoRoot '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $Python -PathType Leaf)) {
    throw 'The project Python environment is missing. Run scripts/setup.ps1 first.'
}

$PreviousBaseUrl = $env:WINTERLINK_API_BASE_URL
Push-Location -LiteralPath $RepoRoot
try {
    $env:WINTERLINK_API_BASE_URL = $BaseUrl
    & $Python -m pytest backend/tests/integration/test_api_boundary.py -q
    $SmokeExitCode = $LASTEXITCODE
} finally {
    $env:WINTERLINK_API_BASE_URL = $PreviousBaseUrl
    Pop-Location
}
exit $SmokeExitCode
