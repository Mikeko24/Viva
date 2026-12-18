import { useState } from 'react';
import type { AppController } from '../../app/useApp';
import { ActionIcon } from '../../ui/ActionIcon';

const appearances = [['dimensional', 'Dimensional Layering'], ['liquid-glass', 'Liquid Glass'], ['claymorphism', 'Claymorphism'], ['oled-dark', 'OLED Dark']] as const;
const colors = [['sage', 'Sage', '#54685e'], ['ocean', 'Ocean', '#176b82'], ['lavender', 'Lavender', '#76559b'], ['sunset', 'Sunset', '#b65335']] as const;

export function OnboardingWizard({ app }: { app: AppController }) {
  const [step, setStep] = useState(0);
  const [key, setKey] = useState('');
  const [saveKey, setSaveKey] = useState(false);
  const [error, setError] = useState('');
  const steps = ['You', 'AI source', 'Appearance'];
  const next = () => { setError(''); if (!app.profileName.trim()) { setError('Enter a name to continue.'); return; } setStep(value => Math.min(value + 1, 2)); };
  const finish = () => { app.finishOnboarding(); };
  async function connectAndContinue() {
    if (app.source === 'api' && key.trim()) {
      const ok = await app.connect(key, saveKey);
      if (!ok) { setError('The key could not be connected. You can finish setup in Settings.'); return; }
      setKey('');
    }
    next();
  }
  return <main className="onboarding-page" aria-labelledby="onboarding-title">
    <section className="onboarding-card">
      <div className="onboarding-top"><span className="onboarding-mark"><ActionIcon kind="paper" /></span><button className="onboarding-skip" onClick={finish}>Skip for now</button></div>
      <div className="onboarding-progress" aria-label={`Setup step ${step + 1} of ${steps.length}`}>{steps.map((label, index) => <span key={label} className={index <= step ? 'active' : ''}>{index + 1}. {label}</span>)}</div>
      <div className="onboarding-stage" key={step}>
        {step === 0 && <><p className="onboarding-kicker">A calmer way to prepare</p><h1 id="onboarding-title">What should we call you?</h1><p className="onboarding-copy">This name stays on this device and helps make the practice room feel like yours.</p><label className="field">Your name<input autoFocus className="input" value={app.profileName} onChange={e => app.setProfileName(e.target.value)} placeholder="e.g. Alex" /></label><button className="btn primary lg" onClick={next}>Continue <ActionIcon kind="next" /></button></>}
        {step === 1 && <><p className="onboarding-kicker">Choose your starting point</p><h1 id="onboarding-title">How should your panelist think?</h1><p className="onboarding-copy">You can change this any time. Local AI keeps your paper on this device; an API provider uses your own key.</p><div className="onboarding-choices"><button className={`onboarding-choice ${app.source === 'local' ? 'selected' : ''}`} onClick={() => app.setSource('local')}><ActionIcon kind="local" /><span><strong>Local AI</strong><small>Private and offline when the local model is ready.</small></span></button><button className={`onboarding-choice ${app.source === 'api' ? 'selected' : ''}`} onClick={() => app.setSource('api')}><ActionIcon kind="cloud" /><span><strong>API provider</strong><small>Use Gemini or OpenRouter with your personal key.</small></span></button></div>{app.source === 'api' && <div className="onboarding-provider"><label className="field">Provider<select className="select" value={app.provider} onChange={e => { const provider = e.target.value as typeof app.provider; app.setProvider(provider); app.setModel(app.modelDefaults[provider]); }}><option value="gemini">Gemini · {app.modelDefaults.gemini}</option><option value="openrouter">OpenRouter · {app.modelDefaults.openrouter}</option></select></label><label className="field">API key <input className="input" type="password" autoComplete="off" value={key} onChange={e => setKey(e.target.value)} placeholder="Enter your personal key" /></label><label className="onboarding-check"><input type="checkbox" checked={saveKey} onChange={e => setSaveKey(e.target.checked)} /> Save securely in Windows Credential Manager</label></div>}{error && <p className="onboarding-error" role="alert">{error}</p>}<button className="btn primary lg" onClick={() => void connectAndContinue()} disabled={!!app.busy}>Continue <ActionIcon kind="next" /></button></>}
        {step === 2 && <><p className="onboarding-kicker">Make it yours</p><h1 id="onboarding-title">Choose an appearance</h1><p className="onboarding-copy">You can refine the visual system and color template later in Settings.</p><fieldset className="onboarding-fieldset"><legend>Visual system</legend><div className="onboarding-grid">{appearances.map(([value, label]) => <button key={value} className={`onboarding-tile ${app.appearance === value ? 'selected' : ''}`} aria-pressed={app.appearance === value} onClick={() => app.setAppearance(value)}><span className={`onboarding-swatch ${value}`} />{label}</button>)}</div></fieldset><fieldset className="onboarding-fieldset"><legend>Color template</legend><div className="onboarding-grid colors">{colors.map(([value, label, accent]) => <button key={value} className={`onboarding-tile ${app.colorTheme === value ? 'selected' : ''}`} aria-pressed={app.colorTheme === value} onClick={() => app.setColorTheme(value)}><span className="onboarding-color" style={{ background: accent }} />{label}</button>)}</div></fieldset><button className="btn primary lg" onClick={finish}>Start exploring <ActionIcon kind="next" /></button></>}
      </div>
      <p className="onboarding-foot">You can revisit every choice in Settings.</p>
    </section>
  </main>;
}
