# Panda Studio

Workspace AI local-first mang ngôn ngữ thiết kế **Apple macOS Sequoia**, kính mờ quang học, hệ thống Pixel Panda (**Pao & Mochi**) tương tác theo trạng thái, và shader gia tốc GPU.

---

## Cài đặt & Chạy (Quick Start)

### Cách 1: Bản Native **Tauri 2 + Rust** (Khuyên dùng — nhẹ RAM, dùng WebView2)
Yêu cầu: **Windows 10/11 (WebView2)**, **Rust (`cargo`)**, **Node.js 20+**.
```powershell
git clone https://github.com/leverisxvn/panda-studio.git
cd panda-studio
npm run tauri:build
```
Hoặc chạy trực tiếp bằng **`run-panda-tauri.cmd`** (tự build bản release `src-tauri/target/release/panda-studio.exe` nếu chưa có và mở app).

### Cách 2: Bản Electron (tạo shortcut Desktop/Start Menu 1-click)
```powershell
git clone https://github.com/leverisxvn/panda-studio.git
cd panda-studio
npm run install-windows
```
Lệnh trên sẽ:
1. Tải Electron (`^42.3.0`) & các gói Node cần thiết.
2. Tạo shortcut **Panda Studio** ngoài Desktop & Start Menu kèm icon squircle chính thức.

### Cách 2: Chạy trực tiếp bằng lệnh hoặc file `.cmd`
```powershell
git clone https://github.com/leverisxvn/panda-studio.git
cd panda-studio
npm install
npm start
```
Hoặc double-click trực tiếp vào file **`run-panda.cmd`** trong thư mục gốc.

> **Lưu ý về Agent Runtime (Python/Hermes):** Khi mở app lần đầu trên máy mới chưa có runtime local, màn hình khởi động sẽ tự hướng dẫn tải gói runtime (hoặc sử dụng trực tiếp chung dữ liệu tại `~/.hermes` nếu máy đã cài sẵn).

---

## Tính năng & Giao diện

- **4 Panda Palettes**: `Bamboo Ink` (dark mặc định), `Midnight`, `Jade Mist`, `Warm Paper`
- **5 Accent Tones**: `Bamboo`, `Ink Mono`, `Sakura`, `Amber`, `Glacier` — đồng bộ xuyên suốt UI, thẻ partner, Specular Rim composer, con trỏ mượt và phụ kiện Panda
- **Pixel Panda Mascots (`panda-core/panda-mascot.js`)**:
  - `idle`: chớp mắt, liếc theo chuột, nhai cành trúc / nhánh sakura
  - `typing`: gõ chân theo nhịp phím
  - `thinking`: đeo kính visor phát sáng + code trên laptop pixel khi AI đang xử lý
  - `happy`: nhảy tưng bừng + tim & lá khi trả lời xong (click để vuốt ve, double-click để đút trúc)
  - `sleepy`: cuộn tròn ngủ `zZz` sau 45s không tương tác
- **Reasoning Effort 28px Capsule VFX**: `Jade Flame`, `Fire`, `Lightning` (React Bits WebGL2 GLSL 300 es)
- **Apple Motion & Caret**: Popover/select spring theo hướng neo, segmented control trượt mượt, caret lướt ~35ms không trễ

## Phím tắt nhanh
- `Ctrl + Shift + P` — Mở bảng **Panda Studio Appearance & Motion**
- `Ctrl + Shift + R` — Reload nóng giao diện
