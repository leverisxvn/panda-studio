use serde_json::{json, Value};
use std::time::Duration;

#[derive(Debug, Clone)]
pub struct SessionItem {
    pub id: String,
    pub title: String,
    pub model: String,
}

#[derive(Debug, Clone)]
pub struct ChatMessage {
    pub id: String,
    pub role: String,
    pub content: String,
}

pub fn list_sessions(base_url: &str, token: &str) -> Result<Vec<SessionItem>, String> {
    let url = format!("{base_url}/api/studio/sessions?limit=80");
    let resp = ureq::get(&url)
        .timeout(Duration::from_secs(8))
        .set("Authorization", &format!("Bearer {token}"))
        .call()
        .map_err(|e| format!("Load sessions failed: {e}"))?;
    let val: Value = resp.into_json().map_err(|e| e.to_string())?;
    let arr = val["sessions"]
        .as_array()
        .or_else(|| val.as_array())
        .cloned()
        .unwrap_or_default();

    let mut out = Vec::new();
    for item in arr {
        let id = item["id"].as_str().unwrap_or_default().to_string();
        if id.is_empty() {
            continue;
        }
        let title = item["title"]
            .as_str()
            .filter(|s| !s.trim().is_empty())
            .unwrap_or("New Chat")
            .to_string();
        let model = item["model"].as_str().unwrap_or("").to_string();
        out.push(SessionItem { id, title, model });
    }
    Ok(out)
}

pub fn create_session(base_url: &str, token: &str, title: Option<&str>) -> Result<SessionItem, String> {
    let url = format!("{base_url}/api/studio/sessions");
    let body = match title {
        Some(t) if !t.trim().is_empty() => json!({ "title": t.trim() }),
        _ => json!({}),
    };
    let resp = ureq::post(&url)
        .timeout(Duration::from_secs(8))
        .set("Authorization", &format!("Bearer {token}"))
        .set("Content-Type", "application/json")
        .send_json(body)
        .map_err(|e| format!("Create session failed: {e}"))?;
    let val: Value = resp.into_json().map_err(|e| e.to_string())?;
    let sess = if val["session"].is_object() {
        &val["session"]
    } else {
        &val
    };
    let id = sess["id"]
        .as_str()
        .ok_or_else(|| "Missing session id".to_string())?
        .to_string();
    let t = sess["title"]
        .as_str()
        .filter(|s| !s.trim().is_empty())
        .unwrap_or("New Chat")
        .to_string();
    let model = sess["model"].as_str().unwrap_or("").to_string();
    Ok(SessionItem { id, title: t, model })
}

pub fn delete_session(base_url: &str, token: &str, session_id: &str) -> Result<(), String> {
    let url = format!("{base_url}/api/studio/sessions/{session_id}");
    ureq::delete(&url)
        .timeout(Duration::from_secs(8))
        .set("Authorization", &format!("Bearer {token}"))
        .call()
        .map_err(|e| format!("Delete failed: {e}"))?;
    Ok(())
}

pub fn fetch_messages(
    base_url: &str,
    token: &str,
    session_id: &str,
) -> Result<Vec<ChatMessage>, String> {
    let url = format!(
        "{base_url}/api/studio/sessions/conversations/{session_id}/messages/paginated?limit=150"
    );
    let resp = ureq::get(&url)
        .timeout(Duration::from_secs(8))
        .set("Authorization", &format!("Bearer {token}"))
        .call()
        .map_err(|e| format!("Load messages failed: {e}"))?;
    let val: Value = resp.into_json().map_err(|e| e.to_string())?;
    let arr = val["messages"].as_array().cloned().unwrap_or_default();
    let mut out = Vec::new();
    for m in arr {
        let role = m["display_role"]
            .as_str()
            .or_else(|| m["role"].as_str())
            .unwrap_or("assistant")
            .to_string();
        if role == "tool" || role == "system" {
            continue;
        }
        let content = extract_text(&m["content"]);
        if content.trim().is_empty() {
            continue;
        }
        let id = m["id"]
            .as_str()
            .map(str::to_string)
            .or_else(|| m["id"].as_i64().map(|n| n.to_string()))
            .unwrap_or_else(|| format!("m-{}", out.len()));
        out.push(ChatMessage { id, role, content });
    }
    Ok(out)
}

pub fn run_chat_turn(
    base_url: &str,
    token: &str,
    session_id: &str,
    input: &str,
) -> Result<(), String> {
    let url = format!("{base_url}/api/studio/chat-run/runs");
    ureq::post(&url)
        .timeout(Duration::from_secs(180))
        .set("Authorization", &format!("Bearer {token}"))
        .set("Content-Type", "application/json")
        .send_json(json!({
            "session_id": session_id,
            "input": input,
            "wait": true
        }))
        .map_err(|e| format!("Send failed: {e}"))?;
    Ok(())
}

pub fn stop_session(base_url: &str, token: &str, session_id: &str) {
    let url = format!("{base_url}/api/studio/sessions/{session_id}/stop");
    let _ = ureq::post(&url)
        .timeout(Duration::from_secs(5))
        .set("Authorization", &format!("Bearer {token}"))
        .call();
}

fn extract_text(v: &Value) -> String {
    if let Some(s) = v.as_str() {
        return s.to_string();
    }
    if let Some(arr) = v.as_array() {
        let mut buf = String::new();
        for part in arr {
            if let Some(t) = part["text"].as_str() {
                if !buf.is_empty() {
                    buf.push('\n');
                }
                buf.push_str(t);
            } else if let Some(s) = part.as_str() {
                if !buf.is_empty() {
                    buf.push('\n');
                }
                buf.push_str(s);
            }
        }
        return buf;
    }
    String::new()
}
