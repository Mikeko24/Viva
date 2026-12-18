# Build goal prompt

Develop the complete **Viva** Windows desktop application in `D:\App Planning`.

Before making implementation decisions, read these three files in full and treat them as the project objectives and constraints:

1. `D:\App Planning\PRD.md`
2. `D:\App Planning\UI-UX-Direction.md`
3. `D:\App Planning\AGENTS.md`

Also inspect the supplied visual reference at `C:\Temp\TEMPFO~1\codex-clipboard-8d1d3acb-f0b7-4135-96a4-11facba5cd77.png`. Use it as the target for the overview's layout language: narrow sidebar, quiet gray canvas, compact header, rounded white content areas, and one dark priority panel. Translate the content to thesis practice. Keep the defense screen focused on the question, answer, and paper evidence.

## Stack and architecture

Use **Tauri 2 + Rust + React + TypeScript + Vite + Tailwind CSS**. Use SQLite for local history and a Windows-backed secret store for saved provider keys. Implement Gemini and OpenRouter behind a provider interface. Keep PDF extraction, passage retrieval, evidence validation, practice orchestration, scoring, persistence, export, and UI in their owning modules as required by `AGENTS.md`. Do not create a hosted backend or account system for the first release.

Check the installed toolchain and project files before adding dependencies. Verify the current APIs and versions of dependencies from their official documentation when needed. Set up a reproducible development and build workflow and document it in `README.md`.

## Design skills and visual review

Apply all design skills selected for this project:

- `C:\Users\mhyko\.codex\skills\taste-skill-v1\SKILL.md` (`design-taste-frontend-v1`)
- `C:\Users\mhyko\.codex\skills\apple-design\SKILL.md` (`apple-design`)
- `C:\Users\mhyko\.codex\skills\playwright-cli\SKILL.md` (`playwright-cli`)

Read the skills before using them. Follow their applicable instructions while prioritizing the PRD, UI direction, and direct user decisions. Read the relevant Apple reference pages before claiming guideline support. Apply accessible contrast, text sizing, keyboard navigation, visible focus, resizable layouts, dark mode, and reduced motion. Use the reference image as inspiration for layout, not as permission to reproduce unreadable small text or irrelevant dashboard metrics.

Use **Playwright CLI** against the running Vite frontend to inspect real rendered screens and interactions. View the overview, paper library, provider setup, practice, feedback, history, settings, and empty/error states at regular and narrow window sizes, plus dark and reduced-motion modes. Use snapshots and screenshots where visual inspection is needed. Fix observed spacing, overflow, hierarchy, interaction, and copy inconsistencies, then inspect the affected screens again. Playwright review of the web frontend does not replace a real Tauri desktop run: also launch the Windows app and verify native file dialogs, secure key storage, SQLite persistence after restart, and PDF export.

## Required product behavior

Deliver the full first-release flow in the PRD: import and validate searchable PDFs; keep separate paper versions; connect a user-provided Gemini or OpenRouter key; explain provider data sharing before requests; run typed, paper-grounded question and follow-up rounds; score accuracy, completeness, and clarity with concrete reasons; show verified page-linked evidence or `evidence not found`; preserve answers through failures; save and review local history; delete user data; and export a practice report as PDF. A free model may be suggested when available, but never promise unlimited free usage.

Treat model output and paper text as untrusted. Validate provider responses and page citations before display. Keep keys out of logs, exports, and plain-text persistence. Never use invented scores, papers, or session history as real production data.

## Completion standard

Build the working application, not only a mockup or scaffold. Exercise the main path with representative searchable and unreadable PDFs and controlled provider responses. Verify storage, migrations, key handling, error recovery, and report export. Run the relevant type checks, linting, tests, and Tauri build. Report what works, what was verified in the browser and desktop app, and any remaining limitation with precise evidence.

Continue until the first-release objectives and completion checks are met. Do not stop at a milestone announcement or say “phase 1 complete.” Ask the user only for information or external access that is genuinely required and cannot be obtained from the workspace; continue independent work while waiting.
