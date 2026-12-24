@echo off
title IntervIQ AI Launcher
echo Starting IntervIQ AI Backend and Frontend...

start "IntervIQ AI - Backend (Port 5000)" cmd /k "cd /d ""%~dp0backend"" && npm.cmd run dev"
timeout /t 2 /nobreak >nul
start "IntervIQ AI - Frontend (Port 5173)" cmd /k "cd /d ""%~dp0frontend"" && npm.cmd run dev"
timeout /t 3 /nobreak >nul

start http://localhost:5173
echo Both servers started! Close the two opened terminal windows to stop them.
