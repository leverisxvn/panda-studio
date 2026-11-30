use base64::Engine as _;
use rodio::{Decoder, OutputStream, Sink};
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::io::Cursor;
use std::sync::{Arc, Mutex};
use std::time::Duration;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum VoiceEngine {
    Edge,
    Gemini,
}

impl VoiceEngine {
    pub fn label(self) -> &'static str {
        match self {
            VoiceEngine::Edge => "Edge Neural (Miễn phí)",
            VoiceEngine::Gemini => "Gemini 2.5 Flash TTS",
        }
    }
}

pub const EDGE_VOICES: &[(&str, &str)] = &[
    ("vi-VN-HoaiMyNeural", "Hoài My (VN Nữ)"),
    ("vi-VN-NamMinhNeural", "Nam Minh (VN Nam)"),
    ("en-US-AriaNeural", "Aria (EN)"),
    ("en-US-GuyNeural", "Guy (EN)"),
    ("zh-CN-XiaoyiNeural", "Xiaoyi (ZH)"),
];

pub const GEMINI_VOICES: &[(&str, &str)] = &[
    ("Kore", "Kore (Nữ ấm)"),
    ("Aoede", "Aoede (Nữ dịu)"),
    ("Zephyr", "Zephyr (Nữ sáng)"),
    ("Puck", "Puck (Nam trẻ)"),
    ("Charon", "Charon (Nam trầm)"),
    ("Fenrir", "Fenrir (Nam rõ)"),
];

pub const VOICE_SPEEDS: &[f32] = &[0.9, 1.0, 1.2, 1.4];

#[derive(Debug, Clone)]
pub struct VoiceStatus {
    pub playing: bool,
    pub loading: bool,
    pub label: String,
    pub error: Option<String>,
}

pub struct VoicePlayer {
    pub status: Arc<Mutex<VoiceStatus>>,
    stop_flag: Arc<Mutex<u64>>,
    tx: std::sync::mpsc::Sender<AudioCmd>,
}

enum AudioCmd {
    PlayBytes(Vec<u8>, f32, u64),
    Stop,
}

impl VoicePlayer {
    pub fn new() -> Self {
        let status = Arc::new(Mutex::new(VoiceStatus {
            playing: false,
            loading: false,
            label: "Sẵn sàng".to_string(),
            error: None,
        }));
        let stop_flag = Arc::new(Mutex::new(0u64));
        let (tx, rx) = std::sync::mpsc::channel::<AudioCmd>();

        let st_bg = Arc::clone(&status);
        let flag_bg = Arc::clone(&stop_flag);
        std::thread::spawn(move || {
            let Ok((_stream, handle)) = OutputStream::try_default() else {
                if let Ok(mut s) = st_bg.lock() {
                    s.error = Some("Không mở được thiết bị âm thanh Windows".to_string());
                }
                return;
            };
            let mut active_sink: Option<Sink> = None;

            loop {
                match rx.recv_timeout(Duration::from_millis(120)) {
                    Ok(AudioCmd::Stop) => {
                        if let Some(sink) = active_sink.take() {
                            sink.stop();
                        }
                        if let Ok(mut s) = st_bg.lock() {
                            s.playing = false;
                            s.loading = false;
                            s.label = "Đã dừng".to_string();
                        }
                    }
                    Ok(AudioCmd::PlayBytes(bytes, speed, gen)) => {
                        if *flag_bg.lock().unwrap() != gen {
                            continue;
                        }
                        if let Some(sink) = active_sink.take() {
                            sink.stop();
                        }
                        match Decoder::new(Cursor::new(bytes)) {
                            Ok(src) => {
                                if let Ok(sink) = Sink::try_new(&handle) {
                                    sink.set_speed(speed.clamp(0.5, 2.0));
                                    sink.append(src);
                                    active_sink = Some(sink);
                                    if let Ok(mut s) = st_bg.lock() {
                                        s.loading = false;
                                        s.playing = true;
                                        s.error = None;
                                    }
                                }
                            }
                            Err(e) => {
                                if let Ok(mut s) = st_bg.lock() {
                                    s.loading = false;
                                    s.playing = false;
                                    s.error = Some(format!("Audio decode error: {e}"));
                                }
                            }
                        }
                    }
                    Err(std::sync::mpsc::RecvTimeoutError::Timeout) => {
                        if let Some(sink) = &active_sink {
                            if sink.empty() {
                                active_sink = None;
                                if let Ok(mut s) = st_bg.lock() {
                                    s.playing = false;
                                    s.loading = false;
                                    s.label = "Sẵn sàng".to_string();
                                }
                            }
                        }
                    }
                    Err(std::sync::mpsc::RecvTimeoutError::Disconnected) => break,
                }
            }
        });

        Self {
            status,
            stop_flag,
            tx,
        }
    }

