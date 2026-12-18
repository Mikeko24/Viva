mod ai;
mod local;
mod pdf;
mod secrets;
mod window_theme;
mod usage;
mod storage;

use secrets::TemporaryKeys;
use std::{collections::HashMap, sync::Mutex};
use tauri::Manager;

#[tauri::command]
async fn recognize_speech() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(|| {
        #[cfg(target_os = "windows")]
        {
            use std::process::Command;
            let script = r#"
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$recognizer = New-Object System.Speech.Recognition.SpeechRecognitionEngine
$recognizer.SetInputToDefaultAudioDevice()
$recognizer.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar))
$result = $recognizer.Recognize()
if ($null -ne $result) { [Console]::Out.Write($result.Text) }
$recognizer.Dispose()
"#;
            let output = Command::new("powershell.exe")
                .args(["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", script])
                .output()
                .map_err(|_| "Windows speech recognition could not start. Check that a microphone is connected.".to_string())?;
            if !output.status.success() {
                return Err("Windows could not access speech recognition. Check microphone privacy permissions, then try again.".to_string());
            }
            let text = String::from_utf8_lossy(&output.stdout).trim().to_string();
            if text.is_empty() { Err("No speech was detected. Try again or type your answer.".to_string()) } else { Ok(text) }
        }
        #[cfg(not(target_os = "windows"))]
        { Err("Windows speech recognition is only available in the Windows desktop app.".to_string()) }
    }).await.map_err(|_| "Speech recognition stopped unexpectedly.".to_string())?
}

#[tauri::command]
fn write_report(path: String, bytes: Vec<u8>) -> Result<(), String> {
    if !path.to_ascii_lowercase().ends_with(".pdf") { return Err("Choose a PDF filename".into()); }
    if bytes.len() < 100 || bytes.len() > 20_000_000 || !bytes.starts_with(b"%PDF-") { return Err("Report is invalid".into()); }
    std::fs::write(path, bytes).map_err(|_| "Could not save report. Choose another location".to_string())
}

pub fn run() {
    tauri::Builder::default()
      .plugin(tauri_plugin_dialog::init())
      .manage(TemporaryKeys(Mutex::new(HashMap::new())))
      .manage(local::LocalRuntime::default())
      .on_window_event(|window, event| {
          if matches!(event, tauri::WindowEvent::Destroyed) {
              if let Some(state) = window.app_handle().try_state::<local::LocalRuntime>() { local::shutdown(&state); }
          }
      })
      .invoke_handler(tauri::generate_handler![
          pdf::import_paper, pdf::paper_path, pdf::open_paper, storage::list_papers, storage::delete_paper,
          storage::list_sessions, storage::save_session, storage::delete_session,
          storage::has_consent, storage::grant_consent,
          secrets::set_key, secrets::has_key, secrets::remove_key, usage::openrouter_usage, window_theme::set_window_colors,
          ai::provider_request, ai::ai_request, local::local_status, local::import_local_model, local::test_local_model, write_report
          , recognize_speech
      ])
      .run(tauri::generate_context!())
      .expect("Could not start Viva");
}
