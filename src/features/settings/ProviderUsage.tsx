import { useEffect, useState } from 'react';
import type { Provider } from '../../domain/types';
import { desktop, type ProviderUsage as Usage } from '../../platform/desktop';

export function ProviderUsage({ provider, connected }: { provider: Provider; connected: boolean }) {
  const [usage, setUsage] = useState<Usage | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let current = true;
    setUsage(null); setError(''); setLoading(false);
    if (provider !== 'openrouter' || !connected) return () => { current = false; };
    setLoading(true);
    void desktop.openRouterUsage().then(data => {
      if (current) setUsage(data);
    }).catch(reason => {
      if (current) setError(String(reason).replace(/^Error: /, ''));
    }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [provider, connected, revision]);

  const daily = usage?.free_model_daily_requests;
  const money = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 4, minimumFractionDigits: 2 }).format(value);
  return <section className="provider-usage" aria-labelledby="provider-usage-title">
    <div className="usage-heading"><h3 id="provider-usage-title">Usage remaining</h3>
      {provider === 'openrouter' && connected && <button type="button" className="btn" disabled={loading} onClick={() => setRevision(n => n + 1)}>Refresh</button>}
    </div>
    <div role="status" aria-live="polite">
      {loading ? <p className="sub">Checking OpenRouter usage…</p> :
       error ? <p className="sub">{error}</p> :
       !connected ? <p className="sub">Connect a key to check available usage.</p> :
       provider !== 'openrouter' ? <p className="sub">This provider does not have a usage meter connected in Viva.
         {provider === 'gemini' && <> <a href="https://aistudio.google.com/usage" target="_blank" rel="noreferrer">Open Gemini usage dashboard</a></>}</p> :
       usage && <>
         {daily && <div className="usage-metric"><div><strong>Free requests today</strong><span>{daily.remaining.toLocaleString()} remaining of {daily.limit.toLocaleString()}</span></div>
           {daily.limit > 0 && <progress value={Math.min(daily.used, daily.limit)} max={daily.limit} aria-label="Free requests used today" />}</div>}
         <div className="usage-metric"><div><strong>API key spending</strong><span>{money(usage.usage)} total</span></div>
           {usage.limit != null && usage.limit_remaining != null ? <>
             <small>{money(usage.limit_remaining)} remaining of {money(usage.limit)}{usage.limit_reset ? ` · resets ${usage.limit_reset}` : ''}</small>
             {usage.limit > 0 && <progress value={Math.max(0, Math.min(usage.limit, usage.limit - usage.limit_remaining))} max={usage.limit} aria-label="Key spending limit used" />}
           </> : <small>No per-key spending cap reported.</small>}
         </div>
         <small>Free requests reset at midnight UTC. Key spending is in USD and may include other apps using this key.</small>
       </>}
    </div>
  </section>;
}
