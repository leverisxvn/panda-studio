#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod api;
mod backend;
mod theme;
mod voice;

use api::{ChatMessage, SessionItem};
use backend::{webui_home_dir, BackendSupervisor};
use egui::{
    Align, Color32, CornerRadius, FontData, FontDefinitions, FontFamily, Frame, Key, Layout,
    Margin, Pos2, RichText, ScrollArea, Sense, Stroke, TextEdit, Vec2,
};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::sync::mpsc::{self, Receiver, Sender};
use std::sync::Arc;
use std::time::{Duration, Instant};
use theme::{apply_egui_theme, resolve_tokens, AccentId, PaletteId, ThemeTokens};
use voice::{VoiceEngine, VoicePlayer, EDGE_VOICES, GEMINI_VOICES, VOICE_SPEEDS};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
enum SakuraMode {
    Auto,
    On,
    Off,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct NativeConfig {
    palette: PaletteId,
    accent: AccentId,
    sakura_mode: SakuraMode,
    voice_engine: VoiceEngine,
    edge_voice: String,
    gemini_voice: String,
    gemini_api_key: String,
    voice_speed: f32,
    voice_auto_read: bool,
}

impl Default for NativeConfig {
    fn default() -> Self {
        Self {
            palette: PaletteId::BambooInk,
            accent: AccentId::Bamboo,
            sakura_mode: SakuraMode::Auto,
            voice_engine: VoiceEngine::Edge,
            edge_voice: "vi-VN-HoaiMyNeural".to_string(),
            gemini_voice: "Kore".to_string(),
            gemini_api_key: String::new(),
            voice_speed: 1.0,
            voice_auto_read: false,
        }
    }
}

impl NativeConfig {
    fn path() -> PathBuf {
        webui_home_dir().join("panda-native-config.json")
    }
    fn load() -> Self {
        fs::read_to_string(Self::path())
            .ok()
            .and_then(|s| serde_json::from_str(&s).ok())
            .unwrap_or_default()
    }
    fn save(&self) {
        if let Ok(json) = serde_json::to_string_pretty(self) {
            let _ = fs::write(Self::path(), json);
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum ActiveTab {
    Chat,
    Settings,
}

enum UiEvent {
    SessionsLoaded(Result<Vec<SessionItem>, String>),
    SessionCreated(Result<SessionItem, String>),
    MessagesLoaded(String, Result<Vec<ChatMessage>, String>),
    SendFinished(String, Result<(), String>),
}

struct Petal {
    x: f32,
    y: f32,
    size: f32,
    speed_y: f32,
    drift_x: f32,
    phase: f32,
}

struct PandaNativeApp {
    backend: Arc<BackendSupervisor>,
    voice: VoicePlayer,
    cfg: NativeConfig,
    tab: ActiveTab,

    sessions: Vec<SessionItem>,
    selected_session: Option<String>,
    messages: Vec<ChatMessage>,
    search_query: String,
    composer: String,
    sending: bool,
    status_toast: Option<String>,
    boot_loaded: bool,
    last_poll: Instant,

    preview_text: String,
    show_gemini_key: bool,

    petals: Vec<Petal>,
    tx: Sender<UiEvent>,
    rx: Receiver<UiEvent>,
}

impl PandaNativeApp {
    fn new(cc: &eframe::CreationContext<'_>) -> Self {
        install_vietnamese_fonts(&cc.egui_ctx);
        let cfg = NativeConfig::load();
        let tokens = resolve_tokens(cfg.palette, cfg.accent);
        apply_egui_theme(&cc.egui_ctx, tokens);

        let backend = Arc::new(BackendSupervisor::new());
        backend.start_async();
        let voice = VoicePlayer::new();
        let (tx, rx) = mpsc::channel();

        let mut petals = Vec::with_capacity(28);
        for i in 0..28 {
            let f = i as f32;
            petals.push(Petal {
                x: (f * 73.1 % 100.0) / 100.0,
                y: (f * 41.7 % 100.0) / 100.0,
                size: 4.5 + (f * 1.9 % 5.0),
                speed_y: 16.0 + (f * 3.7 % 20.0),
                drift_x: 10.0 + (f * 2.3 % 14.0),
                phase: f * 0.7,
            });
        }

        Self {
            backend,
            voice,
            cfg,
            tab: ActiveTab::Chat,
            sessions: Vec::new(),
            selected_session: None,
            messages: Vec::new(),
            search_query: String::new(),
            composer: String::new(),
            sending: false,
            status_toast: None,
            boot_loaded: false,
            last_poll: Instant::now(),
            preview_text: "Xin chào! Đây là giọng đọc tự nhiên trên Panda Studio Native Rust."
                .to_string(),
            show_gemini_key: false,
            petals,
            tx,
            rx,
        }
    }

    fn reload_sessions(&self) {
        let st = self.backend.snapshot();
        if !st.ready {
            return;
        }
        let base = st.base_url;
        let tok = self.backend.token.clone();
        let tx = self.tx.clone();
        std::thread::spawn(move || {
            let _ = tx.send(UiEvent::SessionsLoaded(api::list_sessions(&base, &tok)));
        });
    }

    fn load_messages(&self, session_id: String) {
        let st = self.backend.snapshot();
        if !st.ready {
            return;
        }
        let base = st.base_url;
        let tok = self.backend.token.clone();
        let tx = self.tx.clone();
        std::thread::spawn(move || {
            let res = api::fetch_messages(&base, &tok, &session_id);
            let _ = tx.send(UiEvent::MessagesLoaded(session_id, res));
        });
    }

    fn create_new_chat(&mut self) {
        let st = self.backend.snapshot();
        if !st.ready {
            return;
        }
        let base = st.base_url;
        let tok = self.backend.token.clone();
        let tx = self.tx.clone();
        self.tab = ActiveTab::Chat;
        std::thread::spawn(move || {
            let _ = tx.send(UiEvent::SessionCreated(api::create_session(&base, &tok, None)));
        });
    }

    fn send_current_message(&mut self) {
        let text = self.composer.trim().to_string();
        if text.is_empty() || self.sending {
            return;
        }
        let st = self.backend.snapshot();
        if !st.ready {
            return;
        }
        self.composer.clear();
        self.sending = true;
        self.status_toast = None;

        // Optimistic user bubble
        self.messages.push(ChatMessage {
            id: format!("local-{}", self.messages.len()),
            role: "user".to_string(),
            content: text.clone(),
        });

        let base = st.base_url;
        let tok = self.backend.token.clone();
        let tx = self.tx.clone();
        let existing_sid = self.selected_session.clone();

        std::thread::spawn(move || {
            let sid = match existing_sid {
                Some(s) => s,
                None => match api::create_session(&base, &tok, Some(&text.chars().take(40).collect::<String>())) {
                    Ok(item) => {
                        let id = item.id.clone();
                        let _ = tx.send(UiEvent::SessionCreated(Ok(item)));
                        id
                    }
                    Err(e) => {
                        let _ = tx.send(UiEvent::SendFinished(String::new(), Err(e)));
                        return;
                    }
                },
            };
            let res = api::run_chat_turn(&base, &tok, &sid, &text);
            let _ = tx.send(UiEvent::SendFinished(sid, res));
        });
    }

    fn speak_text(&self, text: &str, override_engine: Option<VoiceEngine>, override_voice: Option<&str>) {
        let st = self.backend.snapshot();
        let eng = override_engine.unwrap_or(self.cfg.voice_engine);
        let edge_v = match (eng, override_voice) {
            (VoiceEngine::Edge, Some(v)) => v.to_string(),
            _ => self.cfg.edge_voice.clone(),
        };
        let gem_v = match (eng, override_voice) {
            (VoiceEngine::Gemini, Some(v)) => v.to_string(),
            _ => self.cfg.gemini_voice.clone(),
        };
        self.voice.speak(
            text.to_string(),
            eng,
            edge_v,
            gem_v,
            self.cfg.gemini_api_key.clone(),
            self.cfg.voice_speed,
            st.base_url,
            self.backend.token.clone(),
        );
    }

    fn drain_events(&mut self) {
        while let Ok(ev) = self.rx.try_recv() {
            match ev {
                UiEvent::SessionsLoaded(Ok(list)) => {
                    self.sessions = list;
                    if self.selected_session.is_none() {
                        if let Some(first) = self.sessions.first() {
                            self.selected_session = Some(first.id.clone());
                            self.load_messages(first.id.clone());
                        }
                    }
                }
                UiEvent::SessionsLoaded(Err(e)) => self.status_toast = Some(e),
                UiEvent::SessionCreated(Ok(item)) => {
                    let id = item.id.clone();
                    self.sessions.retain(|s| s.id != id);
                    self.sessions.insert(0, item);
                    self.selected_session = Some(id.clone());
                    if !self.sending {
                        self.messages.clear();
                    }
                }
                UiEvent::SessionCreated(Err(e)) => self.status_toast = Some(e),
                UiEvent::MessagesLoaded(sid, Ok(msgs)) => {
                    if self.selected_session.as_deref() == Some(sid.as_str()) {
                        let prev_last = self.messages.last().map(|m| m.id.clone());
                        self.messages = msgs;
                        if !self.sending && self.cfg.voice_auto_read {
                            if let Some(last) = self.messages.last() {
                                if last.role == "assistant" && prev_last.as_deref() != Some(last.id.as_str()) {
                                    self.speak_text(&last.content, None, None);
                                }
                            }
                        }
                    }
                }
                UiEvent::MessagesLoaded(_, Err(_)) => {}
                UiEvent::SendFinished(sid, res) => {
                    self.sending = false;
                    if let Err(e) = res {
                        self.status_toast = Some(e);
                    }
                    if !sid.is_empty() {
                        self.selected_session = Some(sid.clone());
                        self.load_messages(sid);
                    }
                    self.reload_sessions();
                }
            }
        }
    }

    fn sakura_active(&self) -> bool {
        match self.cfg.sakura_mode {
            SakuraMode::On => true,
            SakuraMode::Off => false,
            SakuraMode::Auto => self.cfg.palette.is_sakura() || self.cfg.accent == AccentId::Sakura,
        }
    }

    fn draw_sakura_bg(&mut self, ctx: &egui::Context, rect: egui::Rect, light: bool) {
        if !self.sakura_active() {
            return;
        }
        let dt = ctx.input(|i| i.stable_dt).clamp(0.001, 0.05);
        let t = ctx.input(|i| i.time) as f32;
        let painter = ctx.layer_painter(egui::LayerId::background());
        let color = if light {
            Color32::from_rgba_unmultiplied(236, 72, 153, 52)
        } else {
            Color32::from_rgba_unmultiplied(249, 168, 212, 48)
        };
        for p in &mut self.petals {
            p.y += (p.speed_y * dt) / rect.height().max(300.0);
            p.x += ((t * 0.9 + p.phase).sin() * p.drift_x * dt) / rect.width().max(300.0);
            if p.y > 1.04 {
                p.y = -0.04;
            }
            if p.x < -0.05 {
                p.x = 1.05;
            } else if p.x > 1.05 {
                p.x = -0.05;
            }
            let cx = rect.left() + p.x * rect.width();
            let cy = rect.top() + p.y * rect.height();
            painter.circle_filled(Pos2::new(cx, cy), p.size, color);
        }
        ctx.request_repaint_after(Duration::from_millis(33));
    }
}

impl eframe::App for PandaNativeApp {
    fn update(&mut self, ctx: &egui::Context, _frame: &mut eframe::Frame) {
        self.drain_events();
        let backend_st = self.backend.snapshot();
        let voice_st = self.voice.snapshot();
        let tokens = resolve_tokens(self.cfg.palette, self.cfg.accent);
        apply_egui_theme(ctx, tokens);

        if backend_st.ready && !self.boot_loaded {
            self.boot_loaded = true;
            self.reload_sessions();
        }
        if !backend_st.ready {
            ctx.request_repaint_after(Duration::from_millis(200));
        }
        if self.sending && self.last_poll.elapsed() > Duration::from_millis(450) {
            self.last_poll = Instant::now();
            if let Some(sid) = self.selected_session.clone() {
                self.load_messages(sid);
            }
            ctx.request_repaint_after(Duration::from_millis(200));
        }
        if voice_st.loading || voice_st.playing {
            ctx.request_repaint_after(Duration::from_millis(120));
        }

        // Left Sidebar
        egui::SidePanel::left("panda_sidebar")
            .resizable(true)
            .default_width(250.0)
            .min_width(205.0)
            .max_width(340.0)
            .frame(
                Frame::NONE
                    .fill(tokens.bg_sidebar)
                    .inner_margin(Margin::same(12))
                    .stroke(Stroke::new(1.0, tokens.border)),
            )
            .show(ctx, |ui| {
                // Brand Header + Mini Panda
                ui.horizontal(|ui| {
                    draw_mini_panda(ui, tokens.accent, self.sending || voice_st.playing);
                    ui.vertical(|ui| {
                        ui.label(
                            RichText::new("Panda Studio")
                                .size(15.5)
                                .strong()
                                .color(tokens.text_primary),
                        );
                        ui.label(
                            RichText::new("Pure Rust · Zero WebView")
                                .size(10.5)
                                .color(tokens.accent),
                        );
                    });
                });

                ui.add_space(10.0);
                ui.horizontal(|ui| {
                    if ui
                        .add_sized(
                            Vec2::new(ui.available_width() - 88.0, 32.0),
                            egui::Button::new(RichText::new("+ New Chat").strong())
                                .fill(Color32::from_rgba_unmultiplied(
                                    tokens.accent.r(),
                                    tokens.accent.g(),
                                    tokens.accent.b(),
                                    34,
                                ))
                                .stroke(Stroke::new(1.0, tokens.accent)),
                        )
                        .clicked()
                    {
                        self.create_new_chat();
                    }
                    let settings_active = self.tab == ActiveTab::Settings;
                    if ui
                        .add_sized(
                            Vec2::new(80.0, 32.0),
                            egui::Button::new(if settings_active { "← Chat" } else { "Settings" }),
                        )
                        .clicked()
                    {
                        self.tab = if settings_active {
                            ActiveTab::Chat
                        } else {
                            ActiveTab::Settings
                        };
                    }
                });

                ui.add_space(8.0);
                ui.add(
                    TextEdit::singleline(&mut self.search_query)
                        .hint_text("Tìm cuộc trò chuyện…")
                        .desired_width(f32::INFINITY),
                );
                ui.add_space(8.0);

                // Session list
                let q = self.search_query.to_lowercase();
                let mut click_sid: Option<String> = None;
                let mut del_sid: Option<String> = None;

                ScrollArea::vertical()
                    .auto_shrink([false, false])
                    .show(ui, |ui| {
                        for sess in &self.sessions {
                            if !q.is_empty() && !sess.title.to_lowercase().contains(&q) {
                                continue;
                            }
                            let active = self.selected_session.as_deref() == Some(sess.id.as_str())
                                && self.tab == ActiveTab::Chat;
                            let fill = if active {
                                Color32::from_rgba_unmultiplied(
                                    tokens.accent.r(),
                                    tokens.accent.g(),
                                    tokens.accent.b(),
                                    30,
                                )
                            } else {
                                Color32::TRANSPARENT
                            };
                            let stroke = if active {
                                Stroke::new(1.0, tokens.accent)
                            } else {
                                Stroke::NONE
                            };
                            Frame::NONE
                                .fill(fill)
                                .stroke(stroke)
                                .corner_radius(CornerRadius::same(9))
                                .inner_margin(Margin::symmetric(8, 6))
                                .show(ui, |ui| {
                                    ui.horizontal(|ui| {
                                        let lbl = ui.add(
                                            egui::Label::new(
                                                RichText::new(&sess.title)
                                                    .size(12.5)
                                                    .color(if active {
                                                        tokens.text_primary
                                                    } else {
                                                        tokens.text_muted
                                                    }),
                                            )
                                            .truncate()
                                            .sense(Sense::click()),
                                        );
                                        if lbl.clicked() {
                                            click_sid = Some(sess.id.clone());
                                        }
                                        ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
                                            if ui
                                                .small_button("×")
                                                .on_hover_text("Xóa session")
                                                .clicked()
                                            {
                                                del_sid = Some(sess.id.clone());
                                            }
                                        });
                                    });
                                });
                        }
                    });

                if let Some(sid) = click_sid {
                    self.selected_session = Some(sid.clone());
                    self.tab = ActiveTab::Chat;
                    self.load_messages(sid);
                }
                if let Some(sid) = del_sid {
                    let base = backend_st.base_url.clone();
                    let tok = self.backend.token.clone();
                    self.sessions.retain(|s| s.id != sid);
                    if self.selected_session.as_deref() == Some(sid.as_str()) {
                        self.selected_session = None;
                        self.messages.clear();
                    }
                    std::thread::spawn(move || {
                        let _ = api::delete_session(&base, &tok, &sid);
                    });
                }
            });

        // Main Area
        egui::CentralPanel::default()
            .frame(Frame::NONE.fill(tokens.bg_main).inner_margin(Margin::same(16)))
            .show(ctx, |ui| {
                let rect = ui.max_rect();
                self.draw_sakura_bg(ctx, rect, tokens.light);

                // Top status / voice bar
                ui.horizontal(|ui| {
                    let heading = if self.tab == ActiveTab::Settings {
                        "Cài đặt · Giao diện & Panda Voice"
                    } else {
                        self.sessions
                            .iter()
                            .find(|s| self.selected_session.as_deref() == Some(s.id.as_str()))
                            .map(|s| s.title.as_str())
                            .unwrap_or("Panda Studio")
                    };
                    ui.label(
                        RichText::new(heading)
                            .size(16.0)
                            .strong()
                            .color(tokens.text_primary),
                    );

                    ui.with_layout(Layout::right_to_left(Align::Center), |ui| {
                        if voice_st.playing || voice_st.loading {
                            if ui.button("■ Dừng Voice").clicked() {
                                self.voice.stop();
                            }
                            ui.label(
                                RichText::new(&voice_st.label)
                                    .size(11.5)
                                    .color(tokens.accent),
                            );
                        } else if !backend_st.ready {
                            ui.label(
                                RichText::new(&backend_st.message)
                                    .size(11.5)
                                    .color(tokens.text_muted),
                            );
                        }
                    });
                });

                ui.add_space(6.0);
                ui.separator();
                ui.add_space(6.0);

                if let Some(err) = &backend_st.error {
                    Frame::NONE
                        .fill(Color32::from_rgba_unmultiplied(239, 68, 68, 28))
                        .stroke(Stroke::new(1.0, Color32::from_rgb(248, 113, 113)))
                        .corner_radius(CornerRadius::same(10))
                        .inner_margin(Margin::same(10))
                        .show(ui, |ui| {
                            ui.label(
                                RichText::new(format!("Backend error: {err}"))
                                    .color(Color32::from_rgb(252, 165, 165)),
                            );
                        });
                    ui.add_space(8.0);
                }

                if let Some(toast) = self.status_toast.clone() {
                    ui.horizontal(|ui| {
                        ui.label(RichText::new(toast).size(12.0).color(Color32::from_rgb(251, 191, 36)));
                        if ui.small_button("×").clicked() {
                            self.status_toast = None;
                        }
                    });
                }

                match self.tab {
                    ActiveTab::Settings => self.render_settings(ui, tokens, &voice_st),
                    ActiveTab::Chat => self.render_chat(ui, tokens, &backend_st),
                }
            });
    }
}

impl PandaNativeApp {
    fn render_chat(&mut self, ui: &mut egui::Ui, tokens: ThemeTokens, backend_st: &backend::BackendStatus) {
        let composer_height = 88.0;
        let msg_height = (ui.available_height() - composer_height - 10.0).max(120.0);

        ScrollArea::vertical()
            .max_height(msg_height)
            .stick_to_bottom(true)
            .auto_shrink([false, false])
            .show(ui, |ui| {
                if self.messages.is_empty() {
                    ui.add_space(60.0);
                    ui.vertical_centered(|ui| {
                        draw_mini_panda(ui, tokens.accent, false);
                        ui.add_space(10.0);
                        ui.label(
                            RichText::new("Panda Studio Native")
                                .size(22.0)
                                .strong()
                                .color(tokens.text_primary),
                        );
                        ui.label(
                            RichText::new("100% Rust + egui · Không Electron · Không WebView2")
                                .size(12.5)
                                .color(tokens.text_muted),
                        );
                    });
                    return;
                }

                let mut speak_payload: Option<String> = None;
                for msg in &self.messages {
                    let is_user = msg.role == "user";
                    ui.with_layout(
                        if is_user {
                            Layout::right_to_left(Align::TOP)
                        } else {
                            Layout::left_to_right(Align::TOP)
                        },
                        |ui| {
                            let max_w = (ui.available_width() * 0.78).max(260.0);
                            Frame::NONE
                                .fill(if is_user {
                                    tokens.bg_user_bubble
                                } else {
                                    tokens.bg_card
                                })
                                .stroke(Stroke::new(1.0, tokens.border))
                                .corner_radius(CornerRadius::same(14))
                                .inner_margin(Margin::symmetric(13, 10))
                                .show(ui, |ui| {
                                    ui.set_max_width(max_w);
                                    ui.vertical(|ui| {
                                        ui.label(
                                            RichText::new(if is_user { "Bạn" } else { "Panda" })
                                                .size(11.0)
                                                .strong()
                                                .color(if is_user {
                                                    tokens.accent
                                                } else {
                                                    tokens.text_muted
                                                }),
                                        );
                                        ui.add_space(3.0);
                                        ui.add(
                                            egui::Label::new(
                                                RichText::new(&msg.content)
                                                    .size(13.5)
                                                    .color(tokens.text_primary),
                                            )
                                            .wrap()
                                            .selectable(true),
                                        );
                                        if !is_user {
                                            ui.add_space(6.0);
                                            ui.horizontal(|ui| {
                                                if ui.small_button("🔊 Voice").clicked() {
                                                    speak_payload = Some(msg.content.clone());
                                                }
                                                if ui.small_button("Copy").clicked() {
                                                    ui.ctx().copy_text(msg.content.clone());
                                                }
                                            });
                                        }
                                    });
                                });
                        },
                    );
                    ui.add_space(8.0);
                }

                if self.sending {
                    ui.horizontal(|ui| {
                        ui.spinner();
                        ui.label(
                            RichText::new("Panda đang suy nghĩ…")
                                .size(12.5)
                                .color(tokens.accent),
                        );
                    });
                }

                if let Some(txt) = speak_payload {
                    self.speak_text(&txt, None, None);
                }
            });

        ui.add_space(8.0);

        // Composer
        Frame::NONE
            .fill(tokens.bg_input)
            .stroke(Stroke::new(1.1, tokens.border))
            .corner_radius(CornerRadius::same(14))
            .inner_margin(Margin::same(10))
            .show(ui, |ui| {
                ui.horizontal_centered(|ui| {
                    let edit = ui.add_sized(
                        Vec2::new((ui.available_width() - 96.0).max(160.0), 54.0),
                        TextEdit::multiline(&mut self.composer)
                            .hint_text("Nhập tin nhắn… (Enter để gửi, Shift+Enter xuống dòng)")
                            .frame(false),
                    );
                    let enter_send = edit.has_focus()
                        && ui.input(|i| i.key_pressed(Key::Enter) && !i.modifiers.shift);
                    if enter_send {
                        self.composer = self.composer.trim_end_matches('\n').to_string();
                        self.send_current_message();
                    }

                    if self.sending {
                        if ui
                            .add_sized(Vec2::new(84.0, 36.0), egui::Button::new("■ Stop"))
                            .clicked()
                        {
                            if let Some(sid) = self.selected_session.clone() {
                                let base = backend_st.base_url.clone();
                                let tok = self.backend.token.clone();
                                std::thread::spawn(move || api::stop_session(&base, &tok, &sid));
                            }
                            self.sending = false;
                        }
                    } else if ui
                        .add_sized(
                            Vec2::new(84.0, 36.0),
                            egui::Button::new(RichText::new("Gửi ↑").strong())
                                .fill(tokens.accent)
                                .stroke(Stroke::NONE),
                        )
                        .clicked()
                    {
                        self.send_current_message();
                    }
                });
            });
    }

