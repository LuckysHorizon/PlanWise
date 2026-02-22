# PlanWise Dev Launcher
# Starts both Frontend (port 5173) and Backend (port 8000) in separate windows

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  PlanWise AI Agent - Dev Launcher" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Kill any existing processes on ports 8000 and 5173
Write-Host "[1/3] Cleaning up old processes..." -ForegroundColor Yellow
$ports = @(8000, 5173)
foreach ($port in $ports) {
    $pids = netstat -ano | Select-String ":$port " | ForEach-Object {
        ($_.ToString().Trim() -split '\s+')[-1]
    } | Sort-Object -Unique
    foreach ($procId in $pids) {
        if ($procId -match '^\d+$' -and $procId -ne '0') {
            Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
        }
    }
}
Start-Sleep -Seconds 1
Write-Host "[1/3] Done." -ForegroundColor Green

# Start Backend
Write-Host "[2/3] Starting Backend on http://localhost:8000 ..." -ForegroundColor Yellow
$backendPath = Join-Path $PSScriptRoot "backend"
$backendProcess = Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$backendPath'; Write-Host 'Backend starting...' -ForegroundColor Green; .\venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000"
) -PassThru
Write-Host "[2/3] Backend process started (PID: $($backendProcess.Id))" -ForegroundColor Green

Start-Sleep -Seconds 2

# Start Frontend
Write-Host "[3/3] Starting Frontend on http://localhost:5173 ..." -ForegroundColor Yellow
$frontendPath = Join-Path $PSScriptRoot "frontend"
$frontendProcess = Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "cd '$frontendPath'; Write-Host 'Frontend starting...' -ForegroundColor Cyan; npm run dev"
) -PassThru
Write-Host "[3/3] Frontend process started (PID: $($frontendProcess.Id))" -ForegroundColor Green

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Both servers are starting!" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Frontend : http://localhost:5173" -ForegroundColor White
Write-Host "  Backend  : http://localhost:8000" -ForegroundColor White
Write-Host "  API Docs : http://localhost:8000/docs" -ForegroundColor White
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press any key to open the app in your browser..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
Start-Process "http://localhost:5173"
