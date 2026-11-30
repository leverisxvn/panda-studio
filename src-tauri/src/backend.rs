use serde::Serialize;
use std::env;
use std::fs;
use std::net::{SocketAddr, TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x08000000;

const DEFAULT_PORT: u16 = 8748;

#[derive(Debug, Clone, Serialize)]
pub struct StartupState {
    pub ready: bool,
    pub url: Option<String>,
    pub message: String,
    pub error: Option<String>,
    pub port: u16,
}

pub struct BackendManager {
    pub token: String,
    pub state: Arc<Mutex<StartupState>>,
    child: Arc<Mutex<Option<Child>>>,
}

impl BackendManager {
    pub fn new() -> Self {
        let token = ensure_token().unwrap_or_else(|_| generate_hex_token());
        Self {
            token,
            state: Arc::new(Mutex::new(StartupState {
                ready: false,
                url: None,
                message: "Preparing Panda Studio backend…".to_string(),
                error: None,
                port: DEFAULT_PORT,
            })),
            child: Arc::new(Mutex::new(None)),
        }
    }

    pub fn snapshot(&self) -> StartupState {
        self.state
            .lock()
            .map(|s| s.clone())
            .unwrap_or(StartupState {
                ready: false,
                url: None,
                message: "State unavailable".to_string(),
                error: Some("Mutex poisoned".to_string()),
                port: DEFAULT_PORT,
            })
    }

    pub fn start_async(&self) {
        let state = Arc::clone(&self.state);
        let child_slot = Arc::clone(&self.child);
        let token = self.token.clone();

        std::thread::spawn(move || {
            let set_msg = |msg: &str| {
                if let Ok(mut s) = state.lock() {
                    s.message = msg.to_string();
                }
            };
            let set_err = |err: String| {
                if let Ok(mut s) = state.lock() {
                    s.ready = false;
                    s.error = Some(err);
                }
            };

            set_msg("Locating Panda Studio Web UI server…");
            let webui_dir = match locate_webui_dir() {
                Some(d) => d,
                None => {
                    set_err("Could not find webui/dist/server/index.js next to executable or in Panda Studio workspace.".to_string());
                    return;
                }
            };
            let entry = webui_dir.join("dist").join("server").join("index.js");

            let webui_home = webui_home_dir();
            let hermes_home = hermes_home_dir();
            let _ = fs::create_dir_all(&webui_home);
            let _ = fs::create_dir_all(&hermes_home);

            let port = pick_preferred_port(DEFAULT_PORT);
            let bridge_port = pick_free_port().unwrap_or(18748);
            let worker_base = pick_free_port_in_range(20000, 59000).unwrap_or(28000);

            let runtime = discover_managed_runtime(&webui_home);
            let node_exe = runtime
                .as_ref()
                .and_then(|r| r.node_exe.clone())
                .unwrap_or_else(|| PathBuf::from("node"));

            let merged_path = build_runtime_path(runtime.as_ref());

            let logs_dir = webui_home.join("logs");
            let _ = fs::create_dir_all(&logs_dir);
            let err_log_path = logs_dir.join("tauri-backend.log");
            let stderr_cfg = fs::File::create(&err_log_path)
                .map(Stdio::from)
                .unwrap_or_else(|_| Stdio::null());

            set_msg(&format!("Booting local engine on 127.0.0.1:{port}…"));
            let mut cmd = Command::new(&node_exe);
            cmd.arg(&entry)
                .current_dir(&webui_dir)
                .env("NODE_ENV", "production")
                .env("HERMES_DESKTOP", "true")
                .env("HERMES_HOME", &hermes_home)
                .env("HERMES_WEB_UI_HOME", &webui_home)
                .env("HERMES_WEBUI_STATE_DIR", &webui_home)
                .env("AUTH_TOKEN", &token)
                .env("PORT", port.to_string())
                .env(
                    "HERMES_AGENT_BRIDGE_ENDPOINT",
                    format!("tcp://127.0.0.1:{bridge_port}"),
                )
                .env("HERMES_AGENT_BRIDGE_CONNECT_RETRY_MS", "120000")
                .env("HERMES_AGENT_BRIDGE_WORKER_TRANSPORT", "tcp")
                .env("HERMES_AGENT_BRIDGE_WORKER_PORT_BASE", worker_base.to_string())
                .env("HERMES_WEB_UI_PREVIEW_AGENT_BRIDGE_TRANSPORT", "tcp")
                .env("HERMES_WEB_UI_DISABLE_UPDATE_CHECK", "true")
                .env("GATEWAY_ALLOW_ALL_USERS", "true")
                .env("PATH", merged_path)
                .env_remove("HERMES_AGENT_BRIDGE_WORKER_PROFILE")
                .env_remove("HERMES_AGENT_BRIDGE_BROKER_PID")
                .stdin(Stdio::null())
                .stdout(Stdio::null())
                .stderr(stderr_cfg);

            if let Some(rt) = &runtime {
                if let Some(n) = &rt.node_exe {
                    cmd.env("HERMES_AGENT_NODE", n);
                    if let Some(p) = n.parent() {
                        cmd.env("HERMES_AGENT_NODE_ROOT", p);
                    }
                }
                if let Some(g) = &rt.git_exe {
                    cmd.env("HERMES_AGENT_GIT", g);
                }
                if let Some(ab) = &rt.agent_browser_home {
                    cmd.env("AGENT_BROWSER_HOME", ab);
                }
                if let Some(pw) = &rt.playwright_browsers {
                    cmd.env("PLAYWRIGHT_BROWSERS_PATH", pw);
                }
            }

            #[cfg(windows)]
            cmd.creation_flags(CREATE_NO_WINDOW);

            let spawned = match cmd.spawn() {
                Ok(c) => c,
                Err(e) => {
                    set_err(format!(
                        "Failed to start Node backend ({}): {e}",
                        node_exe.display()
                    ));
                    return;
                }
            };

            if let Ok(mut slot) = child_slot.lock() {
                *slot = Some(spawned);
            }

            set_msg("Waiting for Panda Studio HTTP server…");
            let deadline = Instant::now() + Duration::from_secs(45);
            let addr: SocketAddr = ([127, 0, 0, 1], port).into();

            while Instant::now() < deadline {
                if TcpStream::connect_timeout(&addr, Duration::from_millis(200)).is_ok() {
                    if let Ok(mut s) = state.lock() {
                        s.ready = true;
                        s.port = port;
                        s.url = Some(format!("http://127.0.0.1:{port}"));
                        s.message = "Ready".to_string();
                        s.error = None;
                    }
                    return;
                }
                // Check if child exited early
                if let Ok(mut slot) = child_slot.lock() {
                    if let Some(c) = slot.as_mut() {
                        if let Ok(Some(status)) = c.try_wait() {
                            let detail = fs::read_to_string(&err_log_path)
                                .ok()
                                .and_then(|txt| {
                                    txt.lines()
                                        .rev()
                                        .find(|l| !l.trim().is_empty())
                                        .map(|l| l.trim().to_string())
                                })
                                .unwrap_or_default();
                            let msg = if detail.is_empty() {
                                format!("Backend process exited unexpectedly with status {status}")
                            } else {
                                format!("Backend exited ({status}): {detail}")
                            };
                            set_err(msg);
                            return;
                        }
                    }
                }
                std::thread::sleep(Duration::from_millis(160));
            }

            set_err(format!(
                "Timed out waiting for Panda Studio backend on port {port}"
            ));
        });
    }

    pub fn stop(&self) {
        if let Ok(mut slot) = self.child.lock() {
            if let Some(mut child) = slot.take() {
                let pid = child.id();
                #[cfg(windows)]
                {
                    let mut tk = Command::new("taskkill.exe");
                    tk.args(["/PID", &pid.to_string(), "/T", "/F"])
                        .stdin(Stdio::null())
                        .stdout(Stdio::null())
                        .stderr(Stdio::null())
                        .creation_flags(CREATE_NO_WINDOW);
                    let _ = tk.status();
                }
                let _ = child.kill();
                let _ = child.wait();
            }
        }
    }
}

struct ManagedRuntime {
    hermes_bin_dir: Option<PathBuf>,
    python_bin_dir: Option<PathBuf>,
    node_exe: Option<PathBuf>,
    git_exe: Option<PathBuf>,
    agent_browser_home: Option<PathBuf>,
    playwright_browsers: Option<PathBuf>,
}

fn discover_managed_runtime(webui_home: &Path) -> Option<ManagedRuntime> {
    let hermes_root = webui_home.join("runtime").join("hermes");
    let entries = fs::read_dir(&hermes_root).ok()?;
    let mut candidates: Vec<PathBuf> = entries
        .flatten()
        .map(|e| e.path().join("win32-x64"))
        .filter(|p| p.is_dir())
        .collect();
    candidates.sort();
    candidates.reverse();

    for root in candidates {
        let node_exe = root.join("node").join("node.exe");
        let py_dir = root.join("python");
        let py_scripts = py_dir.join("Scripts");
        let git_exe = root.join("git").join("cmd").join("git.exe");
        let ab_home = py_dir.join("agent-browser");
        let pw_dir = py_dir.join("ms-playwright");

        if node_exe.exists() || py_dir.exists() {
            return Some(ManagedRuntime {
                hermes_bin_dir: py_scripts.exists().then_some(py_scripts),
                python_bin_dir: py_dir.exists().then_some(py_dir),
                node_exe: node_exe.exists().then_some(node_exe),
                git_exe: git_exe.exists().then_some(git_exe),
                agent_browser_home: ab_home.exists().then_some(ab_home),
                playwright_browsers: pw_dir.exists().then_some(pw_dir),
            });
        }
    }
    None
}

fn build_runtime_path(rt: Option<&ManagedRuntime>) -> String {
    let mut dirs: Vec<PathBuf> = Vec::new();
    if let Some(r) = rt {
        if let Some(d) = &r.hermes_bin_dir {
            dirs.push(d.clone());
        }
        if let Some(d) = &r.python_bin_dir {
            dirs.push(d.clone());
        }
        if let Some(n) = &r.node_exe {
            if let Some(p) = n.parent() {
                dirs.push(p.to_path_buf());
            }
        }
        if let Some(g) = &r.git_exe {
            if let Some(p) = g.parent() {
                dirs.push(p.to_path_buf());
            }
        }
    }
    let existing = env::var("PATH").unwrap_or_default();
    let mut parts: Vec<String> = dirs
        .into_iter()
        .map(|d| d.to_string_lossy().to_string())
        .collect();
    if !existing.is_empty() {
        parts.push(existing);
    }
    parts.join(";")
}

fn locate_webui_dir() -> Option<PathBuf> {
    let mut candidates: Vec<PathBuf> = Vec::new();
    if let Ok(env_dir) = env::var("PANDA_WEBUI_DIR") {
        if !env_dir.trim().is_empty() {
            candidates.push(PathBuf::from(env_dir.trim()));
        }
    }
    if let Ok(exe) = env::current_exe() {
        let mut cur = exe.parent().map(Path::to_path_buf);
        for _ in 0..5 {
            if let Some(dir) = cur.clone() {
                candidates.push(dir.join("webui"));
                candidates.push(dir.join("resources").join("webui"));
                cur = dir.parent().map(Path::to_path_buf);
            }
        }
    }
    if let Ok(cwd) = env::current_dir() {
        candidates.push(cwd.join("webui"));
        if let Some(p) = cwd.parent() {
            candidates.push(p.join("webui"));
        }
    }
    if let Ok(profile) = env::var("USERPROFILE") {
        candidates.push(PathBuf::from(&profile).join("Projects").join("panda-studio").join("webui"));
    }
    if let Ok(local_app) = env::var("LOCALAPPDATA") {
        candidates.push(
            PathBuf::from(local_app)
                .join("Programs")
                .join("Ekko Studio")
                .join("resources")
                .join("webui"),
        );
    }

    let with_nm = candidates
        .iter()
        .find(|d| d.join("dist").join("server").join("index.js").is_file() && d.join("node_modules").is_dir())
        .cloned();
    with_nm.or_else(|| {
        candidates
            .into_iter()
            .find(|d| d.join("dist").join("server").join("index.js").is_file())
    })
}

fn user_home_dir() -> PathBuf {
    env::var("USERPROFILE")
        .or_else(|_| env::var("HOME"))
        .map(PathBuf::from)
        .unwrap_or_else(|_| PathBuf::from("."))
}

fn webui_home_dir() -> PathBuf {
    env::var("HERMES_WEB_UI_HOME")
        .ok()
        .filter(|v| !v.trim().is_empty())
        .map(PathBuf::from)
        .unwrap_or_else(|| user_home_dir().join(".hermes-web-ui"))
}

fn hermes_home_dir() -> PathBuf {
    env::var("HERMES_HOME")
        .ok()
        .filter(|v| !v.trim().is_empty())
        .map(PathBuf::from)
        .unwrap_or_else(|| user_home_dir().join(".hermes"))
}

fn ensure_token() -> std::io::Result<String> {
    let dir = webui_home_dir();
    fs::create_dir_all(&dir)?;
    let token_path = dir.join(".token");
    if token_path.is_file() {
        let existing = fs::read_to_string(&token_path)?.trim().to_string();
        if !existing.is_empty() {
            return Ok(existing);
        }
    }
    let token = generate_hex_token();
    fs::write(&token_path, format!("{token}\n"))?;
    Ok(token)
}

fn generate_hex_token() -> String {
    let mut bytes = [0u8; 32];
    let _ = getrandom::getrandom(&mut bytes);
    let mut out = String::with_capacity(64);
    for b in bytes {
        use std::fmt::Write;
        let _ = write!(&mut out, "{:02x}", b);
    }
    out
}

fn can_bind(port: u16) -> bool {
    TcpListener::bind(("127.0.0.1", port)).is_ok()
}

fn pick_free_port() -> Option<u16> {
    TcpListener::bind(("127.0.0.1", 0))
        .ok()
        .and_then(|l| l.local_addr().ok())
        .map(|a| a.port())
}

fn pick_preferred_port(preferred: u16) -> u16 {
    if can_bind(preferred) {
        preferred
    } else {
        pick_free_port().unwrap_or(preferred)
    }
}

fn pick_free_port_in_range(min: u16, max: u16) -> Option<u16> {
    let span = (max - min) as u32 + 1;
    let mut buf = [0u8; 2];
    for _ in 0..80 {
        let _ = getrandom::getrandom(&mut buf);
        let r = u16::from_be_bytes(buf) as u32;
        let p = min + (r % span) as u16;
        if can_bind(p) {
            return Some(p);
        }
    }
    pick_free_port()
}
