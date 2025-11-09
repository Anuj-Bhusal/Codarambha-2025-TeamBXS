param(
    [string]$ProjectRoot = $env:PROJECT_ROOT
)

Write-Host "Starting Frontend Server..." -ForegroundColor Green

# Determine project root
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
if ([string]::IsNullOrWhiteSpace($ProjectRoot)) { $ProjectRoot = $ScriptDir }

$FrontendDir = Join-Path $ProjectRoot 'frontend'
Write-Host "Project root: $ProjectRoot" -ForegroundColor Cyan
Write-Host "Frontend dir: $FrontendDir" -ForegroundColor Cyan

if (-not (Test-Path $FrontendDir)) {
    Write-Error "Frontend directory not found: $FrontendDir"
    exit 1
}

Set-Location -Path $FrontendDir

# Ensure Node.js is available
try { & node --version > $null 2>&1 } catch { Write-Error "Node.js not found in PATH. Install Node.js (v16+) or set PROJECT_ROOT."; exit 1 }

# Install dependencies if missing
$nodeModulesExists = Test-Path "node_modules"
if (-not $nodeModulesExists) {
    Write-Host "Installing npm packages..." -ForegroundColor Yellow
    npm install
} else {
    Write-Host "Dependencies already installed" -ForegroundColor Green
}

Write-Host ""
Write-Host "Starting React development server on http://localhost:3000" -ForegroundColor Green
Write-Host ""
Write-Host "Press Ctrl+C to stop the server" -ForegroundColor Yellow
Write-Host ""

npm start