    fn render_settings(&mut self, ui: &mut egui::Ui, tokens: ThemeTokens, voice_st: &voice::VoiceStatus) {
        let mut changed = false;
        ScrollArea::vertical()
            .auto_shrink([false, false])
            .show(ui, |ui| {
                // 1. Appearance Card
                settings_card(ui, tokens, "Giao diện & Sakura", |ui| {
                    ui.label(RichText::new("Theme Palette").size(12.5).color(tokens.text_muted));
                    ui.horizontal_wrapped(|ui| {
                        for p in PaletteId::ALL {
                            let active = self.cfg.palette == *p;
                            if ui
                                .selectable_label(active, p.label())
                                .clicked()
                            {
                                self.cfg.palette = *p;
                                if p.is_sakura() {
                                    self.cfg.accent = AccentId::Sakura;
                                }
                                changed = true;
                            }
                        }
                    });

                    ui.add_space(8.0);
                    ui.label(RichText::new("Accent Color").size(12.5).color(tokens.text_muted));
                    ui.horizontal_wrapped(|ui| {
                        for a in AccentId::ALL {
                            let active = self.cfg.accent == *a;
                            if ui.selectable_label(active, a.label()).clicked() {
                                self.cfg.accent = *a;
                                changed = true;
                            }
                        }
                    });

                    ui.add_space(8.0);
                    ui.horizontal(|ui| {
                        ui.label(RichText::new("Hoa anh đào rơi nền:").size(12.5).color(tokens.text_muted));
                        for (m, lbl) in [
                            (SakuraMode::Auto, "Auto (Sakura)"),
                            (SakuraMode::On, "Luôn bật"),
                            (SakuraMode::Off, "Tắt"),
                        ] {
                            if ui.selectable_label(self.cfg.sakura_mode == m, lbl).clicked() {
                                self.cfg.sakura_mode = m;
                                changed = true;
                            }
                        }
                    });
                });

                ui.add_space(12.0);

                // 2. Panda Voice & Preview Card
                settings_card(ui, tokens, "Panda Voice & Nghe thử (Preview)", |ui| {
                    ui.horizontal(|ui| {
                        ui.label(RichText::new("Voice Engine:").size(12.5).color(tokens.text_muted));
                        for eng in [VoiceEngine::Edge, VoiceEngine::Gemini] {
                            if ui
                                .selectable_label(self.cfg.voice_engine == eng, eng.label())
                                .clicked()
                            {
                                self.cfg.voice_engine = eng;
                                changed = true;
                            }
                        }
                    });

                    ui.add_space(8.0);
                    let mut preview_pick: Option<(VoiceEngine, String)> = None;

                    if self.cfg.voice_engine == VoiceEngine::Edge {
                        ui.label(
                            RichText::new("Chọn giọng Edge Neural (bấm ▶ để nghe thử ngay)")
                                .size(12.0)
                                .color(tokens.text_muted),
                        );
                        ui.horizontal_wrapped(|ui| {
                            for (id, lbl) in EDGE_VOICES {
                                let active = self.cfg.edge_voice == *id;
                                ui.horizontal(|ui| {
                                    if ui.selectable_label(active, *lbl).clicked() {
                                        self.cfg.edge_voice = (*id).to_string();
                                        changed = true;
                                    }
                                    if ui.small_button("▶").on_hover_text("Nghe thử giọng này").clicked() {
                                        self.cfg.edge_voice = (*id).to_string();
                                        changed = true;
                                        preview_pick = Some((VoiceEngine::Edge, (*id).to_string()));
                                    }
                                });
                            }
                        });
                    } else {
                        ui.label(
                            RichText::new("Chọn giọng Gemini 2.5 Flash TTS (bấm ▶ để nghe thử ngay)")
                                .size(12.0)
                                .color(tokens.text_muted),
                        );
                        ui.horizontal_wrapped(|ui| {
                            for (id, lbl) in GEMINI_VOICES {
                                let active = self.cfg.gemini_voice == *id;
                                ui.horizontal(|ui| {
                                    if ui.selectable_label(active, *lbl).clicked() {
                                        self.cfg.gemini_voice = (*id).to_string();
                                        changed = true;
                                    }
                                    if ui.small_button("▶").on_hover_text("Nghe thử giọng này").clicked() {
                                        self.cfg.gemini_voice = (*id).to_string();
                                        changed = true;
                                        preview_pick = Some((VoiceEngine::Gemini, (*id).to_string()));
                                    }
                                });
                            }
                        });

                        ui.add_space(8.0);
                        ui.horizontal(|ui| {
                            ui.label(RichText::new("Gemini API Key:").size(12.5).color(tokens.text_muted));
                            let resp = ui.add(
                                TextEdit::singleline(&mut self.cfg.gemini_api_key)
                                    .password(!self.show_gemini_key)
                                    .hint_text("Dán Gemini API Key…")
                                    .desired_width(300.0),
                            );
                            if resp.changed() {
                                changed = true;
                            }
                            if ui.button(if self.show_gemini_key { "Ẩn" } else { "Hiện" }).clicked() {
                                self.show_gemini_key = !self.show_gemini_key;
                            }
                        });
                    }

                    ui.add_space(8.0);
                    ui.horizontal(|ui| {
                        ui.label(RichText::new("Tốc độ đọc:").size(12.5).color(tokens.text_muted));
                        for sp in VOICE_SPEEDS {
                            let active = (self.cfg.voice_speed - *sp).abs() < 0.05;
                            if ui.selectable_label(active, format!("{sp:.1}×")).clicked() {
                                self.cfg.voice_speed = *sp;
                                changed = true;
                            }
                        }
                        ui.add_space(16.0);
                        if ui
                            .checkbox(&mut self.cfg.voice_auto_read, "Tự động đọc khi AI trả lời xong")
                            .changed()
                        {
                            changed = true;
                        }
                    });

                    ui.add_space(10.0);
                    ui.label(RichText::new("Câu thử giọng (Preview)").size(12.0).color(tokens.text_muted));
                    ui.horizontal(|ui| {
                        ui.add(
                            TextEdit::singleline(&mut self.preview_text)
                                .desired_width((ui.available_width() - 110.0).max(200.0)),
                        );
                        if voice_st.playing || voice_st.loading {
                            if ui.button("■ Dừng").clicked() {
                                self.voice.stop();
                            }
                        } else if ui.button("▶ Nghe thử").clicked() {
                            self.speak_text(&self.preview_text, None, None);
                        }
                    });

                    ui.add_space(4.0);
                    if let Some(err) = &voice_st.error {
                        ui.label(RichText::new(err).size(11.5).color(Color32::from_rgb(248, 113, 113)));
                    } else {
                        ui.label(RichText::new(&voice_st.label).size(11.5).color(tokens.accent));
                    }

                    if let Some((eng, vid)) = preview_pick {
                        self.speak_text(&self.preview_text, Some(eng), Some(&vid));
                    }
                });
            });

        if changed {
            self.cfg.save();
        }
    }
}

fn settings_card(ui: &mut egui::Ui, tokens: ThemeTokens, title: &str, body: impl FnOnce(&mut egui::Ui)) {
    Frame::NONE
        .fill(tokens.bg_card)
        .stroke(Stroke::new(1.0, tokens.border))
        .corner_radius(CornerRadius::same(14))
        .inner_margin(Margin::same(16))
        .show(ui, |ui| {
            ui.set_min_width(ui.available_width());
            ui.label(RichText::new(title).size(14.5).strong().color(tokens.text_primary));
            ui.add_space(8.0);
            body(ui);
        });
}

fn draw_mini_panda(ui: &mut egui::Ui, accent: Color32, active: bool) {
    let (rect, _) = ui.allocate_exact_size(Vec2::splat(34.0), Sense::hover());
    let p = ui.painter();
    let c = rect.center();
    let bounce = if active {
        ((ui.input(|i| i.time) * 8.0).sin() as f32) * 1.6
    } else {
        0.0
    };
    let cy = c.y + bounce;
    // Ears
    p.circle_filled(Pos2::new(c.x - 10.0, cy - 10.0), 5.2, Color32::from_rgb(22, 26, 25));
    p.circle_filled(Pos2::new(c.x + 10.0, cy - 10.0), 5.2, Color32::from_rgb(22, 26, 25));
    // Head
    p.circle_filled(Pos2::new(c.x, cy + 1.0), 13.0, Color32::from_rgb(245, 248, 246));
    p.circle_stroke(Pos2::new(c.x, cy + 1.0), 13.0, Stroke::new(1.2, accent));
    // Eye patches
    p.circle_filled(Pos2::new(c.x - 5.0, cy), 3.6, Color32::from_rgb(22, 26, 25));
    p.circle_filled(Pos2::new(c.x + 5.0, cy), 3.6, Color32::from_rgb(22, 26, 25));
    // Eyes
    p.circle_filled(Pos2::new(c.x - 4.6, cy - 0.6), 1.4, accent);
    p.circle_filled(Pos2::new(c.x + 4.6, cy - 0.6), 1.4, accent);
    // Nose
    p.circle_filled(Pos2::new(c.x, cy + 4.2), 1.8, Color32::from_rgb(22, 26, 25));
}

fn install_vietnamese_fonts(ctx: &egui::Context) {
    let mut fonts = FontDefinitions::default();
    if let Ok(bytes) = fs::read(r"C:\Windows\Fonts\segoeui.ttf") {
        fonts
            .font_data
            .insert("segoeui".to_owned(), Arc::new(FontData::from_owned(bytes)));
        fonts
            .families
            .entry(FontFamily::Proportional)
            .or_default()
            .insert(0, "segoeui".to_owned());
    }
    if let Ok(bytes) = fs::read(r"C:\Windows\Fonts\consola.ttf") {
        fonts
            .font_data
            .insert("consola".to_owned(), Arc::new(FontData::from_owned(bytes)));
        fonts
            .families
            .entry(FontFamily::Monospace)
            .or_default()
            .insert(0, "consola".to_owned());
    }
    ctx.set_fonts(fonts);
}

fn load_window_icon() -> Option<Arc<egui::IconData>> {
    let bytes = include_bytes!("../../build/icon.png");
    let img = image::load_from_memory(bytes).ok()?.to_rgba8();
    let (w, h) = img.dimensions();
    Some(Arc::new(egui::IconData {
        rgba: img.into_raw(),
        width: w,
        height: h,
    }))
}

fn main() -> eframe::Result<()> {
    let mut viewport = egui::ViewportBuilder::default()
        .with_title("Panda Studio")
        .with_inner_size([1180.0, 780.0])
        .with_min_inner_size([760.0, 520.0]);
    if let Some(icon) = load_window_icon() {
        viewport = viewport.with_icon(icon);
    }

    let options = eframe::NativeOptions {
        viewport,
        ..Default::default()
    };

    eframe::run_native(
        "Panda Studio",
        options,
        Box::new(|cc| Ok(Box::new(PandaNativeApp::new(cc)))),
    )
}
