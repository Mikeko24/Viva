use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf};
use tauri::{AppHandle, Manager};

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Paper {
    pub id: String,
    pub title: String,
    pub version: String,
    pub page_count: usize,
    pub pages: Vec<String>,
    pub added_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Session {
    pub id: String,
    pub paper_id: String,
    pub updated_at: String,
    pub data: serde_json::Value,
}

pub fn data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let executable = std::env::current_exe().map_err(|_| "Cannot locate application folder".to_string())?;
    let normal = app.path().app_data_dir().map_err(|_| "Cannot locate app data directory".to_string())?;
    let path = resolve_data_dir(&executable, normal)?;
    fs::create_dir_all(&path).map_err(|_| "Cannot create app data directory".to_string())?;
    Ok(path)
}

fn resolve_data_dir(executable: &std::path::Path, normal: PathBuf) -> Result<PathBuf, String> {
    let root = executable.parent().ok_or_else(|| "Cannot locate application folder".to_string())?;
    Ok(if root.join("portable-test.marker").is_file() { root.join("data") } else { normal })
}

pub fn db(app: &AppHandle) -> Result<Connection, String> {
    let conn = Connection::open(data_dir(app)?.join("panelist.sqlite"))
        .map_err(|_| "Cannot open local history".to_string())?;
    initialize_schema(&conn)?;
    Ok(conn)
}

fn initialize_schema(conn: &Connection) -> Result<(), String> {
    conn.execute_batch("PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
      CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL);
      INSERT INTO schema_version(version) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM schema_version);
      CREATE TABLE IF NOT EXISTS papers (id TEXT PRIMARY KEY, title TEXT NOT NULL, version TEXT NOT NULL, page_count INTEGER NOT NULL, pages_json TEXT NOT NULL, added_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, paper_id TEXT NOT NULL REFERENCES papers(id) ON DELETE CASCADE, updated_at TEXT NOT NULL, data_json TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS consent (paper_id TEXT NOT NULL REFERENCES papers(id) ON DELETE CASCADE, provider TEXT NOT NULL, PRIMARY KEY(paper_id, provider));")
      .map_err(|_| "Cannot migrate local history".to_string())?;
    Ok(())
}

#[tauri::command]
pub fn list_papers(app: AppHandle) -> Result<Vec<Paper>, String> {
    let conn = db(&app)?;
    let mut stmt = conn.prepare("SELECT id,title,version,page_count,pages_json,added_at FROM papers ORDER BY added_at DESC").map_err(|_| "Cannot read papers".to_string())?;
    let rows = stmt.query_map([], |row| {
        let pages_json: String = row.get(4)?;
        Ok(Paper { id: row.get(0)?, title: row.get(1)?, version: row.get(2)?, page_count: row.get::<_, i64>(3)? as usize,
            pages: serde_json::from_str(&pages_json).unwrap_or_default(), added_at: row.get(5)? })
    }).map_err(|_| "Cannot read papers".to_string())?;
    rows.collect::<rusqlite::Result<Vec<_>>>().map_err(|_| "Cannot read papers".to_string())
}

pub fn save_paper(app: &AppHandle, paper: &Paper) -> Result<(), String> {
    db(app)?.execute("INSERT INTO papers VALUES (?1,?2,?3,?4,?5,?6)", params![paper.id,paper.title,paper.version,paper.page_count,serde_json::to_string(&paper.pages).unwrap(),paper.added_at])
        .map_err(|_| "Cannot save paper".to_string())?;
    Ok(())
}

