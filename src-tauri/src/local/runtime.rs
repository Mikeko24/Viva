use super::{log, model, MODEL_FILE};
use std::{io::{Read, Write}, net::{TcpListener, TcpStream}, path::PathBuf, process::{Child, Command, Stdio}, sync::{Arc, Mutex}, thread, time::{Duration, Instant}};
#[cfg(windows)]
use std::os::windows::process::CommandExt;
use tauri::{AppHandle, Emitter};
use uuid::Uuid;

pub struct Process { pub child: Child, pub model_id: String, port: u16, token: String }
pub struct Paths { pub model: PathBuf, pub server: PathBuf }

pub fn paths(app: &AppHandle, model_id: &str) -> Result<Paths, String> {
    let executable = std::env::current_exe().map_err(|_| "Cannot locate the application folder".to_string())?;
    let mut paths = paths_from_exe(&executable)?;
    paths.model = model::path_for_id(app, &executable, model_id)?;
    #[cfg(debug_assertions)]
    {
        let dev_root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).parent()
            .ok_or("Cannot locate project folder")?.join("portable-test");
        if !paths.server.is_file() { paths.server = dev_root.join("runtime").join("llama-server.exe"); }
        if !paths.model.is_file() && model_id == MODEL_FILE {
            paths.model = dev_root.join("models").join(MODEL_FILE);
        }
    }
    Ok(paths)
}

fn paths_from_exe(executable: &std::path::Path) -> Result<Paths, String> {
    let root = executable.parent().ok_or_else(|| "Cannot locate the application folder".to_string())?;
    Ok(Paths { model: root.join("models").join(MODEL_FILE), server: root.join("runtime").join("llama-server.exe") })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn model_and_runtime_paths_follow_moved_executable() {
        let first = paths_from_exe(std::path::Path::new("D:/portable-test/app.exe")).unwrap();
        let moved = paths_from_exe(std::path::Path::new("E:/moved/app.exe")).unwrap();
        assert!(first.model.ends_with(format!("models/{MODEL_FILE}")));
        assert!(moved.model.ends_with(format!("models/{MODEL_FILE}")));
        assert_ne!(first.model, moved.model);
        assert!(moved.server.ends_with("runtime/llama-server.exe"));
    }
}

fn healthy(port: u16) -> bool {
    let address = format!("127.0.0.1:{port}");
    let Ok(mut stream) = TcpStream::connect_timeout(&address.parse().unwrap(), Duration::from_millis(500)) else { return false };
    let _ = stream.set_read_timeout(Some(Duration::from_millis(500)));
    if stream.write_all(b"GET /health HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n").is_err() { return false; }
    let mut buf = [0u8; 256];
    let Ok(n) = stream.read(&mut buf) else { return false };
    String::from_utf8_lossy(&buf[..n]).contains("200 OK")
}

pub fn is_ready(process: &mut Process) -> bool {
    process.child.try_wait().ok().flatten().is_none() && healthy(process.port)
}

pub fn ensure_started(app: &AppHandle, inner: &Arc<Mutex<Option<Process>>>, model_id: &str) -> Result<(u16, String), String> {
    let mut guard = inner.lock().map_err(|_| "Local runtime is unavailable".to_string())?;
    if let Some(process) = guard.as_mut() {
        if process.model_id == model_id && is_ready(process) {
            let _ = app.emit("local-model-progress", serde_json::json!({"step":2,"label":"Bundled runtime is running"}));
            let _ = app.emit("local-model-progress", serde_json::json!({"step":3,"label":"Model is loaded"}));
            return Ok((process.port, process.token.clone()));
        }
        let _ = log::event(app, "previous runtime unavailable; restarting");
        let _ = process.child.kill(); let _ = process.child.wait(); *guard = None;
    }
    let paths = paths(app, model_id)?;
    if !paths.model.is_file() { return Err("Selected local model file is missing. Import a GGUF file in Settings.".into()); }
    if !paths.server.is_file() { return Err("Local runtime is missing. Put the runtime folder beside this app or launch the portable app.".into()); }
    let listener = TcpListener::bind("127.0.0.1:0").map_err(|_| "Cannot reserve a local model port".to_string())?;
    let port = listener.local_addr().map_err(|_| "Cannot reserve a local model port".to_string())?.port();
    drop(listener);
    let token = Uuid::new_v4().to_string();
    let _ = app.emit("local-model-progress", serde_json::json!({"step":2,"label":"Starting bundled runtime"}));
    let mut command = Command::new(&paths.server);
    command.current_dir(paths.server.parent().unwrap())
      .args(["--model", paths.model.to_str().ok_or("Invalid model path")?, "--host", "127.0.0.1", "--port", &port.to_string(),
        "--ctx-size", "4096", "--n-gpu-layers", "0", "--parallel", "1", "--no-webui", "--no-slots", "--offline", "--log-disable", "--api-key", &token])
      .stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null());
    // llama-server is a console executable; suppress its window for both tests and practice.
    #[cfg(windows)]
    command.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    let child = command.spawn()
      .map_err(|_| "Local runtime could not start. Check the bundled files and Windows runtime requirements.".to_string())?;
    let mut process = Process { child, port, token, model_id: model_id.into() };
    let _ = log::event(app, "runtime starting");
    let _ = app.emit("local-model-progress", serde_json::json!({"step":3,"label":"Loading model into memory"}));
    let start = Instant::now();
    while start.elapsed() < Duration::from_secs(90) {
        if healthy(port) { let result = (port, process.token.clone()); *guard = Some(process); let _ = log::event(app, "runtime ready"); return Ok(result); }
        if let Some(exit) = process.child.try_wait().map_err(|_| "Local runtime stopped unexpectedly".to_string())? {
            let _ = log::event(app, "runtime exited during model load");
            return Err(if exit.code() == Some(-1073741801) { "Local model ran out of memory. Close other applications and retry.".into() }
              else { "Local model could not load. Check the model file and available memory.".into() });
        }
        thread::sleep(Duration::from_millis(250));
    }
    let _ = process.child.kill(); let _ = process.child.wait();
    let _ = log::event(app, "runtime load timed out");
    Err("Local model took too long to load. Check available memory and retry.".into())
}
