import { invoke } from '@tauri-apps/api/core';
import { open, save } from '@tauri-apps/plugin-dialog';
import type { AiSource, Paper, Provider, SavedSession } from '../domain/types';

export type LocalStatus = { modelFile: string; modelId: string; modelFound: boolean; runtimeFound: boolean; available: boolean; loaded: boolean; message: string };

export type ProviderUsage = {
  usage: number; limit: number | null; limit_remaining: number | null; limit_reset: string | null;
  free_model_daily_requests: { used: number; limit: number; remaining: number } | null;
};

export const inDesktop = '__TAURI_INTERNALS__' in window;
const desktopOnly = () => { throw new Error('This action is available in the Windows desktop app. Start with npm run tauri dev.'); };

export const desktop = {
  setWindowColors: (background: number, foreground: number, dark: boolean) => inDesktop
    ? invoke<void>('set_window_colors', { background, foreground, dark }) : Promise.resolve(),
  listPapers: () => inDesktop ? invoke<Paper[]>('list_papers') : Promise.resolve([]),
  listSessions: () => inDesktop ? invoke<SavedSession[]>('list_sessions') : Promise.resolve([]),
  pickPdf: () => inDesktop ? open({ multiple: false, filters: [{ name: 'PDF', extensions: ['pdf'] }] }) : Promise.resolve(null),
  importPaper: (path: string, version: string) => inDesktop ? invoke<Paper>('import_paper', { path, version }) : desktopOnly(),
  deletePaper: (id: string) => inDesktop ? invoke<void>('delete_paper', { id }) : desktopOnly(),
  saveSession: (session: SavedSession) => invoke<void>('save_session', { session }),
  deleteSession: (id: string) => invoke<void>('delete_session', { id }),
  hasConsent: (paperId: string, provider: Provider) => inDesktop ? invoke<boolean>('has_consent', { paperId, provider }) : Promise.resolve(false),
  grantConsent: (paperId: string, provider: Provider) => invoke<void>('grant_consent', { paperId, provider }),
  setKey: (provider: Provider, key: string, saveKey: boolean) => invoke<void>('set_key', { provider, key, save: saveKey }),
  openRouterUsage: () => inDesktop ? invoke<ProviderUsage>('openrouter_usage') : Promise.reject(new Error('Open the Windows desktop app to check usage.')),
  hasKey: (provider: Provider) => inDesktop ? invoke<boolean>('has_key', { provider }) : Promise.resolve(false),
  removeKey: (provider: Provider) => invoke<void>('remove_key', { provider }),
  request: (source: AiSource, provider: Provider, model: string, prompt: string, endpoint?: string) => invoke<string>('ai_request', { source, provider, model, prompt, endpoint }),
  pickLocalModel: () => inDesktop ? open({ multiple: false, filters: [{ name: 'GGUF model', extensions: ['gguf'] }] }) : Promise.resolve(null),
  importLocalModel: (path: string) => invoke<LocalStatus>('import_local_model', { path }),
  localStatus: () => inDesktop ? invoke<LocalStatus>('local_status') : Promise.resolve({ modelFile: 'Qwen_Qwen3.5-2B-Q4_K_M.gguf', modelId: 'Qwen_Qwen3.5-2B-Q4_K_M.gguf', modelFound: false, runtimeFound: false, available: false, loaded: false, message: 'Open the portable Windows app to test Local AI.' }),
  testLocalModel: () => invoke<void>('test_local_model'),
  paperPath: (id: string) => invoke<string>('paper_path', { id }),
  openPaper: (id: string) => invoke<void>('open_paper', { id }),
  savePath: (name: string) => save({ defaultPath: name, filters: [{ name: 'PDF', extensions: ['pdf'] }] }),
  writeReport: (path: string, bytes: number[]) => invoke<void>('write_report', { path, bytes }),
  recognizeSpeech: () => inDesktop ? invoke<string>('recognize_speech') : Promise.reject(new Error('Open the Windows desktop app to use voice input.')),
};
