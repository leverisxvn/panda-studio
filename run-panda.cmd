@echo off
setlocal
cd /d "%~dp0"
set "HERMES_WEB_UI_DIR=%~dp0webui"

if exist "%~dp0node_modules\.bin\electron.cmd" (
  call "%~dp0node_modules\.bin\electron.cmd" .
  exit /b %ERRORLEVEL%
)

where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
  echo [Panda Studio] Node.js / npm is required to run from source. Install Node.js LTS first.
  pause
  exit /b 1
)

echo [Panda Studio] Installing Electron & runtime dependencies ^(first run only^)...
call npm install
if %ERRORLEVEL% NEQ 0 (
  pause
  exit /b %ERRORLEVEL%
)

call "%~dp0node_modules\.bin\electron.cmd" .
