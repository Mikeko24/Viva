use crate::secrets::{self, TemporaryKeys};
use serde::{Deserialize, Serialize};
use tauri::State;

#[derive(Deserialize, Serialize)]
pub struct DailyRequests {
    used: u64,
    limit: u64,
    remaining: u64,
}

#[derive(Deserialize, Serialize)]
pub struct KeyUsage {
    usage: f64,
    limit: Option<f64>,
    limit_remaining: Option<f64>,
    limit_reset: Option<String>,
    free_model_daily_requests: Option<DailyRequests>,
}

#[derive(Deserialize)]
struct KeyResponse { data: KeyUsage }

#[tauri::command]
pub async fn openrouter_usage(keys: State<'_, TemporaryKeys>) -> Result<KeyUsage, String> {
    let key = secrets::get_key("openrouter", &keys)?;
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(15))
        .redirect(reqwest::redirect::Policy::none())
        .build().map_err(|_| "Could not initialize usage check")?;
    let response = client.get("https://openrouter.ai/api/v1/key")
        .bearer_auth(key).send().await
        .map_err(|_| "Could not reach OpenRouter. Check your connection and retry.")?;
    if !response.status().is_success() {
        return Err(if response.status() == reqwest::StatusCode::UNAUTHORIZED {
            "OpenRouter rejected this key. Reconnect your key and retry."
        } else { "OpenRouter usage is unavailable. Try again later." }.into());
    }
    response.json::<KeyResponse>().await.map(|r| r.data)
        .map_err(|_| "OpenRouter returned an unreadable usage response.".into())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn parses_uncapped_key() {
        let response: KeyResponse = serde_json::from_str(r#"{"data":{"usage":0.25,"limit":null,"limit_remaining":null,"limit_reset":null,"free_model_daily_requests":{"used":2,"limit":10,"remaining":8}}"#).unwrap();
        assert!(response.data.limit.is_none());
        assert_eq!(response.data.free_model_daily_requests.unwrap().remaining, 8);
    }
}