    pub fn snapshot(&self) -> VoiceStatus {
        self.status
            .lock()
            .map(|s| s.clone())
            .unwrap_or(VoiceStatus {
                playing: false,
                loading: false,
                label: "Sẵn sàng".to_string(),
                error: None,
            })
    }

    pub fn stop(&self) {
        if let Ok(mut f) = self.stop_flag.lock() {
            *f = f.wrapping_add(1);
        }
        let _ = self.tx.send(AudioCmd::Stop);
    }

    pub fn speak(
        &self,
        text: String,
        engine: VoiceEngine,
        edge_voice: String,
        gemini_voice: String,
        gemini_key: String,
        speed: f32,
        base_url: String,
        token: String,
    ) {
        let cleaned = clean_text(&text);
        if cleaned.is_empty() {
            return;
        }
        let gen = {
            let mut f = self.stop_flag.lock().unwrap();
            *f = f.wrapping_add(1);
            *f
        };
        let _ = self.tx.send(AudioCmd::Stop);

        if let Ok(mut s) = self.status.lock() {
            s.loading = true;
            s.playing = false;
            s.error = None;
            s.label = match engine {
                VoiceEngine::Edge => format!("Đang tải Edge · {edge_voice}…"),
                VoiceEngine::Gemini => format!("Đang tải Gemini · {gemini_voice}…"),
            };
        }

        let status = Arc::clone(&self.status);
        let flag = Arc::clone(&self.stop_flag);
        let tx = self.tx.clone();

        std::thread::spawn(move || {
            let result = match engine {
                VoiceEngine::Gemini => {
                    if !gemini_key.trim().is_empty() {
                        fetch_gemini_wav(&cleaned, &gemini_voice, gemini_key.trim())
                    } else {
                        fetch_edge_mp3(&base_url, &token, &cleaned, &edge_voice, speed)
                    }
                }
                VoiceEngine::Edge => fetch_edge_mp3(&base_url, &token, &cleaned, &edge_voice, speed),
            };

            if *flag.lock().unwrap() != gen {
                return;
            }

            match result {
                Ok((bytes, tag)) => {
                    if let Ok(mut s) = status.lock() {
                        s.label = format!("Đang phát · {tag}");
                        s.error = None;
                    }
                    let _ = tx.send(AudioCmd::PlayBytes(bytes, speed, gen));
                }
                Err(err) => {
                    if let Ok(mut s) = status.lock() {
                        s.loading = false;
                        s.playing = false;
                        s.error = Some(err);
                        s.label = "Lỗi tổng hợp giọng".to_string();
                    }
                }
            }
        });
    }
}

