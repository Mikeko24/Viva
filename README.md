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

## Screenshots

Screenshots use fictional sample data.

### Overview
![Viva overview](docs/screenshots/overview.png)

### Defense practice
![Practice question and Paper Evidence rail](docs/screenshots/practice.png)

### History
![Practice history](docs/screenshots/history.png)

### Settings
![Viva settings](docs/screenshots/settings.png)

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
