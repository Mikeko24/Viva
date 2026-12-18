# UI/UX direction: Viva

## Reference and design intent

The supplied dashboard screenshot is the visual target for the **home and history surfaces**: a narrow left sidebar, quiet gray canvas, white rounded panels, compact header, dark feature panel, and restrained charts. Its specific revenue, calendar, and course widgets do not map to this product. The app's signature is a **Paper Evidence rail** that keeps the student's own study beside questions and feedback.

The product is a Windows desktop app. This is a design direction, not a pixel-accurate specification; the reference screenshot does not establish original colors, font sizes, or interaction states reliably.

## Information architecture

| Sidebar destination | Purpose |
| --- | --- |
| Overview | Resume a session, see recent papers and practice priorities. |
| My Papers | Add, open, version, and delete papers. |
| Practice | Start or resume a defense session. |
| History | Browse sessions, answers, scores, and reports. |
| Settings | Provider connections, model choice, key storage, text size, and data controls. |

The sidebar has one level, may collapse to icons at medium widths, and is replaced by a compact navigation menu at narrow widths. Import paper and start practice are actions in the content toolbar, not navigation destinations. The current paper and draft version stay visible in the top bar during practice.

## Screen structure

### 1. Overview

- Header: `Overview` / current paper context, search, provider connection status.
- Dark lead panel: **Continue practicing** with paper title, draft version, last focus, and one primary action.
- Small summary modules: sessions completed, areas to rehearse, and last practiced date. These use meaningful labels; no decorative percentages or fake precision.
- Main lower region: a wide **Recent sessions** list and a narrower **Next to rehearse** panel.
- Empty state: one clear `Add a paper` action and a short explanation of what happens after upload.

```text
┌─ sidebar ───────┬─ Overview ────────────── search / provider ───┐
│ Overview       │  ┌─ Continue practicing ─────────┐ ┌─ summary ┐│
│ My Papers      │  │ selected paper + next action    │ │ summary ││
│ Practice       │  └─────────────────────────────────┘ └─────────┘│
│ History        │  ┌─ Recent sessions ──────────────┐ ┌─ Next ───┐│
│ Settings       │  │ dated rows, focus, score detail  │ │ rehearse ││
└────────────────┴──┴──────────────────────────────────┴─┴──────────┘
```

### 2. My Papers

- List or table, not a grid of identical cards: title, version, page count, last practiced, actions.
- Each paper opens a detail view with versions and related sessions.
- Drag-and-drop or `Add paper` opens a focused import flow with extraction status and failure guidance.

### 3. Practice setup

- A single page with paper/version selector, five focus options (including All), question count, provider/model, and data-sharing confirmation. All is described as a mixed, critical-thinking practice mode so its unpredictability is intentional rather than surprising.
- One prominent `Start practice` button. Provider errors are inline next to the connection controls.

### 4. Defense room

- A distraction-reduced three-part layout: compact session header, main question/answer column, collapsible Paper Evidence rail.
- Hide scores during the answer and follow-up. Do not imitate a chat app with long bubbles; show the current panel question as the task.
- Autosave typed answers. The primary action changes from `Review answer` to an optional `Review follow-up` to `Review feedback`; a sufficient answer can move directly to feedback without showing a follow-up state.
- `Pause` and `End session` are in the header; ending explains that completed rounds remain saved.
- Paper Evidence opens the relevant passage in a side rail, with page number and `Open full paper`.

```text
┌─ Session: Draft 2 · Methodology ─── Question 2 of 5 ─ Pause ┐
│                                                               │
│  PANELIST QUESTION                     PAPER EVIDENCE          │
│  Why did you choose this method?       Page 18                 │
│                                         Relevant passage…      │
│  Your answer                                                   │
│  ┌───────────────────────────────┐                              │
│  │ Typed response                │                              │
│  └───────────────────────────────┘   Submit answer             │
└───────────────────────────────────────────────────────────────┘
```

### 5. Feedback

- Keep the student's answer visible beside the critique.
- Display three 0–5 rubric scores with labels and concise reasons; do not reduce the result to a single prominent grade.
- Separate `Supported by your paper`, `Needs a stronger explanation`, and `Evidence not found` when applicable.
- For newly scored rounds, show the exact words from the student's answers that the panelist credited. Verified paper passages remain separate from student answer quotes.
- `Try again` and `Next question` are clear choices. A retry never overwrites the original attempt.

### 6. History and report

- Session rows show date, paper version, focus, completed rounds, and practice priorities.
- Detail view displays each question, both answers, rubric detail, citations, and retries.
- Trend visualization is secondary to the actual answer history; label it as AI-generated practice scores.
- `Export PDF` is available from the report toolbar.

## Visual system

| Token | Light | Dark | Role |
| --- | --- | --- | --- |
| Canvas | `#F0F1EF` | `#202322` | Window background |
| Surface | `#FFFFFF` | `#2A2E2C` | Panels and editor |
| Primary text | `#242525` | `#F5F6F4` | Main reading text |
| Secondary text | `#5B605E` | `#C1C8C3` | Labels and metadata |
| Accent | `#54685E` | `#9DB5A6` | Primary action and selection |
| Dark feature | `#303332` | `#343B37` | Continue-practice panel |

