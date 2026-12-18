import { useState, type CSSProperties, type MouseEvent } from 'react';
import { changeTheme } from '../../ui/changeTheme';
import type { AppController } from '../../app/useApp';
import type { Provider } from '../../domain/types';
import { modelOptions } from '../../services/ai/modelCatalog';
import { ActionIcon } from '../../ui/ActionIcon';
import { Switch } from '../../ui/Switch';
import { ProviderUsage } from './ProviderUsage';

const links: Record<Provider, string> = {
  cloudflare: 'https://developers.cloudflare.com/workers-ai/platform/pricing/',
  nvidia: 'https://build.nvidia.com/',
  huggingface: 'https://huggingface.co/docs/inference-providers/en/pricing',
  cerebras: 'https://inference-docs.cerebras.ai/',
  mistral: 'https://docs.mistral.ai/admin/billing-usage/usage-limits/',

  gemini: 'https://ai.google.dev/gemini-api/terms',
  openrouter: 'https://openrouter.ai/privacy',
  groq: 'https://console.groq.com/docs/your-data',
  custom: 'https://platform.openai.com/docs/api-reference',
};

const appearanceOptions = [
  ['liquid-glass', 'Liquid Glass', 'Translucent functional chrome'],
  ['neumorphism', 'Neumorphism', 'Soft, tactile controls'],
  ['claymorphism', 'Claymorphism', 'Friendly dimensional surfaces'],
  ['dimensional', 'Dimensional Layering', 'Quiet depth and hierarchy'],
  ['oled-dark', 'OLED Dark', 'True black, low-light focus'],
  ['spatial-dark', 'Spatial Dark', 'Layered dark workspace'],
] as const;
const appearanceColors: Record<string, [string, string, string]> = {
  'liquid-glass': ['#e9eef1', '#4d6f7d', '#f7fafb'], neumorphism: ['#e8edf2', '#55718b', '#d4dbe3'],
  claymorphism: ['#fff0e6', '#d26f4b', '#f2c4ad'], dimensional: ['#eef1f3', '#435f72', '#273c4b'],
  'oled-dark': ['#000000', '#8fc7ff', '#111111'], 'spatial-dark': ['#151922', '#a899ff', '#292e3b'],
};
const colorThemes = [
  ['sage', 'Sage', '#f0f1ef', '#54685e'], ['ocean', 'Ocean', '#edf4f7', '#176b82'], ['lavender', 'Lavender', '#f4f1f8', '#76559b'],
  ['sunset', 'Sunset', '#fff3ed', '#b65335'], ['sand', 'Sand', '#f6f1e5', '#80652e'], ['forest', 'Forest', '#edf4ef', '#2c7351'],
  ['berry', 'Berry', '#f8eef3', '#a23f68'], ['slate', 'Slate', '#eef1f5', '#425f83'], ['sky', 'Sky', '#eef7fb', '#247ea1'], ['plum', 'Plum', '#f3eff6', '#7f4d8d'],
] as const;

