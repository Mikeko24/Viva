import { useState } from 'react';
import type { AppController } from '../../app/useApp';
import { priorities } from '../../domain/practicePriorities';
import { sessionScores } from '../../domain/sessionScores';
import type { SavedSession } from '../../domain/types';
import { FeedbackView } from '../feedback/FeedbackView';
import { ActionIcon } from '../../ui/ActionIcon';
import { ConfirmDialog } from '../../ui/ConfirmDialog';

function SessionRow({ session, app, onView }: { session: SavedSession; app: AppController; onView: () => void }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const scores = sessionScores(session.data);
  const next = priorities(session.data);
  const reviewed = session.data.rounds.filter(round => round.attempts.length).length;
  return <div className="row">
    <div className="row-main">
      <strong>{new Date(session.data.createdAt).toLocaleString()} · {session.data.focus}</strong>
      <small>{reviewed}/{session.data.count} rounds · {session.data.status} · {session.data.source === 'local' ? 'Local AI' : session.data.provider} · {session.data.model}</small>
      {scores && <small>AI practice scores, rounded average · Accuracy {scores.accuracy}/5 · Completeness {scores.completeness}/5 · Clarity {scores.clarity}/5</small>}
      {next.length > 0 && <small>Next to rehearse: {next.join(' · ')}</small>}
    </div>
    <div className="button-row">
      <button className="btn" onClick={onView}><ActionIcon kind="view" />View</button>
      {session.data.status === 'paused' && <button className="btn primary" onClick={() => void app.resume(session.data)}><ActionIcon kind="play" />Resume</button>}
      <button className="btn danger" onClick={() => setConfirmDelete(true)}><ActionIcon kind="delete" />Delete</button>
    </div>
    {confirmDelete && <ConfirmDialog title="Delete practice session?" message="This removes the session and its answers from History." confirmLabel="Delete" destructive onConfirm={() => { setConfirmDelete(false); void app.removeSession(session.id); }} onCancel={() => setConfirmDelete(false)} />}
  </div>;
}

export function HistoryPage({ app }: { app: AppController }) {
  const [selected, setSelected] = useState('');
  const rows = app.sessions.filter(session => {
    const paper = app.papers.find(item => item.id === session.paperId);
    return `${paper?.title} ${paper?.version} ${session.data.focus}`.toLowerCase().includes(app.search.toLowerCase());
  });
  const detail = rows.find(session => session.id === selected)?.data;
  const paper = app.papers.find(item => item.id === detail?.paperId);
  const grouped = app.papers.map(item => ({ paper: item, sessions: rows.filter(session => session.paperId === item.id) })).filter(group => group.sessions.length);

  return <>
    <div className="page-head"><div><h1>History</h1><p className="sub">Sessions stay with the exact paper version you practiced.</p></div></div>
    {detail ? <div className="panel">
      <div className="page-head"><div><button className="btn" onClick={() => setSelected('')}><ActionIcon kind="back" />Back to sessions</button><h2 style={{ marginTop: 18 }}>{paper?.title} · {paper?.version}</h2><p className="sub">{detail.focus} · {new Date(detail.createdAt).toLocaleString()} · {detail.rounds.filter(round => round.attempts.length).length} completed rounds · {detail.source === 'local' ? 'Local AI' : detail.provider} · {detail.model}</p></div><button className="btn primary" onClick={() => void app.exportReport(detail)}><ActionIcon kind="export" />Export PDF</button></div>
      <div className="feedback-section"><h3>Next to rehearse</h3>{priorities(detail).length ? <ol>{priorities(detail).map((item, index) => <li key={index}>{item}</li>)}</ol> : <p>Complete a round to see practice priorities.</p>}</div>
      {detail.rounds.map((round, index) => <div className="history-round" key={index}>
        <h3>Round {index + 1}: {round.question}</h3><p><strong>Your answer:</strong> {round.answer || 'No answer yet'}</p>{round.followup && <p><strong>Follow-up:</strong> {round.followup}</p>}
        {round.attempts.map((attempt, retry) => <div key={retry}><p><strong>{retry ? `Retry ${retry}` : 'Feedback'}</strong></p><FeedbackView feedback={attempt.feedback} answer={attempt.answer} followupAnswer={attempt.followupAnswer}/></div>)}
      </div>)}
    </div> : grouped.length ? grouped.map(group => <section className="panel history-group" key={group.paper.id}>
      <h2>{group.paper.title} · {group.paper.version}</h2>
      <p className="sub">AI-generated practice scores appear in date order below. Compare them with your answers and feedback.</p>
      <div className="list">{group.sessions.map(session => <SessionRow key={session.id} session={session} app={app} onView={() => setSelected(session.id)}/>)}</div>
    </section>) : <div className="panel empty"><strong>{app.search ? 'No matching sessions' : 'No sessions yet'}</strong><p>{app.search ? 'Try a different search.' : 'Complete a practice round and it will appear here.'}</p></div>}
  </>;
}
