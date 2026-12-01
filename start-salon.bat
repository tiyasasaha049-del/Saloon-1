@echo off
echo ====================================================================
echo   AURA Haute Coiffure - Full-Stack Salon System Launch
echo   Backend: Python (Flask) / Node Real-Time Sync (Port 5000)
echo   Database: MySQL (aura_salon_db) with Auto-Failover
echo   Frontend: React + Vite (Port 5173)
echo ====================================================================
echo.

:: 0. Free port 5000 if an older backend instance is still listening
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":5000 " ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>nul

:: 1. Launch Backend Server (Python Flask if available, else Node.js Sync Engine)
where python >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo [1/2] Starting Python Flask + MySQL Backend on http://localhost:5000...
    start "AURA Python Backend" /B python backend\app.py
) else (
    echo [1/2] Starting Real-Time Node Backend on http://localhost:5000...
    start "AURA Backend Server" /B node sync-server.js
)

:: 2. Launch Frontend Dev Server
echo [2/2] Starting AURA Frontend on http://localhost:5173...
cd frontend
start http://localhost:5173/#/admin
npm run dev
pause
