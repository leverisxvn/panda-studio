@echo off
setlocal
set "ROOT=%~dp0"
set "EXE=%ROOT%panda-native\target\release\panda-native.exe"
if not exist "%EXE%" (
  echo [Panda Studio Native] Building pure Rust binary...
  cargo build --release --manifest-path "%ROOT%panda-native\Cargo.toml"
  if errorlevel 1 exit /b 1
)
set "PANDA_WEBUI_DIR=%ROOT%webui"
start "" "%EXE%"
