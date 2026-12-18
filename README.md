<p align="center">
  <img src="public/favicon.svg" width="96" alt="Viva logo">
</p>
<h1 align="center">Viva</h1>
<p align="center">Practice your thesis defense with questions and feedback grounded in your own paper.</p>
<p align="center">
  <a href="https://github.com/Mikeko24/Viva/releases/latest">Download for Windows</a> ·
  <a href="LICENSE-MIT">MIT</a> · <a href="LICENSE-APACHE">Apache 2.0</a>
</p>

## Overview

Viva is a Windows desktop application for thesis and capstone defense rehearsal. Import a searchable PDF, practice answering a panelist’s questions, and review feedback with references to your paper. Sessions and reports stay on your device.

## Features

- Import searchable PDFs and keep separate paper revisions.
- Practice study-specific questions and follow-ups with typed answers, optional voice input, and read-aloud controls.
- Review accuracy, completeness, and clarity coaching with verified paper excerpts and page references.
- Resume paused sessions, review practice history and priorities, and export PDF reports.
- Connect your own Gemini, OpenRouter, Groq, Cloudflare, NVIDIA, Hugging Face, Cerebras, Mistral, or compatible custom API provider.
- Use a compatible local GGUF model through the bundled-runtime portable build. Local AI requires no API key or network access.
- Customize appearance, text size, and reduced motion. Saved API keys use Windows Credential Manager.

## Install

