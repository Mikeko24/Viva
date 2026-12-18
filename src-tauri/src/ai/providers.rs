use serde_json::{json, Value};
use std::time::Duration;

pub async fn request(provider: &str, model: &str, key: &str, prompt: &str, endpoint: Option<&str>) -> Result<String, String> {
    if model.is_empty() || model.len() > 100 || !model.chars().all(|c| c.is_ascii_alphanumeric() || ".-_/:+@".contains(c)) {
        return Err("Choose a supported model identifier".into());
    }
    let client = reqwest::Client::builder().timeout(Duration::from_secs(75)).build().map_err(|_| "Network setup failed".to_string())?;
    let response = match provider {
        "gemini" => client.post(format!("https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"))
          .header("x-goog-api-key", key)
          .json(&json!({"contents":[{"role":"user","parts":[{"text":prompt}]}],"generationConfig":{"responseMimeType":"application/json"}}))
          .send().await,
        "openrouter" => client.post("https://openrouter.ai/api/v1/chat/completions")
          .bearer_auth(key)
          .json(&json!({"model":model,"messages":[{"role":"user","content":prompt}],"response_format":{"type":"json_object"}}))
          .send().await,
        "groq" => client.post("https://api.groq.com/openai/v1/chat/completions")
          .bearer_auth(key)
          .json(&json!({"model":model,"messages":[{"role":"user","content":prompt}],"response_format":{"type":"json_object"}}))
          .send().await,
        "cloudflare" | "nvidia" | "huggingface" | "cerebras" | "mistral" => {
          let url = match provider {
            "cloudflare" => {
              let id = endpoint.ok_or("Enter your Cloudflare account ID in Settings")?;
              if id.len() != 32 || !id.chars().all(|c| c.is_ascii_hexdigit()) { return Err("Enter a valid Cloudflare account ID".into()); }
              format!("https://api.cloudflare.com/client/v4/accounts/{id}/ai/v1/chat/completions")
            },
            "nvidia" => "https://integrate.api.nvidia.com/v1/chat/completions".into(),
            "huggingface" => "https://router.huggingface.co/v1/chat/completions".into(),
            "cerebras" => "https://api.cerebras.ai/v1/chat/completions".into(),
            _ => "https://api.mistral.ai/v1/chat/completions".into(),
          };
          client.post(url).bearer_auth(key)
            .json(&json!({"model":model,"messages":[{"role":"user","content":prompt}],"response_format":{"type":"json_object"}}))
            .send().await
        },
        "custom" => {
          let base = endpoint.ok_or_else(|| "Add a custom provider URL in Settings".to_string())?.trim_end_matches('/');
          client.post(format!("{base}/chat/completions"))
            .bearer_auth(key)
            .json(&json!({"model":model,"messages":[{"role":"user","content":prompt}],"response_format":{"type":"json_object"}}))
            .send().await
        },
        _ => return Err("Unsupported provider".into()),
    }.map_err(|_| "Network request failed. Check your connection and retry".to_string())?;
    let status = response.status();
    if !status.is_success() {
        return Err(match status.as_u16() {
            401 | 403 => "The API key was rejected. Check it in Settings".into(),
            400 => "The provider rejected the key or model request. Check both in Settings".into(),
            429 => "Provider quota reached. Try later or change model or provider".into(),
            404 => "Model unavailable. Choose another model in Settings".into(),
            _ => "Provider request failed. Retry or choose another model".into(),
        });
    }
    let body: Value = response.json().await.map_err(|_| "Provider returned an unreadable response".to_string())?;
    let text = match provider {
        "gemini" => body.pointer("/candidates/0/content/parts/0/text").and_then(Value::as_str),
        _ => body.pointer("/choices/0/message/content").and_then(Value::as_str),
    }.ok_or_else(|| "Provider returned an empty response".to_string())?;
    Ok(text.to_owned())
}

