mod log;
mod model;
mod runtime;

use serde::Serialize;
use serde_json::{json, Value};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, State};

pub const MODEL_FILE: &str = "Qwen_Qwen3.5-2B-Q4_K_M.gguf";
pub struct LocalRuntime(pub Arc<Mutex<Option<runtime::Process>>>);

impl Default for LocalRuntime {
    fn default() -> Self { Self(Arc::new(Mutex::new(None))) }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalStatus { model_file: String, model_id: String, model_found: bool, runtime_found: bool, available: bool, loaded: bool, message: String }

#[tauri::command]
pub fn local_status(app: AppHandle, state: State<'_, LocalRuntime>) -> LocalStatus {
    let selected = std::env::current_exe().ok().and_then(|exe| model::location(&app, &exe).ok());
    let (model_file, model_id) = selected.as_ref().map(|(_, m)| (m.file_name.clone(), m.id.clone()))
      .unwrap_or_else(|| (MODEL_FILE.into(), MODEL_FILE.into()));
    let paths = runtime::paths(&app, &model_id).ok();
    let model_found = paths.as_ref().is_some_and(|p| p.model.is_file());
    let runtime_found = paths.as_ref().is_some_and(|p| p.server.is_file());
    let available = model_found && runtime_found;
    let loaded = state.0.lock().map(|mut guard| guard.as_mut().is_some_and(|process| process.model_id == model_id && runtime::is_ready(process))).unwrap_or(false);
    let message = if !model_found && !runtime_found { "Model and local runtime are missing. Import a GGUF file and launch the portable app with its runtime folder." }
      else if !model_found { "Model file is missing. Import a GGUF file below." }
      else if !runtime_found { "Local runtime is missing beside this executable. Use the portable app with its runtime folder." }
      else if loaded { "Local model loaded on this device." }
      else { "Model file found. Test it before practice." };
    let _ = log::event(&app, "status checked");
    LocalStatus { model_file, model_id, model_found, runtime_found, available, loaded, message: message.into() }
}

#[tauri::command]
pub async fn import_local_model(app: AppHandle, state: State<'_, LocalRuntime>, path: String) -> Result<LocalStatus, String> {
    if let Ok(mut guard) = state.0.lock() {
        if let Some(mut process) = guard.take() { let _ = process.child.kill(); let _ = process.child.wait(); }
    }
    tauri::async_runtime::spawn_blocking({
        let app = app.clone();
        move || model::import(&app, std::path::Path::new(&path))
    }).await.map_err(|_| "Could not import the local model".to_string())??;
    Ok(local_status(app, state))
}

pub async fn request(app: AppHandle, state: State<'_, LocalRuntime>, model: &str, prompt: &str) -> Result<String, String> {
    if model.is_empty() { return Err("This session has no local model selection".into()); }
    let (port, token) = tauri::async_runtime::spawn_blocking({
        let inner = state.0.clone(); let app = app.clone(); let model = model.to_owned();
        move || runtime::ensure_started(&app, &inner, &model)
    }).await.map_err(|_| "Local runtime could not start".to_string())??;
    let _ = app.emit("local-model-progress", json!({"step":4,"label":"Checking a model response"}));
    let client = reqwest::Client::builder().timeout(std::time::Duration::from_secs(240)).no_proxy().build()
      .map_err(|_| "Local runtime connection failed".to_string())?;
    let response = client.post(format!("http://127.0.0.1:{port}/v1/chat/completions"))
      .bearer_auth(token)
      .json(&json!({"model":model,"messages":[{"role":"user","content":prompt}],"temperature":0.1,
        "max_tokens":950,"reasoning_effort":"none","chat_template_kwargs":{"enable_thinking":false},
        "response_format":{"type":"json_object"}}))
      .send().await.map_err(|error| {
          let _ = log::event(&app, &format!("request transport failed: {error}"));
          "Local model stopped or timed out. Check available memory and retry.".to_string()
      })?;
    if !response.status().is_success() { return Err("Local model request failed. Retry after testing the model in Settings.".into()); }
    let body: Value = response.json().await.map_err(|_| "Local model returned an invalid response. Retry.".to_string())?;
    body.pointer("/choices/0/message/content").and_then(Value::as_str).filter(|s| !s.trim().is_empty())
      .map(str::to_owned).ok_or_else(|| "Local model returned an empty response. Retry.".to_string())
}

#[tauri::command]
pub async fn test_local_model(app: AppHandle, state: State<'_, LocalRuntime>) -> Result<(), String> {
    let _ = app.emit("local-model-progress", json!({"step":1,"label":"Checking model and runtime files"}));
    let selected = std::env::current_exe().map_err(|_| "Cannot locate application folder".to_string())?;
    let (_, selected) = model::location(&app, &selected)?;
    let raw = request(app, state, &selected.id, "Return only this JSON: {\"ok\":true}").await?;
    if serde_json::from_str::<Value>(&raw).ok().and_then(|v| v.get("ok").and_then(Value::as_bool)) == Some(true) { Ok(()) }
    else { Err("Local model returned an invalid test response. Retry.".into()) }
}

pub fn shutdown(state: &LocalRuntime) {
    if let Ok(mut guard) = state.0.lock() {
        if let Some(mut process) = guard.take() { let _ = process.child.kill(); let _ = process.child.wait(); }
    }
}
