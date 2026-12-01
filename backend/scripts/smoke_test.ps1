<#
.SYNOPSIS
    Boots the Spentra API on a throwaway SQLite database and exercises every
    endpoint, writing the JSON responses to `scripts/smoke_output/`.

.DESCRIPTION
    Handy for verifying the backend without PostgreSQL running. The server is
    started in the background, polled until healthy, then stopped again.

.EXAMPLE
    powershell -NoProfile -ExecutionPolicy Bypass -File scripts\smoke_test.ps1
#>
param(
    [int]$Port = 8010,
    [string]$DatabaseUrl = 'sqlite:///./smoke.db'
)

$ErrorActionPreference = 'Stop'

$backendRoot = Split-Path -Parent $PSScriptRoot
$python = Join-Path $backendRoot '.venv\Scripts\python.exe'
$outputDir = Join-Path $PSScriptRoot 'smoke_output'

New-Item -ItemType Directory -Force -Path $outputDir | Out-Null
Remove-Item -Force (Join-Path $backendRoot 'smoke.db') -ErrorAction SilentlyContinue

Push-Location $backendRoot

$env:DATABASE_URL = $DatabaseUrl
$env:SEED_DEMO_DATA = 'true'
$env:APP_TIMEZONE = 'Asia/Kolkata'

$server = Start-Process -FilePath $python `
    -ArgumentList '-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', $Port `
    -PassThru `
    -RedirectStandardOutput (Join-Path $outputDir 'uvicorn.out.log') `
    -RedirectStandardError (Join-Path $outputDir 'uvicorn.err.log')

function Invoke-Api {
    param(
        [Parameter(Mandatory = $true)][string]$Name,
        [Parameter(Mandatory = $true)][string]$Path,
        [string]$Method = 'GET',
        $Body
    )

    $uri = "http://127.0.0.1:$Port$Path"
    $params = @{
        Uri             = $uri
        Method          = $Method
        UseBasicParsing = $true
        ContentType     = 'application/json'
    }
    if ($null -ne $Body) {
        $params.Body = ($Body | ConvertTo-Json -Depth 6 -Compress)
    }

    try {
        $response = Invoke-WebRequest @params
        $response.Content | Out-File -Encoding utf8 (Join-Path $outputDir "$Name.json")
        Write-Host ("[OK ] {0,-5} {1}" -f $Method, $Path)
        return $response.Content | ConvertFrom-Json
    }
    catch {
        Write-Host ("[ERR] {0,-5} {1} -> {2}" -f $Method, $Path, $_.Exception.Message)
        return $null
    }
}

try {
    $ready = $false
    for ($attempt = 0; $attempt -lt 40; $attempt++) {
        Start-Sleep -Milliseconds 700
        try {
            Invoke-WebRequest -Uri "http://127.0.0.1:$Port/api/health" -UseBasicParsing | Out-Null
            $ready = $true
            break
        }
        catch {
            # server still starting up
        }
    }

    if (-not $ready) {
        throw "Spentra API did not become ready - see scripts\smoke_output\uvicorn.err.log"
    }

    Invoke-Api -Name 'health'              -Path '/api/health' | Out-Null
    Invoke-Api -Name 'user_me'             -Path '/api/users/me' | Out-Null
    Invoke-Api -Name 'settings'            -Path '/api/users/me/settings' | Out-Null
    Invoke-Api -Name 'dashboard'           -Path '/api/stats/dashboard' | Out-Null
    Invoke-Api -Name 'budget_daily'        -Path '/api/budget/daily' | Out-Null
    Invoke-Api -Name 'transactions'        -Path '/api/transactions' | Out-Null
    Invoke-Api -Name 'transactions_search' -Path '/api/transactions?q=swiggy' | Out-Null
    Invoke-Api -Name 'categories'          -Path '/api/transactions/categories' | Out-Null
    Invoke-Api -Name 'salary_update' -Method 'POST' -Path '/api/users/salary' `
        -Body @{ monthly_salary = 32000 } | Out-Null
    Invoke-Api -Name 'transaction_create' -Method 'POST' -Path '/api/transactions' `
        -Body @{ title = 'Smoke Test Coffee'; amount = 120; category = 'Food'; type = 'expense' } | Out-Null
    Invoke-Api -Name 'settings_update' -Method 'PUT' -Path '/api/users/me/settings' `
        -Body @{ morning_alert_enabled = $false } | Out-Null
    Invoke-Api -Name 'budget_after'        -Path '/api/budget/daily' | Out-Null
    Invoke-Api -Name 'dashboard_after'     -Path '/api/stats/dashboard' | Out-Null

    'SMOKE_OK' | Out-File -Encoding utf8 (Join-Path $outputDir 'status.txt')
    Write-Host 'SMOKE_OK'
}
finally {
    if ($server -and -not $server.HasExited) {
        Stop-Process -Id $server.Id -Force
    }
    Pop-Location
}
