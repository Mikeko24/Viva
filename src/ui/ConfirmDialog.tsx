import { useEffect, useRef } from 'react';

export function ConfirmDialog({ title, message, confirmLabel = 'Confirm', destructive = false, hideCancel = false, onConfirm, onCancel }: { title: string; message: string; confirmLabel?: string; destructive?: boolean; hideCancel?: boolean; onConfirm: () => void; onCancel: () => void }) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { cancelRef.current?.focus(); const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onCancel(); }; window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey); }, [onCancel]);
  return <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onCancel(); }}><section className="modal" role="alertdialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-message"><h2 id="modal-title">{title}</h2><p id="modal-message">{message}</p><div className="modal-actions">{!hideCancel && <button ref={cancelRef} className="btn" onClick={onCancel}>Cancel</button>}<button ref={hideCancel ? cancelRef : undefined} className={`btn ${destructive ? 'danger' : 'primary'}`} onClick={onConfirm}>{confirmLabel}</button></div></section></div>;
}
