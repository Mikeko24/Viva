use super::MODEL_FILE;
use crate::storage;
use serde::{Deserialize, Serialize};
use std::{fs, io::{Read, Write}, path::{Path, PathBuf}};
use tauri::AppHandle;
use uuid::Uuid;

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SelectedModel { pub id: String, pub file_name: String }

fn selection_path(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(storage::data_dir(app)?.join("local-model.json"))
}

pub fn selected(app: &AppHandle) -> Result<Option<SelectedModel>, String> {
    let path = selection_path(app)?;
    if !path.exists() { return Ok(None); }
    let bytes = fs::read(path).map_err(|_| "Cannot read the selected local model".to_string())?;
    serde_json::from_slice(&bytes).map(Some).map_err(|_| "Selected local model settings are invalid".to_string())
}

pub fn location(app: &AppHandle, executable: &Path) -> Result<(PathBuf, SelectedModel), String> {
    if let Some(model) = selected(app)? {
        if !model.id.starts_with("model-") || !model.id.ends_with(".gguf") || model.id.contains(['/', '\\']) {
            return Err("Selected local model settings are invalid".into());
        }
        return Ok((storage::data_dir(app)?.join("models").join(&model.id), model));
    }
    let root = executable.parent().ok_or("Cannot locate the application folder")?;
    Ok((root.join("models").join(MODEL_FILE), SelectedModel { id: MODEL_FILE.into(), file_name: MODEL_FILE.into() }))
}

pub fn path_for_id(app: &AppHandle, executable: &Path, id: &str) -> Result<PathBuf, String> {
    if id == MODEL_FILE {
        let root = executable.parent().ok_or("Cannot locate the application folder")?;
        return Ok(root.join("models").join(MODEL_FILE));
    }
    if !id.starts_with("model-") || !id.ends_with(".gguf") || id.contains(['/', '\\']) {
        return Err("This session has an invalid local model selection".into());
    }
    Ok(storage::data_dir(app)?.join("models").join(id))
}

pub fn import(app: &AppHandle, path: &Path) -> Result<SelectedModel, String> {
    import_into(&storage::data_dir(app)?, path)
}

fn import_into(data: &Path, path: &Path) -> Result<SelectedModel, String> {
    let file_name = path.file_name().and_then(|name| name.to_str()).ok_or("Choose a valid GGUF model file")?;
    if !file_name.to_ascii_lowercase().ends_with(".gguf") { return Err("Choose a .gguf model file".into()); }
    let mut source = fs::File::open(path).map_err(|_| "Cannot open the selected model file".to_string())?;
    let mut magic = [0u8; 4];
    source.read_exact(&mut magic).map_err(|_| "Selected model file is incomplete".to_string())?;
    if &magic != b"GGUF" { return Err("Selected file is not a GGUF model".into()); }
    let folder = data.join("models");
    fs::create_dir_all(&folder).map_err(|_| "Cannot create the local models folder".to_string())?;
    let model = SelectedModel { id: format!("model-{}.gguf", Uuid::new_v4()), file_name: file_name.into() };
    let temporary = folder.join(format!("{}.partial", model.id));
    let destination = folder.join(&model.id);
    let result = (|| {
        let mut output = fs::File::create(&temporary).map_err(|_| "Cannot save the local model".to_string())?;
        output.write_all(&magic).map_err(|_| "Cannot save the local model".to_string())?;
        std::io::copy(&mut source, &mut output).map_err(|_| "Cannot copy the local model. Check free disk space".to_string())?;
        output.sync_all().map_err(|_| "Cannot finish saving the local model".to_string())?;
        fs::rename(&temporary, &destination).map_err(|_| "Cannot finish saving the local model".to_string())?;
        let config = serde_json::to_vec(&model).map_err(|_| "Cannot save local model settings".to_string())?;
        fs::write(data.join("local-model.json"), config).map_err(|_| "Cannot save local model settings".to_string())?;
        Ok(())
    })();
    if result.is_err() { let _ = fs::remove_file(&temporary); let _ = fs::remove_file(&destination); }
    result.map(|_| model)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn import_copies_gguf_and_preserves_original() {
        let root = std::env::temp_dir().join(format!("panelist-model-test-{}", Uuid::new_v4()));
        fs::create_dir_all(&root).unwrap();
        let source = root.join("sample.gguf");
        fs::write(&source, b"GGUFsample bytes").unwrap();
        let data = root.join("data");
        let selected = import_into(&data, &source).unwrap();
        assert_eq!(selected.file_name, "sample.gguf");
        assert_eq!(fs::read(data.join("models").join(selected.id)).unwrap(), b"GGUFsample bytes");
        assert_eq!(fs::read(&source).unwrap(), b"GGUFsample bytes");
        assert!(data.join("local-model.json").is_file());
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn import_rejects_non_gguf_content() {
        let root = std::env::temp_dir().join(format!("panelist-model-test-{}", Uuid::new_v4()));
        fs::create_dir_all(&root).unwrap();
        let source = root.join("wrong.gguf");
        fs::write(&source, b"not a model").unwrap();
        assert!(import_into(&root.join("data"), &source).is_err());
        assert!(!root.join("data").exists());
        fs::remove_dir_all(root).unwrap();
    }
}