Measured light-mode contrast: primary text on the light canvas is approximately **14.3:1**, secondary text on white **6.4:1**, and white on the dark feature panel **12.8:1**. White on the accent is approximately **6.0:1**. Final colors still need testing in the implemented app at all text sizes and appearance modes.

- Typography: a restrained sans-serif UI family such as Geist, with a 14–15 px body default, 12–13 px secondary labels, and a 24–28 px page title. Avoid tiny text from the scaled screenshot. Use a mono face only for page numbers and numeric score details if it helps alignment.
- Spacing: 8 px base unit; 24 px main page padding, 20–24 px panel padding, 12–16 px gaps. The sidebar is roughly 200–220 px expanded.
- Shape: 14–18 px panel radius, 10–12 px control radius. One dark lead panel creates hierarchy; other panels are quiet white surfaces with subtle borders.
- Icons: one consistent Phosphor outline family and weight, paired with text labels in navigation. No generic profile avatar is needed.
- Use plain section titles. Avoid small uppercase eyebrow labels above headings.
- Appearance is a first-class visual preference in Settings. Offer six complete systems: Liquid Glass, Neumorphism, Claymorphism, Dimensional Layering, Dark Mode OLED, and Spatial Dark. A theme inherits a complete treatment—not only a palette—including material behavior, surface opacity, blur, shadow/elevation, borders, corner language, and control states. The selected system updates immediately, persists locally, and is shown in a live miniature preview of the sidebar, toolbar, feature panel, and content cards before or after selection.
- Liquid Glass is limited to the functional layer (sidebar/toolbar and transient controls), never paper text, evidence, answer fields, list rows, or content cards. Provide opaque fallbacks for reduced transparency and increased contrast.
- OLED Dark uses near-black content and surfaces to reduce light emission; Spatial Dark uses layered charcoal surfaces to preserve depth. Both keep readable contrast, visible borders/focus, and the same semantic accent roles as light systems.
- Neumorphism and Claymorphism are visual treatments only: controls retain familiar sizing, labels, keyboard focus, and non-color state cues. Dimensional Layering uses elevation and borders to communicate hierarchy without decorative motion.
- Settings shows a model dropdown for the selected provider. A separate custom model ID field appears only when selected. Availability is checked with Test connection.
- Settings first shows an AI source choice: `Local AI` or `API provider`. The provider, model, and key controls appear only for API provider. Local AI shows the bundled model file, readiness status, and test action. Practice setup displays the selected source and never changes it without the student's action.
- In the portable Local AI test build, Settings shows the bundled model filename, readiness, and a Test local model action. Practice setup states whether passages and answers remain local or go to the selected API provider. An existing session keeps its source and model; if Settings is switched to another source, the app asks the student to select the session's source before continuing.
- Local AI Settings offers `Select model file` for GGUF import. The selected filename and readiness appear together; readiness names a missing model or missing runtime separately. Imported files are copied to local app data, and the user tests the selected model before practice.
- Motion: brief page and panel transitions for orientation. No perpetual motion in the question or answer area; respect reduced-motion preferences.
- During a live practice round, show a compact question → follow-up → feedback stage indicator. On newly received feedback, briefly cycle each visible rubric numeral through 0–5 for 900 ms, then settle on the saved score. Screen readers receive only the saved score; reduced-motion users see it immediately. History shows saved scores without the reveal.

## Interaction and accessibility rules

- Resizable layout: at narrow window widths, collapse the evidence rail below or behind a toggle; keep the answer field and primary action visible. Never force horizontal scrolling to answer a question.
- Full keyboard navigation, visible focus, labeled controls, and predictable tab order.
- Loading states show what is happening: `Reading paper`, `Preparing question`, or `Reviewing answer`. Preserve drafts and offer retry after provider errors.
- Empty and error states explain the next action. An unreadable PDF says how to obtain a searchable version; an exhausted quota offers model/provider change without losing the session.
- Show app-wide loading, success, and error messages in a compact, accessible toast instead of pushing page content down. A local-model test toast names the current runtime stage without inventing a percentage. Keep an error visible until dismissed; success clears after a short pause.
- Pair action labels with consistent outline icons and use a common button height. Let long labels wrap in narrow windows without reducing their hit area.
- Color never carries score meaning alone. Score labels and reasons remain visible in all appearances.
- Search applies to papers and history, not to the current answer editor.

## Reference translation and deliberate deviations

- Keep: quiet gray shell, left sidebar, compact header, one dark priority panel, white content panels, restrained chart/table treatment.
- Replace: revenue metrics with practice progress; course purchases with recent sessions; calendar with next practice priorities.
- Avoid on the defense screen: dashboard widgets, decorative graphs, persistent score counters, and any animation that competes with reading and answering.

## Motion and scrolling

- Use one brief entrance when a page opens, then keep reading and typing surfaces still. Navigation, buttons, and choices respond to hover, focus, and press without moving adjacent content.
- The overview's paper illustration may settle once on entry. The defense room shows progress only from reviewed questions, and the Paper Evidence rail remains visually distinct.
- Respect reduced motion. Hide visible scrollbars throughout the app while retaining wheel, touch, keyboard, and programmatic scrolling so content remains reachable in resized windows and at larger text sizes.

## Next design artifact

Create two high-fidelity screens at a desktop size: **Overview** and **Defense room**. Use the same tokens and navigation, then review both at a narrow resizable width and in dark mode before building the rest of the interface.
