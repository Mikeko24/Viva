import type { AppController } from './useApp';
import { highlightSearchTarget } from './highlightSearchTarget';

export type SearchResult = { id: string; title: string; detail: string; category: 'Papers' | 'Settings'; keywords: string; select: () => void };

function wordPrefix(text: string, query: string) {
  return text.toLocaleLowerCase().split(/[^\p{L}\p{N}]+/u).some(word => word.startsWith(query));
}

const settings = [
  ['AI source', 'Choose Local AI or an API provider', 'ai-source', 'local api offline'],
  ['Local model', 'Import and test a local model', 'local-model', 'gguf file'],
  ['AI provider', 'Gemini, OpenRouter, and model selection', 'ai-provider', 'gemini openrouter model connection'],
  ['API key', 'Connect, test, or remove a key', 'api-key', 'credential secret'],
  ['Appearance', 'Choose the visual style', 'appearance', 'theme light dark'],
  ['Color template', 'Choose accent colors', 'color-template', 'palette color'],
  ['Text size', 'Adjust reading size', 'text-size', 'font accessibility'],
  ['Reduce motion', 'Turn interface animations off', 'reduce-motion', 'animation accessibility'],
  ['Stored on this device', 'Paper and history data controls', 'stored-data', 'delete privacy storage'],
] as const;

export function searchResults(app: AppController, query: string): SearchResult[] {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return [];
  const matches = (title: string, keywords: string, detail = '') => wordPrefix(title, needle) || (needle.length >= 2 && wordPrefix(keywords, needle)) || (needle.length >= 3 && wordPrefix(detail, needle));
  const papers: SearchResult[] = app.papers.filter(p => matches(p.title, p.version)).map(p => ({
    id: `paper-${p.id}`, title: p.title, detail: `${p.version} · ${p.pageCount} pages`, category: 'Papers', keywords: p.version,
    select: () => { app.setSelectedPaper(p.id); app.setSearch(''); app.setPage('papers'); highlightSearchTarget(`paper-${p.id}`, app.reducedMotion); },
  }));
  const preferences: SearchResult[] = settings.filter(([title, detail, , keywords]) => matches(title, keywords, detail)).map(([title, detail, anchor, keywords]) => ({
    id: `settings-${anchor}`, title, detail, category: 'Settings', keywords,
    select: () => { if (anchor === 'local-model') app.setSource('local'); if (anchor === 'ai-provider' || anchor === 'api-key') app.setSource('api'); app.setSearch(''); app.setPage('settings'); highlightSearchTarget(anchor, app.reducedMotion); },
  }));
  return [...papers, ...preferences];
}