fn fetch_edge_mp3(
    base_url: &str,
    token: &str,
    text: &str,
    voice: &str,
    rate: f32,
) -> Result<(Vec<u8>, String), String> {
    let pct = ((rate - 1.0) * 100.0).round() as i32;
    let rate_str = if pct >= 0 {
        format!("+{pct}%")
    } else {
        format!("{pct}%")
    };
    let url = format!("{base_url}/api/studio/tts/synthesize");
    let resp = ureq::post(&url)
        .timeout(Duration::from_secs(14))
        .set("Authorization", &format!("Bearer {token}"))
        .set("Content-Type", "application/json")
        .send_json(json!({
            "provider": "edge",
            "text": text,
            "options": {
                "baseUrl": "/api/tts/proxy",
                "voice": voice,
                "rate": rate_str,
                "pitch": "+0Hz"
            }
        }))
        .map_err(|e| format!("Edge TTS lỗi: {e}"))?;

    let mut bytes = Vec::new();
    use std::io::Read;
    resp.into_reader()
        .take(8 * 1024 * 1024)
        .read_to_end(&mut bytes)
        .map_err(|e| format!("Đọc audio Edge lỗi: {e}"))?;
    if bytes.len() < 128 {
        return Err("Edge TTS trả về audio rỗng".to_string());
    }
    let short = EDGE_VOICES
        .iter()
        .find(|(id, _)| *id == voice)
        .map(|(_, lbl)| *lbl)
        .unwrap_or(voice);
    Ok((bytes, format!("Edge · {short}")))
}

fn fetch_gemini_wav(text: &str, voice: &str, api_key: &str) -> Result<(Vec<u8>, String), String> {
    let url = format!(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key={api_key}"
    );
    let resp = ureq::post(&url)
        .timeout(Duration::from_secs(20))
        .set("Content-Type", "application/json")
        .send_json(json!({
            "contents": [{ "parts": [{ "text": text }] }],
            "generationConfig": {
                "responseModalities": ["AUDIO"],
                "speechConfig": {
                    "voiceConfig": {
                        "prebuiltVoiceConfig": { "voiceName": voice }
                    }
                }
            }
        }))
        .map_err(|e| format!("Gemini TTS lỗi: {e}"))?;

    let v: serde_json::Value = resp
        .into_json()
        .map_err(|e| format!("Parse Gemini JSON lỗi: {e}"))?;
    let b64 = v["candidates"][0]["content"]["parts"]
        .as_array()
        .and_then(|arr| {
            arr.iter().find_map(|p| {
                p["inlineData"]["data"]
                    .as_str()
                    .or_else(|| p["inline_data"]["data"].as_str())
            })
        })
        .ok_or_else(|| "Gemini trả về audio rỗng".to_string())?;

    let pcm = base64::engine::general_purpose::STANDARD
        .decode(b64)
        .map_err(|e| format!("Decode base64 PCM lỗi: {e}"))?;
    Ok((pcm_to_wav(&pcm, 24000), format!("Gemini · {voice}")))
}

fn pcm_to_wav(pcm: &[u8], sample_rate: u32) -> Vec<u8> {
    let len = pcm.len() as u32;
    let mut wav = Vec::with_capacity(44 + pcm.len());
    wav.extend_from_slice(b"RIFF");
    wav.extend_from_slice(&(36 + len).to_le_bytes());
    wav.extend_from_slice(b"WAVE");
    wav.extend_from_slice(b"fmt ");
    wav.extend_from_slice(&16u32.to_le_bytes());
    wav.extend_from_slice(&1u16.to_le_bytes());
    wav.extend_from_slice(&1u16.to_le_bytes());
    wav.extend_from_slice(&sample_rate.to_le_bytes());
    wav.extend_from_slice(&(sample_rate * 2).to_le_bytes());
    wav.extend_from_slice(&2u16.to_le_bytes());
    wav.extend_from_slice(&16u16.to_le_bytes());
    wav.extend_from_slice(b"data");
    wav.extend_from_slice(&len.to_le_bytes());
    wav.extend_from_slice(pcm);
    wav
}

fn clean_text(raw: &str) -> String {
    let mut out = String::with_capacity(raw.len());
    let mut in_code = false;
    for line in raw.lines() {
        let t = line.trim();
        if t.starts_with("```") {
            in_code = !in_code;
            continue;
        }
        if in_code {
            continue;
        }
        let cleaned = t.replace(['*', '#', '`', '>'], " ");
        if !cleaned.trim().is_empty() {
            out.push_str(cleaned.trim());
            out.push(' ');
        }
    }
    out.chars().take(1200).collect::<String>().trim().to_string()
}
