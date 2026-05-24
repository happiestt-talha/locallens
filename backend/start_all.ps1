# =============================================================
# LocalLens Backend - Start All Services
# =============================================================
# Launches Uvicorn, Celery Worker, and Celery Beat in separate
# terminal windows with the venv auto-activated.
# 
# Usage: Right-click -> "Run with PowerShell"
#   or:  powershell -ExecutionPolicy Bypass -File start_all.ps1
# =============================================================

$backendDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$venvActivate = Join-Path $backendDir "venv\Scripts\Activate.ps1"
$port = 8000

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  LocalLens Backend Launcher" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Verify venv exists
if (-not (Test-Path $venvActivate)) {
    Write-Host "[ERROR] Virtual environment not found at: $venvActivate" -ForegroundColor Red
    Write-Host "  Run: python -m venv venv" -ForegroundColor Yellow
    pause
    exit 1
}

Write-Host "[1/3] Starting Uvicorn (port $port)..." -ForegroundColor Green
Start-Process powershell -ArgumentList @(
    "-NoExit", "-Command",
    "Set-Location '$backendDir'; & '$venvActivate'; `$Host.UI.RawUI.WindowTitle = 'LocalLens - Uvicorn'; Write-Host '--- Uvicorn Server ---' -ForegroundColor Green; uvicorn app.main:app --host 0.0.0.0 --port $port --reload"
)

Start-Sleep -Milliseconds 500

Write-Host "[2/3] Starting Celery Worker..." -ForegroundColor Green
Start-Process powershell -ArgumentList @(
    "-NoExit", "-Command",
    "Set-Location '$backendDir'; & '$venvActivate'; `$Host.UI.RawUI.WindowTitle = 'LocalLens - Celery Worker'; Write-Host '--- Celery Worker ---' -ForegroundColor Yellow; celery -A app.workers.celery_app worker --loglevel=info --pool=solo"
)

Start-Sleep -Milliseconds 500

Write-Host "[3/3] Starting Celery Beat..." -ForegroundColor Green
Start-Process powershell -ArgumentList @(
    "-NoExit", "-Command",
    "Set-Location '$backendDir'; & '$venvActivate'; `$Host.UI.RawUI.WindowTitle = 'LocalLens - Celery Beat'; Write-Host '--- Celery Beat ---' -ForegroundColor Magenta; celery -A app.workers.celery_app beat --loglevel=info"
)

Write-Host ""
Write-Host "All 3 services launched!" -ForegroundColor Cyan
Write-Host "  - Uvicorn:       http://localhost:$port" -ForegroundColor White
Write-Host "  - Celery Worker:  (check its terminal)" -ForegroundColor White
Write-Host "  - Celery Beat:    (check its terminal)" -ForegroundColor White
Write-Host ""
Write-Host "Close this window anytime - the services run independently." -ForegroundColor DarkGray
Write-Host ""
Start-Sleep -Seconds 3
