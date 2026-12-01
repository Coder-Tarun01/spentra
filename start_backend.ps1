<#
.SYNOPSIS
    Starts the Spentra FastAPI backend locally using native Windows PostgreSQL and local Python venv.
#>

$ErrorActionPreference = 'Continue'
$rootDir = $PSScriptRoot
if (-not $rootDir) { $rootDir = (Get-Location).Path }

Write-Host "=================================================" -ForegroundColor Cyan
Write-Host "  Spentra 💸 - Local Backend Server Launcher" -ForegroundColor Cyan
Write-Host "=================================================" -ForegroundColor Cyan

# 1. Ensure Local PostgreSQL Windows Service is running
Write-Host "`n[1/2] Checking local PostgreSQL service..." -ForegroundColor Yellow
$pgService = Get-Service -Name "postgresql*" -ErrorAction SilentlyContinue | Select-Object -First 1
if ($pgService) {
    if ($pgService.Status -ne "Running") {
        Write-Host "Starting Windows service ($($pgService.Name))..." -ForegroundColor Cyan
        Start-Service $pgService.Name -ErrorAction SilentlyContinue
    }
    Write-Host "[✓] Local PostgreSQL service ($($pgService.Name)) is Running." -ForegroundColor Green
} else {
    Write-Host "[!] Note: Ensure local PostgreSQL is running on port 5432." -ForegroundColor DarkGray
}

# 2. Start FastAPI Backend on port 8000
Write-Host "`n[2/2] Starting FastAPI backend on http://0.0.0.0:8000..." -ForegroundColor Yellow
$backendDir = Join-Path $rootDir "backend"
$pythonExe = Join-Path $backendDir ".venv\Scripts\python.exe"

if (-not (Test-Path $pythonExe)) {
    $pythonExe = "python"
}

Write-Host "Interactive Swagger Docs: http://localhost:8000/docs" -ForegroundColor Cyan
Write-Host "Press Ctrl+C to stop the server.`n" -ForegroundColor DarkGray

Push-Location $backendDir
& $pythonExe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
Pop-Location

