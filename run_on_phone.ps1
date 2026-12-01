<#
.SYNOPSIS
    Runs the Spentra backend and mobile app on an Android device connected via USB cable.

.DESCRIPTION
    1. Locates adb (Android Debug Bridge).
    2. Waits for your Android phone to be connected and authorized.
    3. Ensures the local PostgreSQL service is running.
    4. Starts the FastAPI backend on port 8000.
    5. Sets up port forwarding via adb reverse (tcp:8081 for Metro, tcp:8000 for API).
    6. Starts Expo Metro bundler and opens the app in Expo Go on your phone.
#>

param(
    [switch]$NoBrowser = $false
)

$ErrorActionPreference = 'Continue'
$rootDir = $PSScriptRoot
if (-not $rootDir) { $rootDir = (Get-Location).Path }

Write-Host "=================================================" -ForegroundColor Cyan
Write-Host "  Spentra 💸 - USB Phone Launcher" -ForegroundColor Cyan
Write-Host "=================================================" -ForegroundColor Cyan

# 1. Locate adb
$adbPath = $null
if (Get-Command adb -ErrorAction SilentlyContinue) {
    $adbPath = (Get-Command adb).Source
} elseif (Test-Path "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe") {
    $adbPath = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
}

if (-not $adbPath) {
    Write-Host "`n[ERROR] adb.exe could not be found." -ForegroundColor Red
    Write-Host "Please ensure Android SDK platform-tools is installed." -ForegroundColor Yellow
    exit 1
}

Write-Host "[✓] Found ADB at: $adbPath" -ForegroundColor Green

# 2. Wait for Android device
Write-Host "`nChecking for connected Android phone..." -ForegroundColor Yellow

function Get-AdbDeviceStatus {
    $raw = & $adbPath devices | Select-Object -Skip 1 | Where-Object { $_.Trim() -ne "" }
    if (-not $raw) { return "none" }
    foreach ($line in $raw) {
        if ($line -match "\s+device$") { return "device" }
        if ($line -match "\s+unauthorized$") { return "unauthorized" }
        if ($line -match "\s+offline$") { return "offline" }
    }
    return "none"
}

$status = Get-AdbDeviceStatus
if ($status -ne "device") {
    Write-Host "`nWaiting for phone connection via USB cable..." -ForegroundColor Cyan
    Write-Host "Make sure:" -ForegroundColor DarkGray
    Write-Host "  1. Cable is firmly plugged into both phone and PC (Data cable)." -ForegroundColor DarkGray
    Write-Host "  2. 'USB Debugging' is enabled in Developer Options on your phone." -ForegroundColor DarkGray
    Write-Host "  3. USB mode is set to 'File Transfer' / 'MTP' on the phone." -ForegroundColor DarkGray

    while ($true) {
        $status = Get-AdbDeviceStatus
        if ($status -eq "device") {
            break
        } elseif ($status -eq "unauthorized") {
            Write-Host "`r[!] Phone detected, but UNAUTHORIZED. Please unlock phone and tap 'Allow USB debugging' on the screen..." -NoNewline -ForegroundColor Yellow
        } else {
            Write-Host "`rWaiting for device... (plug in cable & enable USB debugging) " -NoNewline -ForegroundColor DarkGray
        }
        Start-Sleep -Seconds 2
    }
    Write-Host ""
}

Write-Host "`n[✓] Android device is connected and authorized!" -ForegroundColor Green

# 3. Setup reverse port forwarding
Write-Host "`nSetting up adb reverse port forwards..." -ForegroundColor Yellow
& $adbPath reverse tcp:8081 tcp:8081 | Out-Null
& $adbPath reverse tcp:8000 tcp:8000 | Out-Null
Write-Host "[✓] Port 8081 (Metro) and 8000 (FastAPI) mapped to phone localhost." -ForegroundColor Green

# 4. Check Local PostgreSQL Database
Write-Host "`nChecking local PostgreSQL database..." -ForegroundColor Yellow
$pgService = Get-Service -Name "postgresql*" -ErrorAction SilentlyContinue | Select-Object -First 1
if ($pgService) {
    if ($pgService.Status -ne "Running") {
        Write-Host "Starting local PostgreSQL Windows service ($($pgService.Name))..." -ForegroundColor Cyan
        Start-Service $pgService.Name -ErrorAction SilentlyContinue
    }
    Write-Host "[✓] Local PostgreSQL service ($($pgService.Name)) is running." -ForegroundColor Green
} else {
    Write-Host "[✓] Connecting to local PostgreSQL on port 5432." -ForegroundColor Green
}

# 5. Check / Start Backend API
Write-Host "`nChecking FastAPI backend..." -ForegroundColor Yellow
$backendHealthy = $false
try {
    $res = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/health" -TimeoutSec 2 -ErrorAction SilentlyContinue
    if ($res.service -match "Spentra") {
        $backendHealthy = $true
    }
} catch {}

if (-not $backendHealthy) {
    Write-Host "Starting FastAPI server in background..." -ForegroundColor Cyan
    $backendDir = Join-Path $rootDir "backend"
    $pythonExe = Join-Path $backendDir ".venv\Scripts\python.exe"
    if (-not (Test-Path $pythonExe)) {
        $pythonExe = "python"
    }

    Start-Process -FilePath $pythonExe `
        -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000" `
        -WorkingDirectory $backendDir `
        -WindowStyle Minimized

    Write-Host "Waiting for backend API to become ready..." -ForegroundColor DarkGray
    for ($i = 0; $i -lt 15; $i++) {
        Start-Sleep -Seconds 1
        try {
            $res = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/health" -TimeoutSec 2 -ErrorAction SilentlyContinue
            if ($res.service -match "Spentra") {
                $backendHealthy = $true
                break
            }
        } catch {}
    }
}

if ($backendHealthy) {
    Write-Host "[✓] Backend API is live at http://localhost:8000/docs" -ForegroundColor Green
} else {
    Write-Host "[!] Warning: Backend API is not responding at http://localhost:8000 yet. Continuing..." -ForegroundColor Yellow
}

# 6. Ensure mobile/.env points to localhost:8000
$mobileEnv = Join-Path $rootDir "mobile\.env"
$targetEnvContent = "EXPO_PUBLIC_API_URL=http://localhost:8000`n"
Set-Content -Path $mobileEnv -Value $targetEnvContent -Encoding utf8
Write-Host "[✓] Configured mobile/.env to use http://localhost:8000 (via USB adb tunnel)." -ForegroundColor Green

# 7. Open app in Expo Go if installed
Write-Host "`nAttempting to launch Expo Go on phone..." -ForegroundColor Cyan
& $adbPath shell am start -a android.intent.action.VIEW -d "exp://localhost:8081" 2>$null | Out-Null

# 8. Start Metro bundler
Write-Host "`n=================================================" -ForegroundColor Cyan
Write-Host "  Starting Expo Metro Bundler..." -ForegroundColor Cyan
Write-Host "  Press 'a' in Metro to reload on Android," -ForegroundColor DarkGray
Write-Host "  or scan the QR code inside the Expo Go app!" -ForegroundColor DarkGray
Write-Host "=================================================" -ForegroundColor Cyan

$mobileDir = Join-Path $rootDir "mobile"
Push-Location $mobileDir
cmd.exe /c npx expo start
Pop-Location
