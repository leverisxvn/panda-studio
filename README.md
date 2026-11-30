# Panda Studio (Tauri 2 + Rust)

Workspace AI local-first xây dựng trên **Tauri 2 + Rust** (WebView2 tối ưu Low-RAM), mang giao diện **Apple macOS Sequoia**, theme **Sakura**, mascot **Pixel Panda**, và **Panda Voice & Preview** (Edge Neural miễn phí + Gemini 2.5 Flash TTS).

---

## Cài đặt & Chạy nhanh

### Yêu cầu
- **Windows 10/11** (WebView2 có sẵn)
- **Node.js 20+**
- **Rust (`cargo`)** (để build binary lần đầu)

### Chạy 1 bước
```powershell
git clone https://github.com/leverisxvn/panda-studio.git
cd panda-studio
npm run setup
npm run build
```
Sau đó mở trực tiếp **`Panda Studio.exe`** hoặc double-click **`run-panda.cmd`**.

---

## Cấu trúc gọn nhẹ (Tauri-only)
- `src-tauri/` — Vỏ ứng dụng Rust + Tauri 2 (WebView2 Low-RAM flags, System Tray, Node backend supervisor, IPC bridge).
- `webui/` — Giao diện & backend server (`webui/dist/client/panda-core/` chứa theme, Sakura, Pixel Panda, Panda Voice).
- `run-panda.cmd` — Launcher tự động cài `webui/node_modules` và build `Panda Studio.exe` nếu chưa có.

## Phím tắt nhanh
- `Ctrl + Shift + P` — Bảng điều khiển **Panda Studio** (Theme, Sakura, Pixel Panda, Low-RAM Mode, Voice)
- `Ctrl + Shift + R` — Reload nhanh giao diện
