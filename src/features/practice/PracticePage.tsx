import { useEffect, useState } from 'react';
import type { AppController } from '../../app/useApp';
import type { Focus } from '../../domain/types';
import { FeedbackView } from '../feedback/FeedbackView';
import { desktop } from '../../platform/desktop';
import { ActionIcon } from '../../ui/ActionIcon';
import { VoiceAnswerControl } from './VoiceAnswerControl';
import { speak, stopSpeaking } from '../../services/speech/browserSpeech';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
const providerLinks = { cloudflare: 'https://developers.cloudflare.com/workers-ai/platform/pricing/', nvidia: 'https://build.nvidia.com/', huggingface: 'https://huggingface.co/docs/inference-providers/en/pricing', cerebras: 'https://inference-docs.cerebras.ai/', mistral: 'https://docs.mistral.ai/admin/billing-usage/usage-limits/',  groq: 'https://console.groq.com/docs/your-data', gemini: 'https://ai.google.dev/gemini-api/terms', openrouter: 'https://openrouter.ai/privacy', custom: 'https://platform.openai.com/docs/api-reference' };
export function PracticePage({ app }: { app: AppController }) {
  const [confirmEnd, setConfirmEnd] = useState(false);
  const session = app.active;
  if (!session || session.status === 'complete' || session.status === 'ended') return <Setup app={app}/>;
  const paper = app.papers.find(p => p.id === session.paperId);
  const round = session.rounds.at(-1);
  const reviewed = session.rounds.filter(r => r.attempts.length > 0).length;
  const sessionSource = session.source || 'api';
  const sourceMismatch = sessionSource !== app.source;
  return <>
    <div className="page-head"><div><h1>{paper?.title || 'Practice session'}</h1><p className="sub">{paper?.version} · {session.focus} · Question {Math.max(1, session.rounds.length)} of {session.count}</p></div>
      <div className="button-row"><button className="btn" onClick={() => void app.pause()}><ActionIcon kind="pause" />Pause</button><button className="btn danger" onClick={() => setConfirmEnd(true)}><ActionIcon kind="stop" />End session</button></div>
    </div>
    <div className="session-progress" role="progressbar" aria-label="Questions reviewed" aria-valuemin={0} aria-valuemax={session.count} aria-valuenow={reviewed}><span style={{ width: `${reviewed / session.count * 100}%` }} /></div>
    {sourceMismatch && <section className="panel" role="status" style={{ marginBottom: 16 }}><h2>This session uses {sessionSource === 'api' ? 'an API provider' : 'Local AI'}</h2><p className="sub">It began with {sessionSource === 'api' ? 'an API provider' : 'Local AI'}. Changing Settings does not change an existing session. Your current answer draft remains saved.</p><div className="button-row"><button className="btn" disabled={!!app.busy} onClick={() => { app.setError(''); app.setSource(sessionSource); }}>Continue this session with {sessionSource === 'api' ? 'API provider' : 'Local AI'}</button>{app.source === 'local' && <button className="btn primary" disabled={!!app.busy || !app.localStatus?.available} onClick={() => void app.startLocalFromCurrentSession()}>Start new Local AI practice</button>}</div>{app.source === 'local' && !app.localStatus?.available && <p className="sub">{app.localStatus?.message || 'Check the local model in Settings before starting.'}</p>}</section>}
    {!round ? <div className="panel interrupted-panel"><p>Question preparation was interrupted. You can retry without losing this session.</p><button className="btn primary" disabled={sourceMismatch || !!app.busy} onClick={() => void app.retryQuestion()}><ActionIcon kind="retry" />Prepare question</button></div> :
      <div className="defense"><section className="panel defense-main"><div className="practice-scene" key={`${session.rounds.length}-${session.phase}`}><div className="question-heading"><h2>{session.phase === 'feedback' ? 'Round feedback' : session.phase === 'followup' ? 'Panelist follow-up' : 'Panelist question'}</h2>{session.phase !== 'feedback' && <ReadAloudButton text={session.phase === 'followup' ? round.followup : round.question} />}</div><p className="question">{session.phase === 'followup' ? round.followup : round.question}</p>
        {session.phase === 'feedback' ? <FeedbackView key={round.attempts.at(-1)?.at} feedback={round.attempts.at(-1)?.feedback} answer={round.answer} followupAnswer={round.followupAnswer} animateScores /> : <div className="form-stack"><label className="field">{session.phase === 'followup' ? 'Your follow-up answer' : 'Your answer'}<textarea className="textarea" value={session.draft} onChange={e => void app.updateDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (!sourceMismatch && !app.busy && session.draft.trim()) void (session.phase === 'question' ? app.submitAnswer() : app.submitFollowup()); } }} placeholder="Type your answer or use the microphone…"/></label><VoiceAnswerControl onTranscript={text => app.updateDraft(`${session.draft}${session.draft && !session.draft.endsWith(' ') ? ' ' : ''}${text}`)} /><button className="btn primary" disabled={sourceMismatch || !!app.busy || !session.draft.trim()} onClick={() => void (session.phase === 'question' ? app.submitAnswer() : app.submitFollowup())}><ActionIcon kind="next" />{session.phase === 'question' ? 'Review answer' : 'Review follow-up'}</button></div>}</div>
        {session.phase === 'feedback' && <div className="button-row" style={{ marginTop: 20 }}><button className="btn" onClick={() => void app.retry()}><ActionIcon kind="retry" />Try again</button><button className="btn primary" disabled={sourceMismatch || !!app.busy} onClick={() => void app.nextRound()}><ActionIcon kind={session.rounds.length >= session.count ? 'confirm' : 'next'} />{session.rounds.length >= session.count ? 'Finish session' : 'Next question'}</button></div>}
      </section><aside className="panel evidence-panel"><h2>Paper Evidence</h2>{round.questionEvidence.verified ? <div className="evidence"><strong>Page {round.questionEvidence.page}</strong><p>{round.questionEvidence.excerpt}</p></div> : <p className="muted">Evidence not found</p>}<button className="btn" onClick={() => void desktop.openPaper(session.paperId).catch(e => app.setError(String(e)))}><ActionIcon kind="paper" />Open full paper</button></aside></div>}
    {confirmEnd && <ConfirmDialog title="End this session?" message="Completed rounds and answers will remain in History." confirmLabel="End session" destructive onConfirm={() => { setConfirmEnd(false); void app.end(); }} onCancel={() => setConfirmEnd(false)} />}
  </>;
}
function ReadAloudButton({ text }: { text: string }) {
  const [reading, setReading] = useState(false);
  useEffect(() => () => stopSpeaking(), []);
  function toggle() {
    if (reading) { stopSpeaking(); setReading(false); return; }
    setReading(speak(text, () => setReading(false)));
  }
  return <button type="button" className="btn" onClick={toggle} aria-pressed={reading}><ActionIcon kind={reading ? 'stop' : 'speaker'} />{reading ? 'Cancel reading' : 'Read aloud'}</button>;
}
function Setup({ app }: { app: AppController }) {
  const isLocal = app.source === 'local';
  const ready = isLocal ? !!app.localStatus?.available : app.connected && !!app.model.trim() && (app.consent || app.consentChecked);
  return <div className="practice-setup"><div className="page-head"><div><h1>Practice setup</h1></div></div>
    <div className="two-col"><section className="panel"><div className="form-stack">
      <label className="field">Paper version<select className="select" value={app.selectedPaper} onChange={e => app.setSelectedPaper(e.target.value)}><option value="">Select a paper</option>{app.papers.map(p => <option value={p.id} key={p.id}>{p.title} · {p.version}</option>)}</select></label>
      <fieldset className="panel-focus"><legend className="field">Panel focus</legend><div className="panel-focus-options">{(['all', 'general', 'methodology', 'results', 'limitations'] as Focus[]).map(f => <button key={f} type="button" className={`panel-focus-option ${app.focus === f ? 'selected' : ''}`} aria-pressed={app.focus === f} onClick={() => app.setFocus(f)}><ActionIcon kind={f} />{f}</button>)}</div></fieldset>
      <label className="field">Question rounds<select className="select" value={app.count} onChange={e => app.setCount(Number(e.target.value))}>{Array.from({ length: 10 }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}</select></label>
      {isLocal ? <div className="panel" style={{ padding: 16 }}><strong>Local AI · {app.localStatus?.modelFile}</strong><p className="sub">Selected passages and your answers stay on this device. The bundled model generates questions and feedback without a provider key.</p></div> : <div className="panel" style={{ padding: 16 }}><strong>Before sending content</strong><p className="sub">Relevant excerpts from this paper and your typed answers will be sent to {({ gemini: 'Gemini', openrouter: 'OpenRouter', groq: 'Groq', cloudflare: 'Cloudflare', nvidia: 'NVIDIA', huggingface: 'Hugging Face', cerebras: 'Cerebras', mistral: 'Mistral', custom: app.customProviderName })[app.provider]} for questions and feedback. The full PDF stays on this device. <a href={providerLinks[app.provider]} target="_blank" rel="noreferrer">Provider data-use information</a>.</p>{!app.consent && <label className="consent" style={{ marginTop: 14 }}><input type="checkbox" checked={app.consentChecked} onChange={e => app.setConsentChecked(e.target.checked)}/><span>I understand and agree to send selected paper passages and answers to this provider.</span></label>}{app.consent && <p className="sub">You confirmed this paper and provider combination earlier.</p>}</div>}
      <button className="btn primary" disabled={!app.selectedPaper || !ready || !!app.busy} onClick={() => void app.start()}><ActionIcon kind="play" />Start practice</button>
      {!app.papers.length && <p className="sub">Add a searchable PDF in My Papers to begin.</p>}
      {isLocal && !app.localStatus?.available && <p className="sub">The local model is missing. Check Settings or rebuild the portable folder.</p>}
      {!isLocal && !app.connected && <p className="sub">Connect a provider key in Settings to begin.</p>}
      {!isLocal && !app.model.trim() && <p className="sub">Choose a model in Settings to begin.</p>}
    </div></section></div></div>;
}


