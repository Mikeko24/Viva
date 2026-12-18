# Product requirements document: Viva

## 1. Product summary

A Windows desktop app that helps undergraduate students rehearse a thesis or capstone defense using their own paper. A student uploads a searchable PDF, connects their own AI provider API key, answers study-specific questions, and receives feedback tied to passages in the paper. The app saves practice history locally so the student can see progress across sessions and paper revisions.

**Primary promise:** Practice explaining and defending *your own study*, with feedback that shows what the paper supports and where an answer needs work.

**Product name:** Viva.

## 2. Audience and problem

**Primary user:** An undergraduate student preparing for an oral thesis or capstone defense.

Students can rehearse generic panel questions, but generic feedback may miss the methodology, findings, and limitations of their actual study. They need a low-pressure way to practice follow-up questions, identify unsupported claims, and review weak areas before the defense.

## 3. Goals and success measures

### Goals

1. Generate questions grounded in the uploaded paper.
2. Challenge vague or unsupported answers with relevant follow-ups.
3. Give actionable feedback with page or passage references.
4. Keep a useful record of practice and improvement.
5. Let students use their own API key, including compatible free-tier models when available.

### Initial measures

- A student can start a first practice session within five minutes of opening the app, excluding provider account creation.
- At least 90% of generated questions in a manual review can be traced to the uploaded paper.
- At least 90% of paper-specific feedback claims in a manual review point to a correct passage or are marked “evidence not found.”
- In user testing, students can explain why they received each rubric score and identify a concrete next practice step.

These are validation targets, not claims about current performance.

## 4. Core user journey

1. **Add paper:** Select a searchable PDF. The app extracts text locally, displays the detected title and page count, and checks whether extraction is usable. If not, it asks for a searchable PDF.
2. **Connect provider:** Choose Gemini or OpenRouter, enter a personal API key, and test the connection. A compatible free model is suggested by default; other supported models can be selected. The student chooses whether to save the key on this device.
3. **Review data sharing:** Before the first request for a paper/provider combination, show the provider name, what content will be sent, and the provider's data-use link. The student confirms.
4. **Configure practice:** Select the paper version, panel focus (all, general, methodology, results, or limitations), and question count (default five; user-adjustable maximum). All mixes topics and varies critical-thinking question strategies.
5. **Practice:** The panelist asks one question. The student types an answer. The AI decides whether one relevant follow-up is needed; it skips the follow-up when the answer is sufficient or there is no useful recovery path, then proceeds to feedback for every question.
6. **Review feedback:** Show scores from 0–5 for accuracy against the paper, completeness, and clarity, with specific strengths, gaps, suggested improvement, and linked paper passages. Explicitly label unsupported claims and uncertain judgments.
7. **Finish session:** Show recurring weak areas and three specific items to rehearse next. Save the session locally.
8. **Review or export:** Reopen previous sessions under the paper version or export a PDF report containing questions, answers, scores, and suggestions.

## 5. Functional requirements

### Paper library

- Import one PDF per paper version.
- Extract searchable text and preserve page references.
- Detect unusable extraction and stop before practice; no answers should be generated from incomplete text.
- Keep revised uploads as separate versions with separate sessions and feedback.
- View and delete a paper version and its associated history. Deletion requires a clear explanation of what will be removed.

### Provider connection

- Support Gemini and OpenRouter in the first release.
- Require a user-provided API key; the app does not supply a model or API credits.
- Recommend a compatible free model when one is available, while allowing selection from supported models.
- Show that free tiers and quotas are provider-controlled and may change. Never promise unlimited free sessions.
- Allow the student to use a key for one session or save it locally using operating-system-backed secure storage. Do not include keys in logs, reports, exports, or analytics.
- Show understandable errors for invalid keys, rate limits, model unavailability, network failure, and provider response failure. Preserve the student's typed answer when a request fails.

### Mock defense

- One panelist at a time; five focus modes: all, general, methodology, results, limitations. All samples across the paper and asks varied critical-thinking questions, such as challenging assumptions, comparing alternatives, testing implications, and exploring counterfactuals.
- One main question, an optional adaptive follow-up, and feedback per question round. The AI must be allowed to skip the follow-up when the answer is sufficient or no useful follow-up can improve it.
- Default of five rounds, with a user-set maximum before starting.
- Questions must rely on the selected paper version. If the paper lacks material for a focus area, say so and offer another focus rather than invent content.
- Typed answers in the first release; voice is outside the initial scope.
- A student can pause, resume, or end a session. Completed rounds remain in history.

