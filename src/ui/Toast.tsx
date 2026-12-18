import { CheckCircle, WarningCircle, X } from '@phosphor-icons/react';
import type { AppController } from '../app/useApp';

export function Toast({ app }: { app: AppController }) {
  const kind = app.error ? 'error' : app.busy ? 'busy' : app.notice ? 'success' : null;
  if (!kind) return null;
  const message = app.error || (app.busy === 'Testing local model' ? 'Testing local model' : app.busy) || app.notice;
  const Icon = kind === 'error' ? WarningCircle : CheckCircle;
  return <div className={`toast toast-${kind}`} role={kind === 'error' ? 'alert' : 'status'} aria-live={kind === 'error' ? 'assertive' : 'polite'}>
    {kind === 'busy' ? <span className="toast-orb" aria-hidden="true"><img src="/thinking-orbs/solving-light.gif" alt="" /></span> : <Icon size={20} weight="regular" aria-hidden="true" />}
    <div className="toast-copy"><strong>{message}</strong>{app.busy === 'Testing local model' && app.localTestStage && <><span>{app.localTestStage.label}</span><span className="toast-steps" aria-label={`Step ${app.localTestStage.step} of 4`}>{[1, 2, 3, 4].map(step => <i key={step} className={step <= app.localTestStage!.step ? 'done' : ''} />)}</span></>}</div>
    {kind !== 'busy' && <button className="toast-close" type="button" aria-label="Dismiss notification" onClick={() => { app.setError(''); app.setNotice(''); }}><X size={17} aria-hidden="true" /></button>}
  </div>;
}
