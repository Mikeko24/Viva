use std::{collections::HashMap, sync::Mutex};
use tauri::State;

pub struct TemporaryKeys(pub Mutex<HashMap<String, String>>);

fn entry(provider: &str) -> Result<keyring::Entry, String> {
    if !["gemini", "openrouter", "groq", "cloudflare", "nvidia", "huggingface", "cerebras", "mistral", "custom"].contains(&provider) { return Err("Unsupported provider".into()); }
    keyring::Entry::new("AI Thesis Panelist", provider).map_err(|_| "Windows credential storage is unavailable".into())
}

#[tauri::command]
pub fn set_key(provider: String, key: String, save: bool, state: State<'_, TemporaryKeys>) -> Result<(), String> {
    if key.trim().is_empty() { return Err("Enter an API key".into()); }
    entry(&provider)?;
    if save { entry(&provider)?.set_password(key.trim()).map_err(|_| "Could not save key in Windows Credential Manager".to_string())?; }
    else { let _ = entry(&provider)?.delete_credential(); }
    state.0.lock().map_err(|_| "Key storage unavailable")?.insert(provider, key.trim().to_owned());
    Ok(())
}

#[tauri::command]
pub fn has_key(provider: String, state: State<'_, TemporaryKeys>) -> Result<bool, String> {
    if state.0.lock().map_err(|_| "Key storage unavailable")?.contains_key(&provider) { return Ok(true); }
    Ok(entry(&provider)?.get_password().is_ok())
}

#[tauri::command]
pub fn remove_key(provider: String, state: State<'_, TemporaryKeys>) -> Result<(), String> {
    state.0.lock().map_err(|_| "Key storage unavailable")?.remove(&provider);
    let _ = entry(&provider)?.delete_credential();
    Ok(())
}

pub fn get_key(provider: &str, state: &State<'_, TemporaryKeys>) -> Result<String, String> {
    if let Some(key) = state.0.lock().map_err(|_| "Key storage unavailable")?.get(provider) { return Ok(key.clone()); }
    entry(provider)?.get_password().map_err(|_| "Add a provider key in Settings".into())
}

#[cfg(test)]
mod tests {
    #[test]
    fn windows_credential_round_trip() {
        let name = format!("test-{}", uuid::Uuid::new_v4());
        let entry = keyring::Entry::new("AI Thesis Panelist test", &name).unwrap();
        entry.set_password("temporary-test-value").unwrap();
        assert_eq!(entry.get_password().unwrap(), "temporary-test-value");
        entry.delete_credential().unwrap();
        assert!(entry.get_password().is_err());
    }
}