### Feedback and scoring

- Score each round from 0–5 on accuracy, completeness, and clarity; show criterion definitions and evidence behind the scores.
- Distinguish paper-supported observations from general presentation advice.
- Cite the relevant page and excerpt when referencing the paper. If evidence cannot be found, label it “evidence not found” instead of fabricating a citation.
- Provide a concise suggested answer structure or points to cover, without presenting invented findings as facts.
- State that scores are coaching estimates, not predictions of a real panel's grade.
- End-of-session report: recurring weak areas, three practice priorities, and round-by-round results.

### History and export

- Store paper versions, sessions, answers, scores, and feedback on the device.
- Group sessions by paper version and show dates, focus, and score trends.
- Export a readable PDF report with questions, answers, rubric scores, feedback, and references.
- No account or cloud sync is required in the first release.

## 6. Quality, privacy, and accessibility

- Keep imported PDFs and history local by default. Explain that selected paper content and answers are sent to the chosen AI provider to generate questions and feedback.
- Send only the content needed for a request when technically feasible; disclose the actual data flow in the UI.
- Use a retrieval step over extracted text so the model receives relevant passages and page identifiers. Validate any quoted passage and page number against the source before showing it as a citation.
- Make provider prompts and responses resilient to malicious instructions embedded in an uploaded paper; paper text is treated as source material, not app instructions.
- Support keyboard navigation, visible focus, readable contrast, adjustable text size, and clear status announcements for loading and errors.
- Preserve work through app restarts and interrupted provider requests.

## 7. Scope boundaries

**First release:** Windows desktop, searchable PDFs, typed practice, Gemini and OpenRouter, local history, PDF report export.

**Later possibilities:** Spoken practice, multiple interacting panelists, slide upload, OCR for scanned papers, cloud sync, additional providers, instructor rubrics, and shared group practice. These are ideas, not committed first-release requirements.

**Portable Local AI test build:** The optional Local AI source uses the bundled Qwen3.5 2B GGUF model and a local runtime. It needs no API key, sends no paper or answer to Gemini or OpenRouter, and never falls back to them. Sessions record the selected source and model. The portable folder stores papers, history, and settings separately from the installed app. Gemini and OpenRouter remain available through API provider mode.

Settings offers **Local AI** and **API provider**. The portable test folder includes a copied model and needs no provider API key. API provider retains Gemini and OpenRouter with user-provided keys. The selected mode is clear before practice and never silently switches to a provider. Local mode checks whether the model and runtime exist, then tests whether the model loads and responds. Both modes use the same paper, evidence-validation, and session-history flow.

Local AI Settings also lets the student select a GGUF file for import. The app copies it into local app data and uses it for new sessions, while existing sessions retain their recorded model. Readiness distinguishes a missing model from a missing local runtime. A test response is still required to verify the selected model can be used.

## 8. Key risks and validation

| Risk | Response |
| --- | --- |
| AI invents claims or page references | Retrieve relevant passages, verify citations, and label missing evidence. Test against sample papers. |
| Scores feel arbitrary | Show criterion definitions, the answer span being assessed, and concrete reasons for each score. Test with students. |
| Free models are slow, limited, or change availability | Keep the provider adapter modular, show connection/quota errors, and allow model switching. |
| Sensitive unpublished work is sent to a provider | Show a clear consent step and provider data-use link; keep local storage and deletion controls visible. |
| Long papers exceed a model's context | Extract and index locally, then send relevant passages rather than assuming the whole PDF fits. |
| Students mistake coaching for academic approval | Explain the limits of the score and avoid claims that the app can predict panel outcomes. |

## 9. Acceptance criteria for an MVP

1. A user can add a searchable PDF and see a clear failure state for an unreadable one.
2. A user can connect a supported provider with their own key and select a compatible model.
3. A user can complete a five-round typed session on one paper version.
4. Each round contains a paper-specific question, adaptive follow-up, three rubric scores, concrete advice, and verified page-linked evidence or an explicit “evidence not found” label.
5. The session and paper persist after restart; revised papers remain separate.
6. A user can delete a paper and associated sessions, and export a session report as PDF.
7. The key is never exposed in saved reports or logs, and a student can choose not to save it.

## 10. UI decisions to explore next

- Product tone and visual identity.
- Dashboard hierarchy: recent paper versus upcoming practice action.
- Practice layout: question, answer box, paper evidence, and feedback timing.
- History layout: score trends without implying false precision.
- Provider setup and data-sharing language that students can understand quickly.
