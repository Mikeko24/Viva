import type { AppController } from '../../app/useApp';
import { priorities } from '../../domain/practicePriorities';
import { ActionIcon } from '../../ui/ActionIcon';

export function OverviewPage({ app }: { app: AppController }) {
  const recent = app.sessions.slice(0, 4);
  const ongoing = app.sessions.find(s => s.data.status === 'active' || s.data.status === 'paused');
  const latest = recent.find(s => s.data.rounds.some(r => r.attempts.length));
  const paper = app.papers.find(p => p.id === (ongoing?.paperId || app.selectedPaper));
  const completed = app.sessions.filter(s => s.data.status === 'complete').length;
  const next = latest ? priorities(latest.data) : [];
  const action = ongoing ? 'Resume session' : paper ? 'Set up practice' : 'Add a paper';
  const practicedDays = new Set(app.sessions.filter(s => s.data.rounds.some(r => r.attempts.length)).map(s => new Date(s.data.updatedAt).toLocaleDateString('en-CA')));
  const activityEnd = new Date(); activityEnd.setHours(0, 0, 0, 0);
  const activityStart = new Date(activityEnd); activityStart.setDate(activityEnd.getDate() - 364 - activityEnd.getDay());
  const activityDays = Array.from({ length: 371 }, (_, index) => { const date = new Date(activityStart); date.setDate(activityStart.getDate() + index); return { date, key: date.toLocaleDateString('en-CA'), week: Math.floor(index / 7), row: date.getDay() }; });
  const activityMonths = activityDays.filter(day => day.date.getDate() <= 7 && day.date.getDay() === 0).map(day => ({ label: day.date.toLocaleDateString(undefined, { month: 'short' }), week: day.week }));

  return <>
    <div className="page-head overview-head"><div><h1>{app.profileName ? `Good day, ${app.profileName}` : 'Overview'}</h1><p className="sub">{paper ? 'Continue with your paper or review past practice.' : 'Add a paper to begin defense practice.'}</p></div>{paper && <button className="btn primary lg" onClick={() => app.setPage('papers')}><ActionIcon kind="add" />Add a paper</button>}</div>
    <div className="grid-lead">
      <section className="feature"><div className="feature-copy"><h2>Continue practice</h2><p className="feature-title">{paper ? paper.title : 'Start with your paper'}</p><p className="feature-detail">{paper ? `${paper.version} · ${ongoing?.data.focus || 'Choose a focus'}` : 'Upload a searchable PDF to prepare questions about your study.'}</p></div><div className="paper-motif" aria-hidden="true"><span className="paper-motif-back"/><span className="paper-motif-front"><i/><i/><i/><i/></span></div><button className="btn dark" onClick={() => { if (ongoing) void app.resume(ongoing.data); else { if (paper) app.setSelectedPaper(paper.id); app.setPage(paper ? 'practice' : 'papers'); } }}><ActionIcon kind={paper ? 'play' : 'add'} />{action}</button></section>
      <div className="stats" aria-label="Practice summary">
        <div className="stat"><span>Sessions completed</span><strong>{completed}</strong></div>
        <div className="stat"><span>Areas to rehearse</span><strong>{next.length || '—'}</strong></div>
        <div className="stat"><span>Last practiced</span><strong>{latest ? new Date(latest.data.updatedAt).toLocaleDateString() : '—'}</strong></div>
      </div>
    </div>
    <div className="grid-lower">
      <section className="panel report-panel"><div className="panel-heading"><div><h2>Practice activity</h2><p className="sub">Daily practice over the last year.</p></div><button className="btn" onClick={() => app.setPage('history')}>View history</button></div><div className="activity-heatmap" role="img" aria-label="Practice activity calendar for the last year"><div className="activity-months">{activityMonths.map(month => <span key={`${month.label}-${month.week}`} style={{ gridColumn: month.week + 1 }}>{month.label}</span>)}</div><div className="activity-calendar">{activityDays.map(day => <span key={day.key} className={`activity-dot ${practicedDays.has(day.key) ? 'active' : ''}`} style={{ gridColumn: day.week + 1, gridRow: day.row + 1 }} title={`${day.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}${practicedDays.has(day.key) ? ' · Practiced' : ' · No practice'}`} aria-label={`${day.date.toLocaleDateString()}${practicedDays.has(day.key) ? ', practiced' : ', no practice'}`} />)}</div></div></section>
      <section className="panel recent-panel"><h2>Recent sessions</h2>{recent.length ? <div className="list">{recent.map(s => { const p = app.papers.find(x => x.id === s.paperId); return <div className="row" key={s.id}><div className="row-main"><strong>{p?.title} · {p?.version}</strong><small>{new Date(s.data.createdAt).toLocaleDateString()} · {s.data.focus} · {s.data.rounds.filter(r => r.attempts.length).length} rounds reviewed</small></div><button className="btn" onClick={() => app.setPage('history')}><ActionIcon kind="view" />Review session</button></div>; })}</div> : <div className="empty"><strong>No sessions yet</strong><p>Complete a practice round to review your answers and feedback here.</p></div>}</section>
      <aside className="panel next-panel"><h2>Next to rehearse</h2>{next.length ? <ol className="priority-list">{next.map((x, i) => <li key={i}>{x}</li>)}</ol> : <p className="sub">Practice feedback will show what to work on next.</p>}</aside>
    </div>
  </>;
}
