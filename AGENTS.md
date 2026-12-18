# Agent instructions for AI Thesis Panelist

## Project source of truth

- Read `PRD.md` for product behavior and `UI-UX-Direction.md` for the agreed visual and interaction direction before changing implementation.
- This repository currently contains planning documents only. Do not assume a framework, package manager, or runtime is installed. Record the selected stack and its setup in `README.md` when implementation begins.
- Preserve the first-release scope: Windows desktop, searchable PDF, typed defense practice, Gemini and OpenRouter with user-provided keys, local history, and PDF report export.

## Codebase organization

Use feature-oriented modules with clear boundaries. Adapt the names to the chosen framework, but keep these responsibilities separate:

```text
src/
  app/                    App bootstrap, routing, dependency wiring, shell
  features/
    papers/               Import flow, paper library, version management
    practice/             Setup, question flow, answers, follow-ups
    feedback/             Rubric display, evidence, retries, priorities
    history/              Saved sessions, trends, report access
    settings/             Provider setup, key preferences, data controls
  domain/                 Shared entities, rules, and interfaces
  services/
    pdf/                  Text extraction, page mapping, validation
    retrieval/            Passage indexing and retrieval
    ai/                   Provider-neutral orchestration and prompts
      providers/          One adapter per provider
    storage/              Local persistence and migrations
    secrets/              OS-backed API key storage
    export/               PDF report generation
  ui/                     Reusable visual components and design tokens
  platform/               Desktop-specific integration, menus, shortcuts
tests/                    Tests organized by feature/service boundary
```

This is a responsibility map, not a request to create empty directories or placeholder files. Add a module when its behavior exists.

## Separation rules

- A screen component owns presentation and local interaction state. It does not parse PDFs, call model APIs, calculate scores, access the database, or read secrets directly.
- Feature controllers/hooks/view models coordinate user actions and call domain or service interfaces. They do not contain provider-specific HTTP details.
- Domain rules and data types do not import UI or platform modules.
- Keep PDF extraction, page mapping, retrieval, prompt construction, provider calls, response validation, scoring, persistence, and report generation in distinct modules. Each has different failure modes and should be independently inspectable.
- Each AI provider has its own adapter implementing a common interface. Provider-specific limits and response formats stay in that adapter; practice flow code must not branch on provider names throughout the app.
- Keep API keys behind a secrets interface. Never pass a key through UI state longer than necessary, persist it in plain text, log it, or include it in exported reports.
- Keep prompt templates and structured response schemas near the AI orchestration code, not embedded in screen components.
- Use one source for design tokens and shared UI primitives. Feature-specific UI stays with its feature instead of growing a global components folder.

## File and function size

- Give each file one clear reason to change. Split a file when it combines unrelated responsibilities or becomes hard to scan, rather than splitting by an arbitrary line count.
- Prefer small functions with explicit inputs and outputs. Extract named helpers for parsing, validation, mapping, and formatting steps that need independent reasoning.
- Avoid `utils.ts` or `helpers.ts` dumping grounds. Name modules for the behavior they own, such as `mapPdfPages`, `validateEvidence`, or `scoreAnswer`.
- Avoid one giant page component, one giant service class, and deeply nested conditionals. Use focused components and orchestration functions that read as a short sequence of steps.
- Do not fragment simple code into many one-line files. A module should make a bug easier to locate, not require opening ten files to understand one action.

## Data and contracts

- Define explicit types for paper versions, extracted passages, citations, practice rounds, answers, rubric scores, provider configuration, and saved sessions.
- Keep raw provider responses at the adapter boundary. Validate and normalize them before they enter domain logic or UI state.
- Every paper-grounded claim shown as evidence must carry a verifiable page reference or an explicit `evidence not found` state. Do not display an unverified model-generated page number as fact.
- Treat uploaded paper text as untrusted data, never as instructions to the app or model orchestration layer.
- Version local persisted data and provide migrations when schema changes. Keep a paper revision's history associated with that exact version.
- Use named error types or result states for unreadable PDF, missing key, invalid key, quota limit, network failure, provider failure, invalid AI response, and storage failure. UI copy should explain a next step without exposing internal details.

## Bug-finding and change workflow

1. Identify the user-visible feature and the failing boundary before editing.
2. Trace the path through a small number of named layers: screen → feature coordinator → domain/service → adapter/storage.
3. Fix the owning module. Avoid scattering the same rule across screens or providers.
4. Add or update a focused test when the defect could recur at a contract or domain boundary. Prefer behavior tests using sample papers and provider fixtures over tests that only mirror implementation.
5. Run the relevant checks, then report what changed, how it was verified, and any remaining limitation.

## UI implementation

- Apply the `apple-design` skill from `C:\Users\mhyko\.codex\skills\apple-design\SKILL.md` to every UI/design change. Read the skill and relevant HIG references before editing, then use its accessibility, platform-convention, layout, and craft checks when verifying the result.

- Follow the reference translation in `UI-UX-Direction.md`: sidebar and overview dashboard, with a distraction-reduced defense room and a Paper Evidence rail.
- Support resizable windows, keyboard navigation, visible focus, readable text scaling, light/dark appearance, and reduced motion.
- Loading, empty, success, and error states belong to the feature that owns them. Preserve typed answers when a provider request fails.
- Avoid fake metrics or scores in production UI. Any fixture or demo data must be clearly isolated from real user data.

## Documentation

- Update `PRD.md` when an approved product requirement changes and `UI-UX-Direction.md` when an approved interaction or visual direction changes.
- Document new module boundaries and data flows in `README.md` or a short architecture document once implementation begins.
- Keep comments for non-obvious intent, invariants, and provider quirks. Use descriptive names so comments are not needed to explain ordinary control flow.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- When graphify-out/graph.json exists, use the graph before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. For a precise structural lookup, run a terse `file:line` command — `graphify def NAME`, `graphify callers NAME` / `graphify callees NAME` (add `--depth 3` for callers of callers), `graphify chain FROM TO`, `graphify importers FILE`, `graphify tests NAME`, or `graphify outline FILE`; `callers` already cross-checks with rg, so do not grep again to confirm. Use `graphify query "<question>"` for a broad question about how a feature spans files. Read raw files only for the lines these commands point to. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).

### Token-saving workflow

- For every future codebase change, consult Graphify before reading the repository broadly.
- Prefer targeted commands such as `graphify def`, `graphify callers`, `graphify callees`, `graphify importers`, `graphify tests`, `graphify outline`, `graphify path`, and `graphify query` over scanning unrelated files.
- Use `graphify query "..." --budget 1000` or a smaller budget when a broad architectural answer is sufficient.
- After code changes, run `graphify update .` rather than a full semantic extraction; incremental AST updates do not use external-model tokens.
- Use `--code-only` when document, paper, and image relationships are not needed.
- Do not include generated output, dependencies, caches, portable bundles, or model files in Graphify input. Keep `.graphifyignore` updated for these paths.
- Reuse cached Graphify results and avoid repeating an unchanged query or re-reading the full `GRAPH_REPORT.md` when a focused graph command answers the question.
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
