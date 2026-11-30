@echo off
setlocal
set "ROOT=%~dp0"
if not exist "%ROOT%webui\node_modules" (
  if exist "%ROOT%webui\package.json" (
    echo [Panda Studio] Installing Web UI dependencies...
    call npm install --prefix "%ROOT%webui" --omit=dev
    if errorlevel 1 exit /b 1
  )
)
set "EXE=%ROOT%Panda Studio.exe"
if not exist "%EXE%" (
  if exist "%ROOT%src-tauri\target\release\panda-studio.exe" (
    copy /Y "%ROOT%src-tauri\target\release\panda-studio.exe" "%EXE%" >nul
  ) else (
    echo [Panda Studio] Building native Tauri 2 + Rust binary...
    cargo build --release --manifest-path "%ROOT%src-tauri\Cargo.toml"
    if errorlevel 1 exit /b 1
    copy /Y "%ROOT%src-tauri\target\release\panda-studio.exe" "%EXE%" >nul
  )
)
set "PANDA_WEBUI_DIR=%ROOT%webui"
start "" "%EXE%"
