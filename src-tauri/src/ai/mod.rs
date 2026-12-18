pub mod providers;
use crate::secrets::{self, TemporaryKeys};
use crate::local::{self, LocalRuntime};
use tauri::{AppHandle, State};

#[tauri::command]
pub async fn provider_request(provider: String, model: String, prompt: String, state: State<'_, TemporaryKeys>) -> Result<String, String> {
    if prompt.len() > 45_000 { return Err("Request is too large. Try a shorter paper section".into()); }
    let key = secrets::get_key(&provider, &state)?;
    providers::request(&provider, &model, &key, &prompt, None).await
}

#[tauri::command]
pub async fn ai_request(source: String, provider: String, model: String, prompt: String, endpoint: Option<String>,
    app: AppHandle, keys: State<'_, TemporaryKeys>, runtime: State<'_, LocalRuntime>) -> Result<String, String> {
    if prompt.len() > 45_000 { return Err("Request is too large. Try a shorter paper section".into()); }
    match source.as_str() {
        "local" => local::request(app, runtime, &model, &prompt).await,
        "api" => { let key = secrets::get_key(&provider, &keys)?; providers::request(&provider, &model, &key, &prompt, endpoint.as_deref()).await },
        _ => Err("Choose an AI source in Settings".into()),
    }
}
