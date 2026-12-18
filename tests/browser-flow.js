async page => {
  await page.addInitScript(() => {
    const passage = 'This study surveyed forty undergraduate students about their study habits. The methodology used a structured questionnaire and descriptive analysis. Results showed a clear preference for quiet study spaces. The sample came from one campus and cannot represent every student.';
    const state = { papers: [], sessions: [], consent: [], key: false, questions: 0 };
    window.__TAURI_INTERNALS__ = { invoke: async (cmd, args = {}) => {
      switch (cmd) {
        case 'list_papers': return [...state.papers];
        case 'list_sessions': return [...state.sessions];
        case 'plugin:dialog|open': return 'fixture.pdf';
        case 'plugin:dialog|save': return 'fixture-report.pdf';
        case 'import_paper': { const p = { id: 'paper-fixture', title: 'Quiet Study Spaces', version: args.version, pageCount: 1, pages: [passage], addedAt: String(Date.now()) }; state.papers.unshift(p); return p; }
        case 'set_key': state.key = true; return null;
        case 'has_key': return state.key;
        case 'local_status': return { modelFile: 'Qwen_Qwen3.5-2B-Q4_K_M.gguf', available: false, loaded: false, message: 'Local model not in browser fixture.' };
        case 'remove_key': state.key = false; return null;
        case 'has_consent': return state.consent.includes(`${args.paperId}:${args.provider}`);
        case 'grant_consent': state.consent.push(`${args.paperId}:${args.provider}`); return null;
        case 'save_session': state.sessions = [args.session, ...state.sessions.filter(s => s.id !== args.session.id)]; return null;
        case 'delete_session': state.sessions = state.sessions.filter(s => s.id !== args.id); return null;
        case 'delete_paper': state.papers = state.papers.filter(p => p.id !== args.id); state.sessions = state.sessions.filter(s => s.paperId !== args.id); return null;
        case 'write_report': return null;
        case 'ai_request': {
          const prompt = args.prompt;
          if (prompt.includes('Write one specific')) return JSON.stringify({ question: `What does your study show about quiet spaces in round ${++state.questions}?`, evidence: { page: 1, excerpt: 'This study surveyed forty undergraduate students about their study habits.' } });
          if (prompt.includes('Ask one concise')) return JSON.stringify({ followup: 'How does the one-campus sample limit that claim?' });
          if (prompt.includes('Coach the student')) return JSON.stringify({ accuracy: { score: 4, reason: 'The answer matches the reported preference.' }, completeness: { score: 3, reason: 'The sampling limit needs detail.' }, clarity: { score: 4, reason: 'The explanation is clear.' }, strengths: ['Explains the main result'], gaps: ['Explain the one-campus sampling limit', 'State how the questionnaire was used', 'Separate findings from recommendations'], improvement: 'State the method, result, then limitation.', evidence: [{ page: 1, excerpt: 'Results showed a clear preference for quiet study spaces.' }], unsupported: [] });
          return '{"ok":true}';
        }
        default: throw new Error(`Unmocked command ${cmd}`);
      }
    } };
  });
  await page.goto('http://127.0.0.1:1420/');
  await page.getByRole('button', { name: 'My Papers' }).click();
  await page.getByRole('button', { name: 'Add searchable PDF' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('textbox', { name: 'API key' }).fill('controlled-fixture-key');
  await page.getByRole('button', { name: 'Connect key' }).click();
  await page.getByRole('button', { name: 'Practice' }).click();
  await page.getByRole('checkbox', { name: /I understand/ }).check();
  await page.getByRole('button', { name: 'Start practice' }).click();
  await page.getByText(/What does your study show/).waitFor();
  await page.screenshot({ path: 'tests/defense-browser.png' });
  for (let i = 0; i < 5; i++) {
    await page.getByRole('textbox', { name: 'Your answer' }).fill('The results favor quiet study spaces, based on a structured questionnaire.');
    await page.getByRole('button', { name: 'Submit answer' }).click();
    await page.getByRole('textbox', { name: 'Your follow-up answer' }).fill('The one-campus sample limits generalization to other campuses.');
    await page.getByRole('button', { name: 'Submit follow-up' }).click();
    await page.getByText('Round feedback').waitFor();
    if (i === 0) await page.screenshot({ path: 'tests/feedback-browser.png' });
    await page.getByRole('button', { name: i === 4 ? 'Finish session' : 'Next question' }).click();
  }
  await page.getByRole('button', { name: 'History' }).click();
  await page.screenshot({ path: 'tests/history-browser.png' });
  return { sessionRows: await page.getByText('5/5 rounds').count(), errors: await page.getByRole('alert').count() };
}
