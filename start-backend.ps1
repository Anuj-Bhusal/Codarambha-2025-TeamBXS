param(
    [string]$ProjectRoot = $env:PROJECT_ROOT
)

# Portable backend starter
Write-Host "Starting Backend Server..." -ForegroundColor Green

# Determine project root: prefer passed-in PROJECT_ROOT, otherwise script folder
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
    $ProjectRoot = $ScriptDir
}

$BackendDir = Join-Path $ProjectRoot 'backend'
Write-Host "Project root: $ProjectRoot" -ForegroundColor Cyan
Write-Host "Backend dir: $BackendDir" -ForegroundColor Cyan

if (-not (Test-Path $BackendDir)) {
    Write-Error "Backend directory not found: $BackendDir"
    exit 1
}

Set-Location -Path $BackendDir

# Ensure Python is available
try {
    & python --version > $null 2>&1
} catch {
    Write-Error "Python is not available in PATH. Please install Python 3.8+ or set PROJECT_ROOT accordingly."
    exit 1
}

# Virtual environment directory (relative to backend)
$venvDir = Join-Path $BackendDir 'venv'
if (-not (Test-Path $venvDir)) {
    Write-Host "Creating virtual environment at $venvDir ..." -ForegroundColor Yellow
    & python -m venv $venvDir
}

# Activate virtual environment if activation script exists
$activateScript = Join-Path $venvDir 'Scripts\Activate.ps1'
if (Test-Path $activateScript) {
    Write-Host "Activating virtual environment..." -ForegroundColor Yellow
    & $activateScript
} else {
    Write-Host "Activation script not found; will use venv python executable directly" -ForegroundColor Yellow
}

# Install dependencies using the venv's python to avoid global pip
$venvPython = Join-Path $venvDir 'Scripts\python.exe'
if (-not (Test-Path $venvPython)) { $venvPython = 'python' }

Write-Host "Installing dependencies (this may take a while)..." -ForegroundColor Yellow
& $venvPython -m pip install --upgrade pip
& $venvPython -m pip install -r requirements.txt

Write-Host ""
Write-Host "Starting FastAPI server on http://localhost:8000" -ForegroundColor Green
Write-Host "API Documentation: http://localhost:8000/docs" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press Ctrl+C to stop the server" -ForegroundColor Yellow
Write-Host ""

# Start uvicorn using the venv python to ensure the right environment
try {
    & $venvPython -m uvicorn main:app --reload
} catch {
    $msg = "Failed to start uvicorn via venv python. You may start the server manually: {0} -m uvicorn main:app --reload" -f $venvPython
    Write-Error $msg
    exit 1
}
