@echo off
setlocal
set "ROOT=%~dp0"
set "EXE=%ROOT%src-tauri\target\release\panda-studio.exe"
if not exist "%EXE%" (
  echo [Panda Studio] Building native Tauri 2 + Rust binary...
  cargo build --release --manifest-path "%ROOT%src-tauri\Cargo.toml"
  if errorlevel 1 exit /b 1
)
set "PANDA_WEBUI_DIR=%ROOT%webui"
start "" "%EXE%"
