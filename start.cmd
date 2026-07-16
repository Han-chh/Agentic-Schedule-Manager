@echo off
chcp 65001 >nul
setlocal

cd /d "%~dp0"

echo Detected system: win

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed or not in PATH. Install Node.js 24+ first.
  goto :startup_failed
)

where npm >nul 2>nul
if errorlevel 1 (
  echo npm is not installed or not in PATH. Install npm 11+ first.
  goto :startup_failed
)

for /f "usebackq delims=" %%v in (`node -p "Number(process.versions.node.split('.')[0])"`) do set NODE_MAJOR=%%v
for /f "tokens=1 delims=." %%v in ('npm -v') do set NPM_MAJOR=%%v

if %NODE_MAJOR% LSS 24 (
  for /f "usebackq delims=" %%v in (`node -v`) do set NODE_VERSION=%%v
  echo Node.js 24+ is required. Current version: %NODE_VERSION%
  goto :startup_failed
)

if %NPM_MAJOR% LSS 11 (
  for /f "tokens=*" %%v in ('npm -v') do set NPM_VERSION=%%v
  echo npm 11+ is required. Current version: %NPM_VERSION%
  goto :startup_failed
)

if exist .env (
  for /f "usebackq tokens=1,* delims==" %%a in (".env") do (
    if "%%a"=="APP_PORT" if not defined APP_PORT set APP_PORT=%%b
    if "%%a"=="WEB_PORT" if not defined WEB_PORT set WEB_PORT=%%b
  )
)

if not defined WEB_PORT set WEB_PORT=5173
if not defined APP_PORT set APP_PORT=3001

set DEPENDENCIES_READY=1
if not exist "node_modules\.bin\concurrently.cmd" set DEPENDENCIES_READY=0
if not exist "node_modules\.bin\vite.cmd" set DEPENDENCIES_READY=0

if "%DEPENDENCIES_READY%"=="1" (
  echo Project dependencies already installed.
) else (
  echo Windows command shims are missing or project dependencies are incomplete.
  echo Installing project dependencies...
  if exist package-lock.json (
    call npm ci --ignore-scripts
  ) else (
    call npm install --ignore-scripts
  )
  if errorlevel 1 goto :startup_failed
)

if not exist "node_modules\.bin\concurrently.cmd" (
  echo concurrently.cmd is still missing after dependency installation.
  goto :startup_failed
)

if not exist "node_modules\.bin\vite.cmd" (
  echo vite.cmd is still missing after dependency installation.
  goto :startup_failed
)

echo Starting Agentic Schedule Manager...
echo Web: http://127.0.0.1:%WEB_PORT%
echo API: http://127.0.0.1:%APP_PORT%
call npm run dev
if errorlevel 1 goto :startup_failed
exit /b 0

:startup_failed
echo.
echo Startup failed. Review the error above before closing this window.
pause
exit /b 1