#[tauri::command]
pub fn delete_paper(app: AppHandle, id: String) -> Result<(), String> {
    let mut conn = db(&app)?;
    let transaction = conn.transaction().map_err(|_| "Cannot delete paper".to_string())?;
    transaction.execute("DELETE FROM papers WHERE id=?1", [id.as_str()]).map_err(|_| "Cannot delete paper".to_string())?;
    let path = data_dir(&app)?.join("papers").join(format!("{id}.pdf"));
    match fs::remove_file(path) {
        Ok(()) => {},
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => {},
        Err(_) => return Err("Cannot remove the saved PDF. Close the file and retry deletion".to_string()),
    }
    transaction.commit().map_err(|_| "Cannot delete paper".to_string())?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn schema_is_idempotent_and_deleting_paper_cascades_history_and_consent() {
        let conn = Connection::open_in_memory().unwrap();
        initialize_schema(&conn).unwrap();
        initialize_schema(&conn).unwrap();
        let version: i64 = conn.query_row("SELECT version FROM schema_version", [], |row| row.get(0)).unwrap();
        assert_eq!(version, 1);
        conn.execute("INSERT INTO papers VALUES ('p','Paper','Draft 1',1,'[\"text\"]','today')", []).unwrap();
        conn.execute("INSERT INTO sessions VALUES ('s','p','today','{}')", []).unwrap();
        conn.execute("INSERT INTO consent VALUES ('p','gemini')", []).unwrap();
        conn.execute("DELETE FROM papers WHERE id='p'", []).unwrap();
        for table in ["papers", "sessions", "consent"] {
            let count: i64 = conn.query_row(&format!("SELECT count(*) FROM {table}"), [], |row| row.get(0)).unwrap();
            assert_eq!(count, 0, "{table} should be empty");
        }
    }

    #[test]
    fn portable_data_follows_executable_folder() {
        let root = std::env::temp_dir().join(format!("panelist-path-test-{}", uuid::Uuid::new_v4()));
        let first = root.join("first"); let moved = root.join("moved");
        std::fs::create_dir_all(&first).unwrap();
        std::fs::write(first.join("portable-test.marker"), "").unwrap();
        assert_eq!(resolve_data_dir(&first.join("app.exe"), root.join("normal")).unwrap(), first.join("data"));
        std::fs::rename(&first, &moved).unwrap();
        assert_eq!(resolve_data_dir(&moved.join("app.exe"), root.join("normal")).unwrap(), moved.join("data"));
        std::fs::remove_dir_all(&root).unwrap();
    }
}

#[tauri::command]
pub fn list_sessions(app: AppHandle) -> Result<Vec<Session>, String> {
    let conn = db(&app)?;
    let mut stmt = conn.prepare("SELECT id,paper_id,updated_at,data_json FROM sessions ORDER BY updated_at DESC").map_err(|_| "Cannot read sessions".to_string())?;
    let rows = stmt.query_map([], |row| {
        let data_json: String = row.get(3)?;
        Ok(Session { id: row.get(0)?, paper_id: row.get(1)?, updated_at: row.get(2)?, data: serde_json::from_str(&data_json).unwrap_or_default() })
    }).map_err(|_| "Cannot read sessions".to_string())?;
    rows.collect::<rusqlite::Result<Vec<_>>>().map_err(|_| "Cannot read sessions".to_string())
}

#[tauri::command]
pub fn save_session(app: AppHandle, session: Session) -> Result<(), String> {
    db(&app)?.execute("INSERT INTO sessions VALUES (?1,?2,?3,?4) ON CONFLICT(id) DO UPDATE SET updated_at=excluded.updated_at,data_json=excluded.data_json",
      params![session.id,session.paper_id,session.updated_at,session.data.to_string()]).map_err(|_| "Cannot save session".to_string())?;
    Ok(())
}

#[tauri::command]
pub fn delete_session(app: AppHandle, id: String) -> Result<(), String> {
    db(&app)?.execute("DELETE FROM sessions WHERE id=?1", [id]).map_err(|_| "Cannot delete session".to_string())?;
    Ok(())
}

#[tauri::command]
pub fn has_consent(app: AppHandle, paper_id: String, provider: String) -> Result<bool, String> {
    Ok(db(&app)?.query_row("SELECT count(*) FROM consent WHERE paper_id=?1 AND provider=?2", params![paper_id,provider], |r| r.get::<_,i64>(0)).map_err(|_| "Cannot read consent".to_string())? > 0)
}

#[tauri::command]
pub fn grant_consent(app: AppHandle, paper_id: String, provider: String) -> Result<(), String> {
    db(&app)?.execute("INSERT OR IGNORE INTO consent VALUES (?1,?2)", params![paper_id,provider]).map_err(|_| "Cannot save consent".to_string())?;
    Ok(())
}
