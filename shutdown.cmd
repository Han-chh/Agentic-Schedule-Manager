@echo off
setlocal enabledelayedexpansion

cd /d "%~dp0"

echo Detected system: win

if exist .env (
  for /f "usebackq tokens=1,* delims==" %%a in (".env") do (
    if "%%a"=="APP_PORT" if not defined APP_PORT set APP_PORT=%%b
    if "%%a"=="WEB_PORT" if not defined WEB_PORT set WEB_PORT=%%b
  )
)

if not defined APP_PORT set APP_PORT=3001
if not defined WEB_PORT set WEB_PORT=5173

call :stop_port %APP_PORT%
call :stop_port %WEB_PORT%

echo Shutdown complete.
exit /b 0

:stop_port
set PORT=%~1
set FOUND=

for /f "tokens=5" %%p in ('netstat -ano ^| findstr /r /c:":%PORT% .*LISTENING"') do (
  set FOUND=1
  echo Stopping service on port %PORT%: PID %%p
  taskkill /PID %%p /F >nul 2>nul
)

if not defined FOUND echo No service found on port %PORT%.
exit /b 0
