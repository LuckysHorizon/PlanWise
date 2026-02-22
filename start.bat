@echo off
title PlanWise Dev Launcher
color 0B

echo ========================================
echo   PlanWise AI Agent - Dev Launcher
echo ========================================
echo.

echo [1/2] Starting Backend (http://localhost:8000)...
start "PlanWise Backend" cmd /k "cd /d "%~dp0backend" && venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000"

timeout /t 2 /nobreak >nul

echo [2/2] Starting Frontend (http://localhost:5173)...
start "PlanWise Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo ========================================
echo   Both servers starting!
echo.
echo   Frontend : http://localhost:5173
echo   Backend  : http://localhost:8000
echo   API Docs : http://localhost:8000/docs
echo ========================================
echo.

timeout /t 4 /nobreak >nul
start "" "http://localhost:5173"

echo Press any key to exit this window...
pause >nul