export function SettingsPage({ app }: { app: AppController }) {
  const [key, setKey] = useState('');
  const [saveKey, setSaveKey] = useState(false);
  const [connectionRevision, setConnectionRevision] = useState(0);
  const options = modelOptions[app.provider];
  const selectedModel = options.some(option => option.id === app.model) ? app.model : 'custom';

  const changeProvider = (provider: Provider) => {
    setKey('');
    app.setProvider(provider);
    app.setModel(app.modelDefaults[provider]);
  };

  return <>
    <div className="page-head"><div><h1>Settings</h1><p className="sub">Connect your provider and set this device's preferences.</p></div></div>
    <div className="two-col settings-panels"><section className="panel" id="ai-source"><h2>AI provider</h2><div className="choice-row" role="group" aria-label="AI source"><button className={`choice ${app.source === 'local' ? 'selected' : ''}`} aria-pressed={app.source === 'local'} onClick={() => app.setSource('local')}><ActionIcon kind="local" />Local AI</button><button className={`choice ${app.source === 'api' ? 'selected' : ''}`} aria-pressed={app.source === 'api'} onClick={() => app.setSource('api')}><ActionIcon kind="cloud" />API provider</button></div><p className="sub">{app.source === 'local' ? 'Questions and feedback run on this device. No paper passages or answers go to a provider.' : 'Selected passages and answers go to your chosen provider after you confirm data sharing.'}</p>
      {app.source === 'local' ? <div className="settings-detail" id="local-model"><h3>Local model</h3><div className="form-stack"><div><strong>Selected model file</strong><p className="sub">{app.localStatus?.modelFile || 'Qwen_Qwen3.5-2B-Q4_K_M.gguf'}</p><small>Imported GGUF files are copied into this app's local data folder. The original file stays where it is.</small></div><button className="btn" disabled={!!app.busy} onClick={() => void app.importLocalModel()}>Select model file…</button><div role="status"><strong>Readiness</strong><p className="sub">{app.localStatus?.message || 'Checking model files…'}</p></div><button className="btn primary" disabled={!app.localStatus?.available || !!app.busy} onClick={() => void app.testLocalModel()}><ActionIcon kind="play" />Test local model</button></div></div> : <div className="settings-detail" id="ai-provider">
        <div className="form-stack">
          <label className="field">Provider
            <select className="select" value={app.provider} onChange={e => changeProvider(e.target.value as Provider)}>
              <option value="gemini">Gemini</option>
              <option value="openrouter">OpenRouter</option>
              <option value="groq">Groq · free tier available</option>
              <option value="cloudflare">Cloudflare Workers AI · free allocation</option>
              <option value="nvidia">NVIDIA NIM · developer access</option>
              <option value="huggingface">Hugging Face · monthly credits</option>
              <option value="cerebras">Cerebras · plan dependent</option>
              <option value="mistral">Mistral · paid API</option>
              <option value="custom">{app.customProviderName} · OpenAI-compatible</option>
            </select>
          </label>
          {app.provider === 'groq' && <small>Get a free-tier API key from the <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">Groq Console</a>. Usage limits depend on your plan.</small>}
          <label className="field">Model
            <select className="select" value={selectedModel} onChange={e => app.setModel(e.target.value === 'custom' ? '' : e.target.value)}>
              {options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
              <option value="custom">Custom model ID</option>
            </select>
            <small>Models and free quotas are controlled by the provider. Use Test connection before practice.</small>
          </label>
          {selectedModel === 'custom' && <label className="field">Custom model ID
            <input className="input" value={app.model} onChange={e => app.setModel(e.target.value)} placeholder={app.provider === 'gemini' ? 'gemini-model-id' : 'provider/model-id'} />
          </label>}
          {app.provider === 'cloudflare' && <label className="field">Cloudflare account ID
            <input className="input" value={app.cloudflareAccount} onChange={e => app.setCloudflareAccount(e.target.value.trim())} placeholder="32-character account ID" />
            <small>Find this in your Cloudflare dashboard. Use an API token with Workers AI permission.</small>
          </label>}
          {app.provider === 'custom' && <>
            <label className="field">Provider name
              <input className="input" value={app.customProviderName} onChange={e => app.setCustomProviderName(e.target.value)} placeholder="My API provider" />
            </label>
            <label className="field">OpenAI-compatible base URL
              <input className="input" type="url" value={app.customProviderUrl} onChange={e => app.setCustomProviderUrl(e.target.value)} placeholder="https://api.example.com/v1" />
              <small>Uses the provider's /chat/completions endpoint. Keep the URL on HTTPS.</small>
            </label>
          </>}
          <label className="field" id="api-key">API key
            <input className="input" type="password" autoComplete="off" value={key} onChange={e => setKey(e.target.value)} placeholder="Enter your personal key" />
            <small>{app.connected ? 'A key is connected. Enter a new one to replace it.' : 'No key connected.'}</small>
          </label>
          <Switch checked={saveKey} onCheckedChange={setSaveKey} label="Save key securely" description="Store it in Windows Credential Manager. Otherwise it is kept only until the app closes." />
          <div className="button-row">
            <button className="btn primary" disabled={!key.trim() || !app.model.trim() || !!app.busy} onClick={() => { void app.connect(key, saveKey).then(ok => { if (ok) { setKey(''); setConnectionRevision(n => n + 1); } }); }}><ActionIcon kind="key" />Connect key</button>
            <button className="btn" disabled={!app.connected || !app.model.trim() || !!app.busy} onClick={() => void app.testConnection()}><ActionIcon kind="confirm" />Test connection</button>
            <button className="btn danger" disabled={!app.connected || !!app.busy} onClick={() => void app.disconnect()}><ActionIcon kind="delete" />Remove key</button>
          </div>
          <a href={links[app.provider]} target="_blank" rel="noreferrer">Read {app.provider === 'gemini' ? 'Gemini' : app.provider === 'groq' ? 'Groq' : app.provider === 'cloudflare' ? 'Cloudflare' : app.provider === 'nvidia' ? 'NVIDIA' : app.provider === 'huggingface' ? 'Hugging Face' : app.provider === 'cerebras' ? 'Cerebras' : app.provider === 'mistral' ? 'Mistral' : app.provider === 'custom' ? app.customProviderName : 'OpenRouter'} data-use information</a>
          <ProviderUsage key={`${app.provider}:${connectionRevision}`} provider={app.provider} connected={app.connected} />
        </div>
      </div>}
      </section>
      <section className="panel"><h2>Appearance</h2><div className="form-stack">
        <fieldset className="theme-picker unified-theme" id="appearance" onClickCapture={rememberThemeOrigin}><legend>Theme</legend><p className="sub">Visual style</p><div className="theme-grid" role="radiogroup" aria-label="Appearance themes">{appearanceOptions.map(([value, label, description]) => { const colors = appearanceColors[value]; return <button type="button" role="radio" aria-checked={app.appearance === value} aria-label={`${label}: ${description}`} className={`theme-option ${app.appearance === value ? 'selected' : ''}`} onClick={() => { if (app.appearance !== value) changeTheme(() => { document.documentElement.dataset.theme = value; app.setAppearance(value); }, app.reducedMotion); }} key={value}><span className="theme-swatch" style={{ background: `conic-gradient(${colors[1]} 0 33%, ${colors[2]} 33% 66%, ${colors[0]} 66% 100%)` }} aria-hidden="true" /><span>{label}</span></button>; })}</div>
        <div className="theme-palette" id="color-template"><p className="sub">Color</p><div className="theme-grid" role="radiogroup" aria-label="Color templates">{colorThemes.map(([value, label, canvas, accent]) => <button type="button" role="radio" aria-checked={app.colorTheme === value} aria-label={`${label} color template`} className={`theme-option ${app.colorTheme === value ? 'selected' : ''}`} onClick={() => { if (app.colorTheme !== value) changeTheme(() => { document.documentElement.dataset.palette = value; app.setColorTheme(value); }, app.reducedMotion); }} key={value}><span className="theme-swatch" style={{ background: `linear-gradient(135deg, ${canvas} 48%, ${accent} 49%)` }} aria-hidden="true" /><span>{label}</span></button>)}</div></div><small>Style and color are saved on this device.</small></fieldset>
        <label className="field text-size-field" id="text-size"><span className="text-size-label"><span>Text size</span><output>{app.textSize}%</output></span><input className="text-size-range" style={{ '--range-progress': `${((app.textSize - 100) / 75) * 100}%` } as CSSProperties} aria-label="Text size" type="range" min="100" max="175" step="5" value={app.textSize} onChange={e => app.setTextSize(Number(e.target.value))} /><small>Applies throughout the app.</small></label>
        <div id="reduce-motion"><Switch checked={app.reducedMotion} onCheckedChange={app.setReducedMotion} label="Reduce motion" description="Remove interface animations and transitions." /></div>
        {app.source === 'api' && <div><strong>Sent to your provider</strong><p className="sub">Relevant paper passages and your typed answers are sent when you request questions or feedback. The app asks for confirmation for each paper and provider pair.</p></div>}
      </div></section>
    </div>
  </>;
}


function rememberThemeOrigin(event: MouseEvent<HTMLFieldSetElement>) {
  const button = (event.target as HTMLElement).closest('button');
  if (!button) return;
  const rect = button.getBoundingClientRect();
  const x = event.detail ? event.clientX : rect.left + rect.width / 2;
  const y = event.detail ? event.clientY : rect.top + rect.height / 2;
  document.documentElement.style.setProperty('--theme-origin', `${x}px ${y}px`);
}
