//! Token persistence via the OS credential vault (Windows Credential
//! Manager / keychain). The session JSON blob is stored under the
//! "LinguaPulse" service; failures degrade to "no saved session".

use serde::{Deserialize, Serialize};

const SERVICE: &str = "LinguaPulse";
const ACCOUNT: &str = "desktop-session";

/// Saved client session: server origin plus cloud token.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct StoredSession {
    pub server_url: String,
    pub token: String,
}

pub fn save_session(session: &StoredSession) -> Result<(), String> {
    let entry = keyring::Entry::new(SERVICE, ACCOUNT)
        .map_err(|error| format!("凭据库不可用：{error}"))?;
    let json = serde_json::to_string(session).map_err(|error| format!("会话序列化失败：{error}"))?;
    entry.set_password(&json).map_err(|error| format!("会话保存失败：{error}"))
}

/// Returns the stored session, or None when absent/unreadable.
pub fn load_session() -> Option<StoredSession> {
    let entry = keyring::Entry::new(SERVICE, ACCOUNT).ok()?;
    let json = match entry.get_password() {
        Ok(value) => value,
        Err(keyring::Error::NoEntry) => return None,
        Err(error) => {
            eprintln!("会话读取失败：{error}");
            return None;
        }
    };
    match serde_json::from_str(&json) {
        Ok(session) => Some(session),
        Err(error) => {
            eprintln!("会话内容无效：{error}");
            None
        }
    }
}

pub fn clear_session() {
    match keyring::Entry::new(SERVICE, ACCOUNT) {
        Ok(entry) => {
            // A missing entry is fine — clearing an empty vault is a no-op.
            if let Err(error) = entry.delete_credential()
                && !matches!(error, keyring::Error::NoEntry)
            {
                eprintln!("会话清除失败：{error}");
            }
        }
        Err(error) => eprintln!("凭据库不可用：{error}"),
    }
}

/// Saved client preferences: TTS voice override and playback speed. Kept in
/// the same OS vault as the session (no plaintext files, survives restarts).
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct StoredPrefs {
    #[serde(default)]
    pub tts_voice: String,
    #[serde(default = "default_speed")]
    pub tts_speed: f64,
}

fn default_speed() -> f64 {
    1.0
}

const PREFS_ACCOUNT: &str = "desktop-prefs";

pub fn save_prefs(prefs: &StoredPrefs) -> Result<(), String> {
    let entry = keyring::Entry::new(SERVICE, PREFS_ACCOUNT)
        .map_err(|error| format!("凭据库不可用：{error}"))?;
    let json = serde_json::to_string(prefs).map_err(|error| format!("偏好序列化失败：{error}"))?;
    entry
        .set_password(&json)
        .map_err(|error| format!("偏好保存失败：{error}"))
}

/// Returns the stored preferences, or None when absent/unreadable.
pub fn load_prefs() -> Option<StoredPrefs> {
    let entry = keyring::Entry::new(SERVICE, PREFS_ACCOUNT).ok()?;
    let json = match entry.get_password() {
        Ok(value) => value,
        Err(keyring::Error::NoEntry) => return None,
        Err(error) => {
            eprintln!("偏好读取失败：{error}");
            return None;
        }
    };
    match serde_json::from_str(&json) {
        Ok(prefs) => Some(prefs),
        Err(error) => {
            eprintln!("偏好内容无效：{error}");
            None
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn session_json_round_trips() {
        let session = StoredSession {
            server_url: "https://example.com".to_owned(),
            token: "tok-123".to_owned(),
        };
        let json = serde_json::to_string(&session).expect("serialize");
        let parsed: StoredSession = serde_json::from_str(&json).expect("deserialize");
        assert_eq!(parsed.server_url, session.server_url);
        assert_eq!(parsed.token, session.token);
    }
}
