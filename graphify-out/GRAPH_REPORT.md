# Graph Report - App Planning  (2026-12-18)

## Corpus Check
- 70 files · ~50,146 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 3, .xml 2, .icns 1)

## Summary
- 433 nodes · 975 edges · 22 communities (14 shown, 8 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 27 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ce33f33d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- runtime.rs
- FeedbackView.tsx
- package.json
- App.tsx
- storage.rs
- useApp
- local/mod.rs
- SettingsPage.tsx
- tauri.conf.json
- compilerOptions
- compilerOptions
- tsconfig.json
- ai-thesis-panelist
- Shell.tsx
- validateResponse.ts
- set_window_colors
- validateResponse.ts

## God Nodes (most connected - your core abstractions)
1. `useApp()` - 36 edges
2. `task()` - 19 edges
3. `ActionIcon()` - 18 edges
4. `compilerOptions` - 15 edges
5. `react` - 14 edges
6. `FeedbackView()` - 13 edges
7. `TemporaryKeys` - 13 edges
8. `db()` - 13 edges
9. `Paper` - 12 edges
10. `Shell()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `FeedbackView()` --calls--> `hasNoSubstantiveAnswer()`  [EXTRACTED]
  src/features/feedback/FeedbackView.tsx → src/domain/scoreAnswer.ts
- `HistoryPage()` --calls--> `FeedbackView()`  [EXTRACTED]
  src/features/history/HistoryPage.tsx → src/features/feedback/FeedbackView.tsx
- `PracticePage()` --calls--> `FeedbackView()`  [EXTRACTED]
  src/features/practice/PracticePage.tsx → src/features/feedback/FeedbackView.tsx
- `App()` --calls--> `Shell()`  [EXTRACTED]
  src/app/App.tsx → src/app/Shell.tsx
- `Shell()` --calls--> `ActionIcon()`  [EXTRACTED]
  src/app/Shell.tsx → src/ui/ActionIcon.tsx

## Import Cycles
- None detected.

## Communities (22 total, 8 thin omitted)

### Community 0 - "runtime.rs"
Cohesion: 0.08
Nodes (26): event(), import_local_model(), local_status(), LocalRuntime, LocalStatus, MODEL_FILE, request(), shutdown() (+18 more)

### Community 1 - "FeedbackView.tsx"
Cohesion: 0.21
Nodes (13): lucide-react@^1.91.0, lucide-react, RubricScore, BookOpenText(), CheckCircle(), criteria, FeedbackView(), IconProps (+5 more)

### Community 2 - "package.json"
Cohesion: 0.07
Nodes (40): devDependencies, eslint@^9.39.0, @eslint/js@^9.39.0, eslint-plugin-react-hooks@^5.2.0, globals@^16.5.0, tailwindcss@^4.3.5, @tailwindcss/vite@^4.3.5, @tauri-apps/cli@^2.13.1 (+32 more)

### Community 3 - "App.tsx"
Cohesion: 0.11
Nodes (30): react, App(), AppController, priorities(), HistoryPage(), SessionRow(), appearances, colors (+22 more)

### Community 4 - "storage.rs"
Cohesion: 0.16
Nodes (20): chrono_now(), import_paper(), open_paper(), paper_path(), data_dir(), db(), delete_paper(), delete_session() (+12 more)

### Community 5 - "useApp"
Cohesion: 0.16
Nodes (26): useApp(), connect(), deletePaper(), disconnect(), end(), exportReport(), importLocalModel(), importPaper() (+18 more)

### Community 6 - "local/mod.rs"
Cohesion: 0.13
Nodes (14): ai_request(), provider_request(), request(), run(), entry(), get_key(), has_key(), remove_key() (+6 more)

### Community 7 - "SettingsPage.tsx"
Cohesion: 0.10
Nodes (18): dependencies, jspdf@^4.2.1, @phosphor-icons/react@^2.1.10, react@^19.3.1, react-dom@^19.3.1, @tauri-apps/api@^2.13.0, @tauri-apps/plugin-dialog@^2.4.0, jspdf (+10 more)

### Community 8 - "tauri.conf.json"
Cohesion: 0.11
Nodes (17): app, security, windows, build, beforeBuildCommand, beforeDevCommand, devUrl, frontendDist (+9 more)

### Community 9 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+8 more)

### Community 10 - "compilerOptions"
Cohesion: 0.18
Nodes (10): compilerOptions, allowImportingTsExtensions, lib, module, moduleResolution, noEmit, skipLibCheck, strict (+2 more)

### Community 18 - "Shell.tsx"
Cohesion: 0.14
Nodes (16): @phosphor-icons/react, highlightSearchTarget(), SearchResult, searchResults(), matches(), settings, wordPrefix(), items (+8 more)

### Community 19 - "validateResponse.ts"
Cohesion: 0.09
Nodes (37): @tauri-apps/api, vitest, refresh(), correctSavedScores(), hasNoSubstantiveAnswer(), isNonAnswer(), noAnswerFeedback, scoreAnswer() (+29 more)

### Community 21 - "validateResponse.ts"
Cohesion: 0.38
Nodes (13): instruction(), object(), parseJson(), rubric(), string(), strings(), paper, UnverifiableFeedbackError (+5 more)

## Knowledge Gaps
- **1 isolated node(s):** `ai-thesis-panelist`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 120 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useApp()` connect `useApp` to `validateResponse.ts`, `App.tsx`, `validateResponse.ts`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Are the 21 inferred relationships involving `useApp()` (e.g. with `connect()` and `deletePaper()`) actually correct?**
  _`useApp()` has 21 INFERRED edges - model-reasoned connections that need verification._
- **What connects `ai-thesis-panelist` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `runtime.rs` be split into smaller, more focused modules?**
  _Cohesion score 0.07894736842105263 - nodes in this community are weakly interconnected._
- **Why does `react` connect `App.tsx` to `FeedbackView.tsx`, `package.json`, `SettingsPage.tsx`, `Shell.tsx`, `validateResponse.ts`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.0664451827242525 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `validateResponse.ts` to `package.json`, `validateResponse.ts`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._