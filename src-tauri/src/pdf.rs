use crate::storage::{self, Paper};
use std::{fs, path::Path};
use tauri::AppHandle;
use uuid::Uuid;

#[tauri::command]
pub fn import_paper(app: AppHandle, path: String, version: String) -> Result<Paper, String> {
    let source = Path::new(&path);
    if source.extension().and_then(|x| x.to_str()).map(|x| x.eq_ignore_ascii_case("pdf")) != Some(true) { return Err("Choose a PDF file".into()); }
    let metadata = fs::metadata(source).map_err(|_| "Cannot read selected file".to_string())?;
    if metadata.len() > 50_000_000 { return Err("This PDF is over 50 MB. Choose a smaller searchable copy".into()); }
    let pages = pdf_extract::extract_text_by_pages(source).map_err(|_| "This PDF could not be read. Export a searchable PDF and try again".to_string())?;
    if pages.is_empty() || pages.iter().any(|p| p.split_whitespace().count() < 15) {
        return Err("Some pages have too little searchable text. Export a searchable PDF or run OCR before importing".into());
    }
    let title = source.file_stem().and_then(|x| x.to_str()).unwrap_or("Untitled paper").replace(['_', '-'], " ");
    let id = Uuid::new_v4().to_string();
    let papers_dir = storage::data_dir(&app)?.join("papers");
    fs::create_dir_all(&papers_dir).map_err(|_| "Cannot save PDF".to_string())?;
    fs::copy(source, papers_dir.join(format!("{id}.pdf"))).map_err(|_| "Cannot save PDF".to_string())?;
    let paper = Paper { id, title, version: version.trim().to_owned(), page_count: pages.len(), pages, added_at: chrono_now() };
    if let Err(e) = storage::save_paper(&app, &paper) { let _ = fs::remove_file(papers_dir.join(format!("{}.pdf", paper.id))); return Err(e); }
    Ok(paper)
}

fn chrono_now() -> String { std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap_or_default().as_millis().to_string() }

#[tauri::command]
pub fn paper_path(app: AppHandle, id: String) -> Result<String, String> {
    if !storage::list_papers(app.clone())?.iter().any(|p| p.id == id) { return Err("Paper not found".into()); }
    Ok(storage::data_dir(&app)?.join("papers").join(format!("{id}.pdf")).to_string_lossy().into_owned())
}

#[tauri::command]
pub fn open_paper(app: AppHandle, id: String) -> Result<(), String> {
    let path = paper_path(app, id)?;
    std::process::Command::new("explorer.exe").arg(path).spawn().map_err(|_| "Could not open the PDF in Windows".to_string())?;
    Ok(())
}

#[cfg(test)]
mod tests {
    #[test]
    fn searchable_fixture_has_page_text_and_blank_fixture_does_not() {
        let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../tests/fixtures");
        let pages = pdf_extract::extract_text_by_pages(root.join("searchable.pdf")).unwrap();
        assert_eq!(pages.len(), 1);
        assert!(pages[0].contains("structured questionnaire"));
        let blank = pdf_extract::extract_text_by_pages(root.join("unreadable.pdf")).unwrap();
        assert!(blank.iter().all(|p| p.split_whitespace().count() < 15));
    }
}
