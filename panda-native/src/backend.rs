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

#[derive(Debug, Clone)]
pub struct BackendStatus {
    pub ready: bool,
    pub base_url: String,
    pub message: String,
    pub error: Option<String>,
}

pub struct BackendSupervisor {
    pub token: String,
    pub status: Arc<Mutex<BackendStatus>>,
    child: Arc<Mutex<Option<Child>>>,
}

impl BackendSupervisor {
    pub fn new() -> Self {
        let token = ensure_token().unwrap_or_else(|_| generate_hex_token());
        Self {
            token,
            status: Arc::new(Mutex::new(BackendStatus {
                ready: false,
                base_url: format!("http://127.0.0.1:{DEFAULT_PORT}"),
                message: "Connecting to Panda Studio engine…".to_string(),
                error: None,
            })),
            child: Arc::new(Mutex::new(None)),
        }
    }

    pub fn snapshot(&self) -> BackendStatus {
        self.status
            .lock()
            .map(|s| s.clone())
            .unwrap_or_else(|_| BackendStatus {
                ready: false,
                base_url: format!("http://127.0.0.1:{DEFAULT_PORT}"),
                message: "Unavailable".to_string(),
                error: Some("State lock poisoned".to_string()),
            })
    }

    pub fn start_async(&self) {
        let status = Arc::clone(&self.status);
        let child_slot = Arc::clone(&self.child);
        let token = self.token.clone();

        std::thread::spawn(move || {
            let set_msg = |m: &str| {
                if let Ok(mut s) = status.lock() {
                    s.message = m.to_string();
                }
            };
            let set_err = |e: String| {
                if let Ok(mut s) = status.lock() {
                    s.ready = false;
                    s.error = Some(e);
                }
            };

            // 1. If a local Panda Studio backend is already healthy on 8748, reuse it directly!
            let default_addr: SocketAddr = ([127, 0, 0, 1], DEFAULT_PORT).into();
            if TcpStream::connect_timeout(&default_addr, Duration::from_millis(220)).is_ok() {
                if let Ok(mut s) = status.lock() {
                    s.ready = true;
                    s.base_url = format!("http://127.0.0.1:{DEFAULT_PORT}");
                    s.message = "Connected to local engine".to_string();
                    s.error = None;
                }
                return;
            }

            set_msg("Locating Panda Studio backend…");
            let Some(webui_dir) = locate_webui_dir() else {
                set_err("Could not find webui/dist/server/index.js".to_string());
                return;
            };
            let entry = webui_dir.join("dist").join("server").join("index.js");
            let webui_home = webui_home_dir();
            let hermes_home = hermes_home_dir();
            let logs_dir = webui_home.join("logs");
            let _ = fs::create_dir_all(&logs_dir);
            let _ = fs::create_dir_all(&hermes_home);

            let port = pick_preferred_port(DEFAULT_PORT);
            let bridge_port = pick_free_port().unwrap_or(18748);
            let worker_base = pick_free_port_in_range(20000, 59000).unwrap_or(28000);
            let err_log = logs_dir.join("native-backend.log");
            let stderr_cfg = fs::File::create(&err_log)
                .map(Stdio::from)
                .unwrap_or_else(|_| Stdio::null());

            set_msg(&format!("Starting Node engine on 127.0.0.1:{port}…"));
            let mut cmd = Command::new("node");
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
                .stdin(Stdio::null())
                .stdout(Stdio::null())
                .stderr(stderr_cfg);

            #[cfg(windows)]
            cmd.creation_flags(CREATE_NO_WINDOW);

            let spawned = match cmd.spawn() {
                Ok(c) => c,
                Err(e) => {
                    set_err(format!("Failed to launch node.exe: {e}"));
                    return;
                }
            };
            if let Ok(mut slot) = child_slot.lock() {
                *slot = Some(spawned);
            }

            let addr: SocketAddr = ([127, 0, 0, 1], port).into();
            let deadline = Instant::now() + Duration::from_secs(40);
            while Instant::now() < deadline {
                if TcpStream::connect_timeout(&addr, Duration::from_millis(200)).is_ok() {
                    if let Ok(mut s) = status.lock() {
                        s.ready = true;
                        s.base_url = format!("http://127.0.0.1:{port}");
                        s.message = "Ready".to_string();
                        s.error = None;
                    }
                    return;
                }
                if let Ok(mut slot) = child_slot.lock() {
                    if let Some(c) = slot.as_mut() {
                        if let Ok(Some(st)) = c.try_wait() {
                            let detail = fs::read_to_string(&err_log)
                                .ok()
                                .and_then(|t| {
                                    t.lines()
                                        .rev()
                                        .find(|l| !l.trim().is_empty())
                                        .map(|l| l.trim().to_string())
                                })
                                .unwrap_or_default();
                            set_err(format!("Backend exited ({st}): {detail}"));
                            return;
                        }
                    }
                }
                std::thread::sleep(Duration::from_millis(160));
            }
            set_err(format!("Timed out waiting for backend on port {port}"));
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

impl Drop for BackendSupervisor {
    fn drop(&mut self) {
        self.stop();
    }
}

pub fn webui_home_dir() -> PathBuf {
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

fn user_home_dir() -> PathBuf {
    env::var("USERPROFILE")
        .or_else(|_| env::var("HOME"))
        .map(PathBuf::from)
        .unwrap_or_else(|_| PathBuf::from("."))
}

fn locate_webui_dir() -> Option<PathBuf> {
    let mut candidates: Vec<PathBuf> = Vec::new();
    if let Ok(v) = env::var("PANDA_WEBUI_DIR") {
        if !v.trim().is_empty() {
            candidates.push(PathBuf::from(v.trim()));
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
        candidates.push(
            PathBuf::from(&profile)
                .join("Projects")
                .join("panda-studio")
                .join("webui"),
        );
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

    candidates
        .iter()
        .find(|d| d.join("dist").join("server").join("index.js").is_file() && d.join("node_modules").is_dir())
        .cloned()
        .or_else(|| {
            candidates
                .into_iter()
                .find(|d| d.join("dist").join("server").join("index.js").is_file())
        })
}

fn ensure_token() -> std::io::Result<String> {
    let dir = webui_home_dir();
    fs::create_dir_all(&dir)?;
    let p = dir.join(".token");
    if p.is_file() {
        let s = fs::read_to_string(&p)?.trim().to_string();
        if !s.is_empty() {
            return Ok(s);
        }
    }
    let tok = generate_hex_token();
    fs::write(&p, format!("{tok}\n"))?;
    Ok(tok)
}

fn generate_hex_token() -> String {
    let mut b = [0u8; 32];
    let _ = getrandom::getrandom(&mut b);
    let mut out = String::with_capacity(64);
    for byte in b {
        use std::fmt::Write;
        let _ = write!(&mut out, "{:02x}", byte);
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
        let p = min + (u16::from_be_bytes(buf) as u32 % span) as u16;
        if can_bind(p) {
            return Some(p);
        }
    }
    pick_free_port()
}
