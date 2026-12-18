export function Switch({ checked, onCheckedChange, label, description }: { checked: boolean; onCheckedChange: (checked: boolean) => void; label: string; description?: string }) {
  return <div className="setting-switch"><button type="button" role="switch" aria-checked={checked} aria-label={label} className={`switch ${checked ? 'checked' : ''}`} onClick={() => onCheckedChange(!checked)}><span className="switch-thumb" /></button><span className="switch-copy"><strong>{label}</strong>{description && <small>{description}</small>}</span></div>;
}
