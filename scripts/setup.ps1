$ErrorActionPreference = "Stop"

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
Set-Location $RepoRoot

Write-Host "==> Checking prerequisites..." -ForegroundColor Cyan

# 1. Git
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "ERROR: git is not installed or not on PATH." -ForegroundColor Red
    Write-Host "Fix: Install Git for Windows from https://git-scm.com/download/win" -ForegroundColor Yellow
    exit 1
}
Write-Host "  [ok] $(git --version)"

# 2. Node 20+
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "ERROR: Node.js 20+ is not installed or not on PATH." -ForegroundColor Red
    Write-Host "Fix: Install Node 20 LTS from https://nodejs.org/ or via nvm-windows ('nvm install 20')." -ForegroundColor Yellow
    exit 1
}
$nodeVersionRaw = (node -v).Trim()
if ($nodeVersionRaw -match '^v(\d+)\.') {
    $nodeMajor = [int]$Matches[1]
} else {
    $nodeMajor = 0
}
if ($nodeMajor -lt 20) {
    Write-Host "ERROR: Node.js $nodeVersionRaw found, but Node 20+ is required." -ForegroundColor Red
    Write-Host "Fix: Upgrade to Node 20 LTS (https://nodejs.org/ or 'nvm install 20 && nvm use 20')." -ForegroundColor Yellow
    exit 1
}
Write-Host "  [ok] node $nodeVersionRaw / npm $(npm -v)"

# 3. Python 3.12
$Python312Exe = $null

function Test-Python312 {
    param([string]$Cmd, [string[]]$ExtraArgs = @())
    try {
        $ver = & $Cmd @ExtraArgs -c "import sys; print(f'{sys.version_info.major}.{sys.version_info.minor}')" 2>$null
        if ($LASTEXITCODE -eq 0 -and $ver -and $ver.Trim() -eq "3.12") {
            $exe = & $Cmd @ExtraArgs -c "import sys; print(sys.executable)" 2>$null
            if ($LASTEXITCODE -eq 0 -and $exe) {
                return $exe.Trim()
            }
        }
    } catch {
        return $null
    }
    return $null
}

if (Get-Command py -ErrorAction SilentlyContinue) {
    $Python312Exe = Test-Python312 -Cmd "py" -ExtraArgs @("-3.12")
}
if (-not $Python312Exe -and (Get-Command python -ErrorAction SilentlyContinue)) {
    $Python312Exe = Test-Python312 -Cmd "python"
}
if (-not $Python312Exe -and (Get-Command python3.12 -ErrorAction SilentlyContinue)) {
    $Python312Exe = Test-Python312 -Cmd "python3.12"
}
if (-not $Python312Exe -and (Get-Command uv -ErrorAction SilentlyContinue)) {
    try {
        $uvFound = & uv python find --managed-python 3.12 2>$null
        if ($LASTEXITCODE -eq 0 -and $uvFound) {
            $Python312Exe = Test-Python312 -Cmd $uvFound.Trim()
        }
    } catch {
        $Python312Exe = $null
    }
}

if (-not $Python312Exe) {
    Write-Host "ERROR: Python 3.12 was not found." -ForegroundColor Red
    Write-Host "Fix: Install Python 3.12 using one of:" -ForegroundColor Yellow
    Write-Host "  - winget install Python.Python.3.12" -ForegroundColor Yellow
    Write-Host "  - uv python install 3.12" -ForegroundColor Yellow
    Write-Host "  - https://www.python.org/downloads/release/python-3129/" -ForegroundColor Yellow
    exit 1
}
Write-Host "  [ok] Python 3.12 ($Python312Exe)"

# 4. Optional AWS & SAM CLIs
if (Get-Command aws -ErrorAction SilentlyContinue) {
    Write-Host "  [ok] aws CLI installed"
} else {
    Write-Host "  [optional] aws CLI not found (only needed for infra/ deployment)" -ForegroundColor DarkYellow
}
if (Get-Command sam -ErrorAction SilentlyContinue) {
    Write-Host "  [ok] sam CLI installed"
} else {
    Write-Host "  [optional] sam CLI not found (only needed for infra/ deployment)" -ForegroundColor DarkYellow
}

# 5. Create .venv if missing
$VenvDir = Join-Path $RepoRoot ".venv"
$VenvPython = Join-Path $VenvDir "Scripts\python.exe"
if (-not (Test-Path $VenvPython)) {
    Write-Host "==> Creating Python 3.12 virtual environment at .venv..." -ForegroundColor Cyan
    & $Python312Exe -m venv $VenvDir
    if ($LASTEXITCODE -ne 0) {
        Write-Host "ERROR: Failed to create .venv with $Python312Exe." -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "==> Reusing existing .venv" -ForegroundColor Cyan
}

# 6. Install Python dev dependencies + editable packages
Write-Host "==> Installing Python dependencies from requirements-dev.txt..." -ForegroundColor Cyan
& $VenvPython -m pip install --upgrade pip
if ($LASTEXITCODE -ne 0) { exit 1 }
& $VenvPython -m pip install -r (Join-Path $RepoRoot "requirements-dev.txt")
if ($LASTEXITCODE -ne 0) { exit 1 }

# 7. Install frontend dependencies
$FrontendDir = Join-Path $RepoRoot "frontend"
$LockfilePath = Join-Path $FrontendDir "package-lock.json"
Push-Location $FrontendDir
try {
    if (Test-Path $LockfilePath) {
        Write-Host "==> Installing frontend dependencies (npm ci)..." -ForegroundColor Cyan
        npm ci
    } else {
        Write-Host "==> Generating lockfile and installing frontend dependencies (npm install)..." -ForegroundColor Cyan
        npm install
    }
    if ($LASTEXITCODE -ne 0) { exit 1 }
} finally {
    Pop-Location
}

# 8. Install pre-commit hooks
$PreCommitExe = Join-Path $VenvDir "Scripts\pre-commit.exe"
Write-Host "==> Installing pre-commit git hooks..." -ForegroundColor Cyan
& $PreCommitExe install
if ($LASTEXITCODE -ne 0) { exit 1 }

# 9. Copy .env.example -> .env if missing
$EnvFile = Join-Path $RepoRoot ".env"
$EnvExample = Join-Path $RepoRoot ".env.example"
if (-not (Test-Path $EnvFile)) {
    Copy-Item $EnvExample $EnvFile
    Write-Host "==> Created .env from .env.example" -ForegroundColor Cyan
} else {
    Write-Host "==> Keeping existing .env" -ForegroundColor Cyan
}

# 10. Run checks
Write-Host "==> Running verification checks..." -ForegroundColor Cyan
& (Join-Path $PSScriptRoot "check.ps1")
if ($LASTEXITCODE -ne 0) { exit 1 }

Write-Host ""
Write-Host ([char]0x2705 + " Ready! Next commands:") -ForegroundColor Green
Write-Host "  Start mock API + frontend : powershell -ExecutionPolicy Bypass -File scripts/dev.ps1"
Write-Host "  Run all lint & tests      : powershell -ExecutionPolicy Bypass -File scripts/check.ps1"
Write-Host "  Run Playwright E2E        : cd frontend; npx playwright test"
