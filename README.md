# Panda Studio (Tauri 2 + Rust)

Panda Studio is a local-first AI workspace built with Tauri 2 and Rust. It uses WebView2 with low-memory settings and features a macOS Sequoia-inspired interface, the Sakura theme, and a Pixel Panda companion. Panda Voice & Preview supports free Edge Neural voices and Gemini 2.5 Flash TTS.

## Quick start

### Requirements

- Windows 10 or 11 with WebView2 installed
- Node.js 20 or later
- Rust with Cargo to build the executable

### Build and launch

```powershell
git clone https://github.com/leverisxvn/panda-studio.git
cd panda-studio
npm run setup
npm run build
```

Open `Panda Studio.exe` or double-click `run-panda.cmd`.

## Project structure

- `src-tauri/` contains the Rust and Tauri 2 app shell, including WebView2 memory settings, system tray controls, the Node.js backend supervisor, and the IPC bridge.
- `webui/` contains the interface and backend server. Theme files, Sakura, Pixel Panda, and Panda Voice live in `webui/dist/client/panda-core/`.
- `run-panda.cmd` installs missing dependencies in `webui/node_modules` and builds `Panda Studio.exe` if the executable is missing.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl + Shift + P` | Open the Panda Studio control panel for themes, Sakura, Pixel Panda, low-memory mode, and voice settings. |
| `Ctrl + Shift + R` | Reload the interface. |
