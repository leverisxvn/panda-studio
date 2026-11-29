# Panda Studio

Local-first AI workspace & coding environment with Apple macOS Sequoia design language, optical glass surfaces, state-driven Pixel Panda companions (**Pao & Mochi**), and GPU-accelerated shader accents.

## Features

- **4 Panda Palettes**: `Bamboo Ink`, `Midnight`, `Jade Mist`, `Warm Paper`
- **5 Accent Tones**: `Bamboo`, `Ink Mono`, `Sakura`, `Amber`, `Glacier` (synced across UI, active partner cards, specular rim, caret, and mascot particles)
- **State-Driven Pixel Panda Rig (`panda-core/panda-mascot.js`)**:
  - `idle`: blinks, tracks cursor glances, munches bamboo / sakura branches
  - `typing`: keystroke-synced paw taps
  - `thinking`: glowing visor + pixel laptop coding with cheering lantern
  - `happy`: celebratory hop + hearts & leaves (click to pet, double-click for treats)
  - `sleepy`: curled loaf nap with floating `zZz` after idle timeout
- **Reasoning Effort 28px Capsule VFX**: Cellular thermal `Jade Flame`, `Fire`, and React Bits WebGL2 GLSL 300 es `Lightning`
- **Apple Fluid Motion & Caret**: Spring popovers/sheets, concentric radii, zero-lag exponential-glide smooth caret (~35ms)
- **Window Controls**: Toggleable `macOS Traffic Lights` or native `Windows` controls with DWM dark-border compatibility for rounded-corner compositors

## Shortcuts

- `Ctrl+Shift+P` — Open Panda Studio Appearance & Motion Sheet
- `Ctrl+Shift+R` — Hot-reload UI

## Structure

- `panda-core/` — Standalone Panda theme CSS, Pixel Panda mascot engine, Specular Rim, WebGL2 Lightning shader, SVG icon, and runtime controller
- `webui/dist/client/` — Web frontend entrypoint & compiled assets
- `webui/dist/server/` — Local backend runtime & OpenAPI schema
- `build/` — Desktop squircle icons (`icon.ico`, `icon.png`, `trayWindows.png`)
- `scripts/` — Icon & packaging patch utilities
