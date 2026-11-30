mod backend;

use backend::{BackendManager, StartupState};
use serde::Serialize;
use std::process::Command;
use std::sync::Arc;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::webview::Color;
use tauri::{Emitter, Manager, RunEvent, State, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x08000000;

struct AppState {
    backend: Arc<BackendManager>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct WindowStatePayload {
    is_maximized: bool,
    is_full_screen: bool,
    platform: &'static str,
}

#[tauri::command]
fn panda_get_startup_state(state: State<'_, AppState>) -> StartupState {
    state.backend.snapshot()
}

#[tauri::command]
fn panda_get_token(state: State<'_, AppState>) -> String {
    state.backend.token.clone()
}

#[tauri::command]
fn panda_get_window_state(window: WebviewWindow) -> WindowStatePayload {
    WindowStatePayload {
        is_maximized: window.is_maximized().unwrap_or(false),
        is_full_screen: window.is_fullscreen().unwrap_or(false),
        platform: "win32",
    }
}

#[tauri::command]
fn panda_window_control(window: WebviewWindow, action: String) -> Result<bool, String> {
    match action.as_str() {
        "minimize" => window.minimize().map_err(|e| e.to_string())?,
        "maximize" => window.maximize().map_err(|e| e.to_string())?,
        "unmaximize" | "restore" => window.unmaximize().map_err(|e| e.to_string())?,
        "toggle-maximize" | "toggleMaximize" => {
            if window.is_maximized().unwrap_or(false) {
                window.unmaximize().map_err(|e| e.to_string())?;
            } else {
                window.maximize().map_err(|e| e.to_string())?;
            }
        }
        "close" => window.close().map_err(|e| e.to_string())?,
        "start-dragging" => window.start_dragging().map_err(|e| e.to_string())?,
        _ => return Ok(false),
    }
    emit_window_state(&window);
    Ok(true)
}

#[tauri::command]
fn panda_open_external(url: String) -> Result<bool, String> {
    let trimmed = url.trim();
    if !(trimmed.starts_with("https://")
        || trimmed.starts_with("http://")
        || trimmed.starts_with("mailto:"))
    {
        return Ok(false);
    }
    #[cfg(windows)]
    {
        let mut cmd = Command::new("cmd.exe");
        cmd.args(["/C", "start", "", trimmed])
            .creation_flags(CREATE_NO_WINDOW);
        cmd.spawn().map_err(|e| e.to_string())?;
    }
    Ok(true)
}

#[tauri::command]
fn panda_notify(title: String, body: String) -> Result<bool, String> {
    #[cfg(windows)]
    {
        let safe_title = title.replace('\'', "''");
        let safe_body = body.replace('\'', "''");
        let script = format!(
            "[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] > $null; \
             $tpl = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02); \
             $nodes = $tpl.GetElementsByTagName('text'); \
             $nodes.Item(0).AppendChild($tpl.CreateTextNode('{safe_title}')) > $null; \
             $nodes.Item(1).AppendChild($tpl.CreateTextNode('{safe_body}')) > $null; \
             $toast = [Windows.UI.Notifications.ToastNotification]::new($tpl); \
             [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('Panda Studio').Show($toast)"
        );
        let mut cmd = Command::new("powershell.exe");
        cmd.args(["-NoProfile", "-WindowStyle", "Hidden", "-Command", &script])
            .creation_flags(CREATE_NO_WINDOW);
        let _ = cmd.spawn();
    }
    Ok(true)
}

#[tauri::command]
fn panda_restart_app(app: tauri::AppHandle, state: State<'_, AppState>) {
    state.backend.stop();
    app.restart();
}

fn emit_window_state(window: &WebviewWindow) {
    let payload = WindowStatePayload {
        is_maximized: window.is_maximized().unwrap_or(false),
        is_full_screen: window.is_fullscreen().unwrap_or(false),
        platform: "win32",
    };
    let _ = window.emit("panda:window-state", payload);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let backend = Arc::new(BackendManager::new());
    let backend_for_exit = Arc::clone(&backend);

    let app = tauri::Builder::default()
        .manage(AppState {
            backend: Arc::clone(&backend),
        })
        .invoke_handler(tauri::generate_handler![
            panda_get_startup_state,
            panda_get_token,
            panda_get_window_state,
            panda_window_control,
            panda_open_external,
            panda_notify,
            panda_restart_app,
        ])
        .setup(move |app| {
            // Start Node Web UI backend in background
            backend.start_async();

            // Create frameless main window with document-start WebView2 bridge & low-RAM Chromium flags
            let low_ram_args = "--disable-gpu \
                --disable-gpu-compositing \
                --js-flags=--max-old-space-size=160 \
                --renderer-process-limit=1 \
                --disk-cache-size=8388608 \
                --media-cache-size=8388608 \
                --disable-background-networking \
                --disable-extensions \
                --disable-features=BackForwardCache,Translate,OptimizationHints,MediaRouter";

            let main_win = WebviewWindowBuilder::new(
                app,
                "main",
                WebviewUrl::App("index.html".into()),
            )
            .title("Panda Studio")
            .inner_size(1280.0, 840.0)
            .min_inner_size(900.0, 620.0)
            .decorations(false)
            .resizable(true)
            .center()
            .background_color(Color(11, 14, 13, 255))
            .additional_browser_args(low_ram_args)
            .initialization_script(include_str!("bridge.js"))
            .build()?;

            let win_clone = main_win.clone();
            main_win.on_window_event(move |ev| {
                if matches!(ev, WindowEvent::Resized(_) | WindowEvent::Moved(_)) {
                    emit_window_state(&win_clone);
                }
            });

            // Build Windows System Tray with Panda Studio icon
            let show_i = MenuItem::with_id(app, "show", "Mở Panda Studio", true, None::<&str>)?;
            let reload_i = MenuItem::with_id(app, "reload", "Reload giao diện", true, None::<&str>)?;
            let quit_i = MenuItem::with_id(app, "quit", "Thoát Panda Studio", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_i, &reload_i, &quit_i])?;

            let mut tray_builder = TrayIconBuilder::new()
                .menu(&menu)
                .tooltip("Panda Studio")
                .on_menu_event(|app, ev| match ev.id.as_ref() {
                    "show" => {
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.unminimize();
                            let _ = w.show();
                            let _ = w.set_focus();
                        }
                    }
                    "reload" => {
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.eval("window.location.reload()");
                        }
                    }
                    "quit" => {
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, ev| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = ev
                    {
                        if let Some(w) = tray.app_handle().get_webview_window("main") {
                            let _ = w.unminimize();
                            let _ = w.show();
                            let _ = w.set_focus();
                        }
                    }
                });

            if let Some(icon) = app.default_window_icon().cloned() {
                tray_builder = tray_builder.icon(icon);
            }
            let _ = tray_builder.build(app)?;

            Ok(())
        })
        .on_page_load(|webview, _payload| {
            // Re-inject bridge cleanly on every navigation (including splash -> 127.0.0.1:<port>)
            let _ = webview.eval(include_str!("bridge.js"));
        })
        .build(tauri::generate_context!())
        .expect("Failed to build Panda Studio Tauri 2 runtime");

    app.run(move |_handle, event| {
        if let RunEvent::Exit = event {
            backend_for_exit.stop();
        }
    });
}
