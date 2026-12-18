use std::{fs::{self, OpenOptions}, io::Write};
use tauri::AppHandle;

// Lifecycle events only. Prompts, answers, model output, and API keys never enter this log.
pub fn event(app: &AppHandle, message: &str) -> Result<(), String> {
    let dir = crate::storage::data_dir(app)?.join("logs");
    fs::create_dir_all(&dir).map_err(|_| "Cannot create local runtime log".to_string())?;
    let mut file = OpenOptions::new().create(true).append(true).open(dir.join("local-runtime.log"))
      .map_err(|_| "Cannot write local runtime log".to_string())?;
    writeln!(file, "{message}").map_err(|_| "Cannot write local runtime log".to_string())
}
