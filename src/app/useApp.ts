import { useEffect, useRef, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import type { AiSource, Focus, Page, Paper, PracticeSession, Provider, SavedSession } from '../domain/types';
import { desktop, type LocalStatus } from '../platform/desktop';
import { questionPrompt, followupPrompt } from '../services/ai/prompts';
import { validateQuestion, validateFollowup } from '../services/ai/validateResponse';
import { assessAnswer } from '../services/ai/assessAnswer';
import { reportBytes } from '../services/export/report';
import { modelDefaults } from '../services/ai/modelCatalog';
import { correctSavedScores } from '../domain/scoreAnswer';

export function useApp() {
  const [page, setPage] = useState<Page>('overview');
  const [papers, setPapers] = useState<Paper[]>([]);
  const [sessions, setSessions] = useState<SavedSession[]>([]);
  const [active, setActive] = useState<PracticeSession | null>(null);
  const [selectedPaper, setSelectedPaper] = useState('');
  const [focus, setFocus] = useState<Focus>('general');
  const [count, setCount] = useState(5);
  const [source, setSource] = useState<AiSource>(localStorage.getItem('aiSource') === 'local' ? 'local' : 'api');
  const [localStatus, setLocalStatus] = useState<LocalStatus | null>(null);
  const [provider, setProvider] = useState<Provider>((localStorage.getItem('provider') as Provider) || 'gemini');
  const [cloudflareAccount, setCloudflareAccount] = useState(localStorage.getItem('cloudflareAccount') || '');
  const [customProviderName, setCustomProviderName] = useState(localStorage.getItem('customProviderName') || 'My API provider');
  const [customProviderUrl, setCustomProviderUrl] = useState(localStorage.getItem('customProviderUrl') || '');
  const [model, setModel] = useState(() => {
    const saved = localStorage.getItem('model');
    return !saved || saved === 'gemini-2.5-flash' ? modelDefaults[(localStorage.getItem('provider') as Provider) || 'gemini'] : saved;
  });
  const [reducedMotion, setReducedMotion] = useState(() => localStorage.getItem('reducedMotion') === 'true');
  const [connected, setConnected] = useState(false);
  const [consent, setConsent] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [busy, setBusy] = useState('');
  const [localTestStage, setLocalTestStage] = useState<{ step: number; label: string } | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [textSize, setTextSize] = useState(Number(localStorage.getItem('textSize') || 100));
  const [appearance, setAppearance] = useState(() => {
    const saved = localStorage.getItem('appearance');
    return saved && ['liquid-glass','neumorphism','claymorphism','dimensional','oled-dark','spatial-dark'].includes(saved) ? saved : 'dimensional';
  });
  const [colorTheme, setColorTheme] = useState(() => {
    const saved = localStorage.getItem('colorTheme');
    return saved && ['sage','ocean','lavender','sunset','sand','forest','berry','slate','sky','plum'].includes(saved) ? saved : 'sage';
  });
  const [profileName, setProfileName] = useState(() => localStorage.getItem('profileName') || '');
  const [onboardingComplete, setOnboardingComplete] = useState(() => localStorage.getItem('onboardingComplete') === 'true');
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function refresh() {
    try {
      const [p, saved] = await Promise.all([desktop.listPapers(), desktop.listSessions()]);
      const s = saved.map(entry => {
        const data = correctSavedScores(entry.data);
        return data === entry.data ? entry : { ...entry, data };
      });
      setPapers(p); setSessions(s);
      const repairs = await Promise.allSettled(s.filter((entry, index) => entry !== saved[index]).map(desktop.saveSession));
      if (repairs.some(result => result.status === 'rejected')) setError('Corrected practice scores could not be saved. Reopen the app to retry.');
      if (!selectedPaper && p.length) setSelectedPaper(p[0].id);
      const ongoing = s.find(x => x.data.status === 'active' || x.data.status === 'paused');
      if (ongoing && !active) setActive(ongoing.data);
      setConnected(await desktop.hasKey(provider));
      setLocalStatus(await desktop.localStatus());
    } catch (e) { setError(String(e)); }
  }
  // Initial local hydration happens once; provider changes are checked separately below.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void refresh(); }, []);
  useEffect(() => { void desktop.hasKey(provider).then(setConnected).catch(() => setConnected(false)); localStorage.setItem('provider', provider); }, [provider]);
  useEffect(() => { localStorage.setItem('model', model); }, [model]);
  useEffect(() => { localStorage.setItem('cloudflareAccount', cloudflareAccount); }, [cloudflareAccount]);
  useEffect(() => { localStorage.setItem('customProviderName', customProviderName); }, [customProviderName]);
  useEffect(() => { localStorage.setItem('customProviderUrl', customProviderUrl); }, [customProviderUrl]);
  useEffect(() => { localStorage.setItem('aiSource', source); }, [source]);
  useEffect(() => { localStorage.setItem('textSize', String(textSize)); document.documentElement.style.fontSize = `${textSize}%`; }, [textSize]);
  useEffect(() => { localStorage.setItem('appearance', appearance); document.documentElement.dataset.theme = appearance; }, [appearance]);
  useEffect(() => { localStorage.setItem('colorTheme', colorTheme); document.documentElement.dataset.palette = colorTheme; }, [colorTheme]);
  useEffect(() => { localStorage.setItem('reducedMotion', String(reducedMotion)); document.documentElement.dataset.motion = reducedMotion ? 'reduced' : 'full'; }, [reducedMotion]);
  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return;
    const colorRef = (token: string) => {
      context.fillStyle = styles.getPropertyValue(token).trim();
      context.fillRect(0, 0, 1, 1);
      const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
      return r | (g << 8) | (b << 16);
    };
    void desktop.setWindowColors(colorRef('--canvas'), colorRef('--text'), styles.colorScheme === 'dark').catch(() => {});
  }, [appearance, colorTheme]);
  useEffect(() => { localStorage.setItem('profileName', profileName); }, [profileName]);
  useEffect(() => { if (selectedPaper) void desktop.hasConsent(selectedPaper, provider).then(setConsent).catch(() => setConsent(false)); setConsentChecked(false); }, [selectedPaper, provider]);
  useEffect(() => {
    if (!('__TAURI_INTERNALS__' in window)) return;
    let active = true;
    let unlisten: (() => void) | undefined;
    void listen<{ step: number; label: string }>('local-model-progress', event => { if (active) setLocalTestStage(event.payload); })
      .then(stop => { if (active) unlisten = stop; else stop(); }).catch(() => {});
    return () => { active = false; unlisten?.(); };
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function task(label: string, action: () => Promise<void>): Promise<boolean> {
    setBusy(label); setError(''); setNotice('');
    try { await action(); return true; } catch (e) { setError(String(e).replace(/^Error: /, '')); return false; } finally { setBusy(''); }
  }
  async function importPaper(version: string) { await task('Reading paper', async () => { const path = await desktop.pickPdf(); if (!path || Array.isArray(path)) return; const paper = await desktop.importPaper(path, version || 'Draft 1'); setPapers(p => [paper, ...p.filter(x => x.id !== paper.id)]); setSelectedPaper(paper.id); setNotice(`${paper.title} was added.`); setPage('papers'); }); }
  async function deletePaper(id: string) { await task('Deleting paper', async () => { await desktop.deletePaper(id); setPapers(p => p.filter(x => x.id !== id)); setSessions(s => s.filter(x => x.paperId !== id)); if (selectedPaper === id) setSelectedPaper(''); if (active?.paperId === id) setActive(null); setNotice('Paper and its sessions were deleted.'); }); }
  async function connect(key: string, saveKey: boolean) { return task('Connecting provider', async () => { await desktop.setKey(provider, key, saveKey); setConnected(true); setNotice(saveKey ? 'Key saved in Windows Credential Manager.' : 'Key available until the app closes.'); }); }
  async function testConnection() { await task('Testing connection', async () => { if (provider === 'custom' && !customProviderUrl.trim()) throw new Error('Add the custom provider URL first.'); const raw = await desktop.request('api', provider, model, 'Return only this JSON: {"ok":true}', provider === 'custom' ? customProviderUrl : provider === 'cloudflare' ? cloudflareAccount : undefined); if (JSON.parse(raw).ok !== true) throw new Error('Provider did not return the expected test response.'); setNotice('Connection works.'); }); }
  async function testLocalModel() {
    setLocalTestStage({ step: 1, label: 'Checking model and runtime files' });
    await task('Testing local model', async () => { await desktop.testLocalModel(); setLocalStatus(await desktop.localStatus()); setNotice('Local model is ready. No provider key is needed.'); });
    setLocalStatus(await desktop.localStatus());
    setLocalTestStage(null);
  }
  async function importLocalModel() { await task('Importing local model', async () => {
    const path = await desktop.pickLocalModel();
    if (!path || Array.isArray(path)) return;
    const status = await desktop.importLocalModel(path);
    setLocalStatus(status);
    setNotice(status.runtimeFound ? 'Model imported. Test it before practice.' : 'Model imported. The local runtime is still missing beside this app.');
  }); }
  async function disconnect() { await task('Removing key', async () => { await desktop.removeKey(provider); setConnected(false); setNotice('Provider key removed.'); }); }
  async function persist(data: PracticeSession) { if (draftTimer.current) clearTimeout(draftTimer.current); const next = { ...correctSavedScores(data), updatedAt: new Date().toISOString() }; setActive(next); await desktop.saveSession({ id: next.id, paperId: next.paperId, updatedAt: next.updatedAt, data: next }); setSessions(s => [{ id: next.id, paperId: next.paperId, updatedAt: next.updatedAt, data: next }, ...s.filter(x => x.id !== next.id)]); }
  function updateDraft(draft: string) { if (!active) return; const next = { ...active, draft }; setActive(next); if (draftTimer.current) clearTimeout(draftTimer.current); draftTimer.current = setTimeout(() => { void desktop.saveSession({ id: next.id, paperId: next.paperId, updatedAt: new Date().toISOString(), data: next }).catch(() => setError('Draft could not be saved. Copy it before leaving this screen.')); }, 250); }
  function requestForSession(session: PracticeSession, prompt: string) {
    const sessionSource = session.source || 'api';
    if (sessionSource !== source) throw new Error(`This session uses ${sessionSource === 'local' ? 'Local AI' : 'an API provider'}. Select that AI source in Settings to continue.`);
    return desktop.request(sessionSource, session.provider, session.model, prompt, session.provider === 'custom' ? customProviderUrl : session.provider === 'cloudflare' ? cloudflareAccount : undefined);
  }
  async function prepareQuestion(session: PracticeSession, paper: Paper) {
    const request = questionPrompt(paper, session.focus, session.rounds.map(r => r.question));
    const raw = await requestForSession(session, request.prompt);
    const q = validateQuestion(raw, paper, request.evidence);
    await persist({ ...session, phase: 'question', draft: '', rounds: [...session.rounds, { question: q.question, questionEvidence: q.evidence, answer: '', followup: '', followupAnswer: '', attempts: [] }] });
  }
  async function start() { await task('Preparing question', async () => {
    const paper = papers.find(p => p.id === selectedPaper); if (!paper) throw new Error('Add and select a paper first.');
    if (source === 'api' && !connected) throw new Error('Connect a provider in Settings first.');
    if (source === 'local' && !localStatus?.available) throw new Error(localStatus?.message || 'Check the local model in Settings.');
    if (source === 'api' && !consent && !consentChecked) throw new Error('Review and confirm data sharing before starting.');
    if (source === 'api' && !consent) { await desktop.grantConsent(paper.id, provider); setConsent(true); }
    const now = new Date().toISOString(); const session: PracticeSession = { id: crypto.randomUUID(), paperId: paper.id, focus, count, source, provider, model: source === 'local' ? localStatus!.modelId : model, status: 'active', phase: 'question', rounds: [], draft: '', createdAt: now, updatedAt: now };
    await persist(session); setPage('practice'); await prepareQuestion(session, paper);
  }); }
  async function startLocalFromCurrentSession() { if (!active) return; await task('Starting Local AI practice', async () => {
    if (source !== 'local') throw new Error('Select Local AI in Settings first.');
    if (!localStatus?.available) throw new Error(localStatus?.message || 'Check the local model in Settings.');
    const previous = active;
    const paper = papers.find(p => p.id === previous.paperId);
    if (!paper) throw new Error('The paper for this session is missing.');
    await persist({ ...previous, status: 'paused' });
    const now = new Date().toISOString();
    const session: PracticeSession = { id: crypto.randomUUID(), paperId: paper.id, focus: previous.focus, count: previous.count, source: 'local', provider, model: localStatus.modelId, status: 'active', phase: 'question', rounds: [], draft: '', createdAt: now, updatedAt: now };
    await persist(session);
    await prepareQuestion(session, paper);
    setNotice('Local AI practice started. Your earlier API session and draft remain saved in History.');
  }); }
  async function retryQuestion() { if (!active) return; await task('Preparing question', async () => { const paper = papers.find(p => p.id === active.paperId); if (!paper) throw new Error('Paper not found.'); await prepareQuestion(active, paper); }); }
  async function submitAnswer() { if (!active) return; await task('Reviewing answer', async () => {
    const paper = papers.find(p => p.id === active.paperId); if (!paper) throw new Error('Paper not found.');
    const round = active.rounds.at(-1)!; const answer = active.draft.trim(); if (!answer) throw new Error('Write an answer before continuing.');
    const saved = { ...active, rounds: [...active.rounds.slice(0, -1), { ...round, answer }] }; await persist(saved);
    const followup = validateFollowup(await requestForSession(active, followupPrompt(paper, round.question, answer)));
    if (followup) {
      await persist({ ...saved, phase: 'followup', draft: '', rounds: [...saved.rounds.slice(0, -1), { ...round, answer, followup }] });
      return;
    }
    const feedback = await assessAnswer(paper, round.question, answer, '', '', prompt => requestForSession(active, prompt));
    const attempt = { answer, followupAnswer: '', feedback, at: new Date().toISOString() };
    await persist({ ...saved, phase: 'feedback', draft: '', rounds: [...saved.rounds.slice(0, -1), { ...round, answer, followup: '', followupAnswer: '', attempts: [...round.attempts, attempt] }] });
  }); }
  async function submitFollowup() { if (!active) return; await task('Reviewing answer', async () => {
    const paper = papers.find(p => p.id === active.paperId); if (!paper) throw new Error('Paper not found.');
    const round = active.rounds.at(-1)!; const followupAnswer = active.draft.trim(); if (!followupAnswer) throw new Error('Write a follow-up answer before continuing.');
    const saved = { ...active, rounds: [...active.rounds.slice(0, -1), { ...round, followupAnswer }] }; await persist(saved);
    const feedback = await assessAnswer(paper, round.question, round.answer, round.followup, followupAnswer,
      prompt => requestForSession(active, prompt));
    const attempt = { answer: round.answer, followupAnswer, feedback, at: new Date().toISOString() };
    await persist({ ...saved, phase: 'feedback', draft: '', rounds: [...saved.rounds.slice(0, -1), { ...round, followupAnswer, attempts: [...round.attempts, attempt] }] });
  }); }
  async function nextRound() { if (!active) return; await task('Preparing question', async () => {
    if (active.rounds.length >= active.count) { await persist({ ...active, status: 'complete' }); return; }
    const paper = papers.find(p => p.id === active.paperId); if (!paper) throw new Error('Paper not found.');
    await prepareQuestion(active, paper);
  }); }
  async function pause() { if (active) await task('Saving session', async () => { await persist({ ...active, status: 'paused' }); setPage('overview'); }); }
  async function resume(session: PracticeSession) {
    if ((session.source || 'api') !== source) { setPage('settings'); setError(`This session uses ${session.source === 'local' ? 'Local AI' : 'an API provider'}. Select that AI source to resume.`); return; }
    setActive(session); await task('Resuming session', async () => { await persist({ ...session, status: 'active' }); setPage('practice'); });
  }
  async function end() { if (active) await task('Saving session', async () => { await persist({ ...active, status: 'ended' }); setPage('history'); }); }
  async function retry() { if (active) await persist({ ...active, phase: 'question', draft: '', rounds: [...active.rounds.slice(0, -1), { ...active.rounds.at(-1)!, answer: '', followup: '', followupAnswer: '' }] }); }
  async function exportReport(session: PracticeSession) { await task('Exporting report', async () => { const paper = papers.find(p => p.id === session.paperId); if (!paper) throw new Error('Paper not found.'); const path = await desktop.savePath(`${paper.title.replace(/[^a-z0-9]+/gi, '-')}-practice.pdf`); if (!path) return; await desktop.writeReport(path, reportBytes(session, paper)); setNotice('PDF report saved.'); }); }
  async function removeSession(id: string) { await task('Deleting session', async () => { await desktop.deleteSession(id); setSessions(s => s.filter(x => x.id !== id)); if (active?.id === id) setActive(null); setNotice('Session deleted.'); }); }
  function finishOnboarding() { localStorage.setItem('onboardingComplete', 'true'); setOnboardingComplete(true); }
  return { page, setPage, papers, sessions, active, selectedPaper, setSelectedPaper, focus, setFocus, count, setCount, source, setSource, localStatus, localTestStage, provider, setProvider, cloudflareAccount, setCloudflareAccount, customProviderName, setCustomProviderName, customProviderUrl, setCustomProviderUrl, model, setModel, modelDefaults, connected, consent, consentChecked, setConsentChecked, busy, error, setError, notice, setNotice, search, setSearch, textSize, setTextSize, appearance, setAppearance, colorTheme, setColorTheme, reducedMotion, setReducedMotion, profileName, setProfileName, onboardingComplete, finishOnboarding, importPaper, importLocalModel, deletePaper, connect, testConnection, testLocalModel, disconnect, start, startLocalFromCurrentSession, retryQuestion, updateDraft, submitAnswer, submitFollowup, nextRound, pause, resume, end, retry, exportReport, removeSession };
}
export type AppController = ReturnType<typeof useApp>;