1. Open [Releases](https://github.com/Mikeko24/Viva/releases) and download the latest Windows x64 `Viva_*_x64-setup.exe`.
2. Run the installer and launch Viva. Windows may show a SmartScreen warning because the installer is unsigned.
3. Microsoft Edge WebView2 Runtime is required. Install it from Microsoft if it is missing.

## Use Viva

1. Open **My Papers** and add a searchable PDF. Scanned pages need OCR before import.
2. Open **Settings**, choose a provider and model, and enter your API key. Test the connection. Provider pricing and quotas vary.
3. Open **Practice**, choose your paper and focus, and consent to sending paper passages and answers to your selected provider.
4. Answer the question and follow-up. Review the coaching and evidence, then continue or pause.
5. Open **History** to review sessions and export a PDF report.

Local AI is available when the llama.cpp runtime and a compatible GGUF model are present beside the executable. The standard installer does not bundle a model. See the portable build instructions below.

## Build from source

Requirements include Windows, Node.js and npm, Rust with the MSVC toolchain, Microsoft C++ Build Tools, and WebView2.

```powershell
git clone https://github.com/Mikeko24/Viva.git
cd Viva
npm ci
npm run tauri dev
```

```powershell
npm run lint
npm run test
npm run build
npm run tauri build
```

The NSIS installer is generated under `src-tauri/target/release/bundle/nsis/`.

### Portable build

`npm run portable:build` creates a one-folder test build under `portable-test/`. The script currently expects `G:\models\Qwen_Qwen3.5-2B-Q4_K_M.gguf` and downloads a pinned Windows CPU llama.cpp runtime. Adjust the model source in `scripts/build-portable.ps1` for your environment. The script copies and verifies the model without changing the original.

Launch `portable-test/Viva.exe` with its runtime and models folders intact. Portable data is stored beside the executable. Saved API keys remain in Windows Credential Manager and are shared with the installed app. Model and runtime licenses are included in the portable folder.

## AI sources and providers

Viva supports two ways to run questions and feedback. Choose **Local AI** or **API provider** in Settings.

### API providers

| Provider | Setup |
| --- | --- |
| Gemini | Enter a Google Gemini API key and select a Gemini model. |
| OpenRouter | Enter an OpenRouter key and select a model ID. Free models may have rate limits. |
| Groq | Enter a Groq key and choose a supported model. |
| Cloudflare Workers AI | Enter a Workers AI API token and the 32-character Cloudflare account ID. |
| NVIDIA | Enter an NVIDIA API key for the selected NIM model. |
| Hugging Face | Enter a Hugging Face token with inference access. |
| Cerebras | Enter a Cerebras API key and select an available model. |
| Mistral | Enter a Mistral API key and choose a model available to your plan. |
| Custom | Enter a provider name, an HTTPS OpenAI-compatible base URL, a model ID, and an API key. Viva calls the base URL's chat completions endpoint. |

Select a preset or enter a custom model ID, connect the key, then use **Test connection**. Model availability, pricing, quotas, and data policies depend on the provider. A successful connection test confirms the selected configuration can respond at that time.

With **Save key securely** enabled, Windows Credential Manager stores the key. Otherwise the key lasts until Viva closes. Viva asks for consent before sending a paper's passages and answers to the selected provider. Review that provider's data-use terms before sharing sensitive research.

### Local AI

Local AI runs through a local llama.cpp server and a compatible GGUF model. It needs no API key and keeps prompts and answers on the device. It does not automatically switch to a cloud provider.

1. Build the portable package using the instructions below, or supply the compatible llama.cpp runtime in the `runtime/` folder beside the executable. The standard installer does not include the runtime or model.
2. In **Settings**, select **Local AI**. Use **Select model file** to import a GGUF file if the default model is missing or you want a different one.
3. Choose **Test local model**. Viva checks the runtime and loads the model to test a response. A valid GGUF header alone does not guarantee compatibility.
4. Start a practice session after the test succeeds. Keep the runtime folder and its required DLLs beside the executable.

Importing copies the model into Viva's local data folder and leaves the original intact. Ensure enough disk space and RAM for the model. The included portable build script uses a CPU-only runtime. Larger models may load or respond slowly.

Changing the AI source in Settings affects new sessions. Existing sessions retain their original source and model. Practice offers a way to return to the original source or start a new local session while preserving the paused API session.

## How scoring works

Viva provides AI-assisted coaching on each practice round. The selected model evaluates the student's answer and, when present, the follow-up answer against the question and relevant passages from the imported paper. Scores are estimates for rehearsal and have no official grading weight.

### The three criteria

Each criterion receives a whole-number score from 0 to 5 and a written reason.

| Criterion | What the model assesses |
| --- | --- |
| Accuracy | Whether the student's claims agree with the paper and are supported by its passages. A 0 means no supported answer was given. A 5 indicates a correct answer. |
| Completeness | How much of the question and follow-up the student addressed. A 0 means the questions were not answered. A 5 indicates all key parts were covered. |
| Clarity | How clearly and specifically the student explains the answer. A 0 means there is no explanation. A 5 indicates a clear, specific explanation. |

Intermediate scores reflect partial performance. The model uses the question, answers, and retrieved passages to choose the scores and explain them. A polished paper does not earn credit for a student's vague response.

### Evidence and validation

1. Viva retrieves up to three relevant passages from the paper for assessment using overlap with words in the question and answers.
2. The model returns scores, reasons, short quotes from the student's answers, strengths, gaps, an improvement suggestion, and IDs of supporting passages.
3. Viva checks that scores are integers within 0–5, reasons are present, credited quotes occur in the student's answers, and passage IDs refer to passages supplied to the model. Text matching ignores case and normalizes whitespace.
4. Passage excerpts are checked against the extracted text on their stated PDF pages. An accuracy score of 3 or higher requires at least one verified passage. Positive strengths or any score of 3 or higher require a credited student quote.
5. If validation fails, Viva requests one corrected assessment. If that also fails, the round is not given a saved score and the student can retry.

These checks establish that quotes and passages exist. They cannot guarantee that the model interpreted the student's reasoning or the paper correctly. Review the reasons and page excerpts when deciding what to improve.

### Unanswered questions

When both responses are empty or match recognized expressions of uncertainty such as “I don't know,” the prompt requests accuracy 0, completeness 0, clarity at most 1, and no strengths. Validation rejects scores above 1 for accuracy or completeness, above 2 for clarity, or any strengths for recognized non-answers. The model can still make mistakes with unfamiliar wording. Older saved feedback without credited quotes is corrected to 0 accuracy, 0 completeness, and 1 clarity when both responses match the non-answer rule.

### Reading results and history

The round snapshot shows the equally weighted mean of accuracy, completeness, and clarity, rounded to one decimal place. For example, scores of 4, 3, and 5 produce 4.0/5. Individual score cards include the model's reasons, and the feedback identifies strengths, gaps, suggested improvements, and verified paper support when available.

History averages each criterion across the latest attempt in each reviewed round and rounds each average to the nearest whole number. Unreviewed rounds do not contribute. A retry replaces the earlier attempt for these summary calculations while the saved attempts remain available in the session detail and PDF report.

Practice priorities use the latest attempt from each reviewed round. Viva collects gaps and improvement suggestions, followed by accuracy and completeness reasons, removes duplicate entries, and displays up to three priorities. PDF reports include round scores, reasons, answers, evidence, and available priorities.

## Privacy and limitations

Paper passages and answers are sent to the selected API provider after per-paper consent. Local AI runs on the device. Sessions, PDFs, and preferences are stored locally. API keys are never included in reports. AI scores are coaching estimates, and model availability depends on the provider. PDFs must contain sufficient searchable text on each page.

## Project structure

- `src/app` and `src/features` contain the shell, feature screens, and action coordination.
- `src/domain` defines shared contracts and rules.
- `src/services` handles retrieval, AI prompts, validation, speech, and reports.
- `src-tauri` contains native PDF import, SQLite storage, credential storage, provider requests, and local inference integration.
- `tests` contains automated tests and browser fixtures.

## License

Viva is dual-licensed under **MIT OR Apache-2.0**. You may choose either license for your use. See [LICENSE-MIT](LICENSE-MIT) and [LICENSE-APACHE](LICENSE-APACHE). Dependencies retain their own licenses.
