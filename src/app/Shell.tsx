import { useEffect, useRef, useState } from 'react';
import { BookOpenText, ChartLineUp, GearSix, House, Notepad, MagnifyingGlass } from '@phosphor-icons/react';
import type { AppController } from './useApp';
import type { Page } from '../domain/types';
import { Toast } from '../ui/Toast';
import { ActionIcon } from '../ui/ActionIcon';
import { searchResults } from './searchIndex';

const items: { page: Page; label: string; icon: typeof House }[] = [
  { page: 'overview', label: 'Overview', icon: House },
  { page: 'papers', label: 'My Papers', icon: BookOpenText },
  { page: 'practice', label: 'Practice', icon: Notepad },
  { page: 'history', label: 'History', icon: ChartLineUp },
  { page: 'settings', label: 'Settings', icon: GearSix },
];

export function Shell({ app, children }: { app: AppController; children: React.ReactNode }) {
  const searchRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCursor, setSearchCursor] = useState(0);
  const results = searchResults(app, searchQuery);
  const activeIndex = items.findIndex(item => item.page === app.page);
  const previousNavIndex = useRef(activeIndex);
  const navRef = useRef<HTMLElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const dot = dotRef.current;
    const from = previousNavIndex.current;
    const to = activeIndex;
    if (!dot) return;
    const buttons = navRef.current?.querySelectorAll<HTMLButtonElement>('button');
    if (!buttons?.length || to < 0) return;
    const center = (index: number) => buttons[index].offsetTop + buttons[index].offsetHeight / 2 - dot.offsetHeight / 2;
    const fromY = center(from);
    const toY = center(to);
    if (from === to) { dot.style.transform = `translate3d(0, ${toY}px, 0)`; return; }
    const midY = (fromY + toY) / 2;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    dot.style.transform = `translate3d(0, ${fromY}px, 0)`;
    const animation = dot.animate([
      { transform: `translate3d(0, ${fromY}px, 0)` },
      { transform: `translate3d(-9px, ${fromY + (midY - fromY) * .3}px, 0)`, offset: .2 },
      { transform: `translate3d(-18px, ${midY}px, 0)`, offset: .45 },
      { transform: `translate3d(-8px, ${toY - (toY - midY) * .25}px, 0)`, offset: .7 },
      { transform: `translate3d(2px, ${toY}px, 0)`, offset: .88 },
      { transform: `translate3d(0, ${toY}px, 0)` },
    ], { duration: reduced ? 0 : 560, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'forwards' });
    animation.onfinish = () => { dot.style.transform = `translate3d(0, ${toY}px, 0)`; animation.cancel(); };
    previousNavIndex.current = to;
    const observer = new ResizeObserver(() => {
      const current = buttons[to];
      dot.style.transform = `translate3d(0, ${current.offsetTop + current.offsetHeight / 2 - dot.offsetHeight / 2}px, 0)`;
    });
    buttons.forEach(button => observer.observe(button));
    return () => { animation.cancel(); observer.disconnect(); };
  }, [activeIndex]);

  function openSearch() {
    setSearchOpen(true);
    window.setTimeout(() => searchRef.current?.focus(), 0);
  }

  function closeSearch() {
    setSearchOpen(false);
    setSearchQuery('');
    setSearchCursor(0);
  }
  function chooseResult(index: number) {
    const result = results[index];
    if (!result) return;
    result.select();
    closeSearch();
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing) return;
      const target = event.target as HTMLElement | null;
      const isTyping = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;
      if (event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && /^[1-5]$/.test(event.key)) {
        event.preventDefault();
        app.setPage(items[Number(event.key) - 1].page);
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openSearch();
        return;
      }
      if (!isTyping && event.key === '/' && !event.altKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        openSearch();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [app]);
  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (searchOpen && !searchContainerRef.current?.contains(event.target as Node)) closeSearch();
    }
    function onKeyDown(event: KeyboardEvent) {
      if (searchOpen && event.key === 'Escape') closeSearch();
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('pointerdown', onPointerDown); document.removeEventListener('keydown', onKeyDown); };
  }, [searchOpen]);
  const nav = (mobile = false) => items.map(({ page, label, icon: Icon }) =>
    <button key={page} type="button" title={`${label} · Alt+${items.findIndex(item => item.page === page) + 1}`} aria-label={`${label}, Alt+${items.findIndex(item => item.page === page) + 1}`} aria-current={app.page === page ? 'page' : undefined} className={app.page === page ? 'active' : ''} onClick={() => app.setPage(page)}>
      <Icon size={18} weight="regular" aria-hidden="true" />{mobile ? label : <span>{label}</span>}
    </button>);

  return <div className="shell">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <aside className="sidebar">
      <div className="brand"><img className="brand-mark" src="/favicon.svg" alt="Viva" /><span className="brand-name" aria-hidden="true">Viva</span></div>
      <nav ref={navRef} className="nav bounce-nav" aria-label="Primary">{nav()}<span ref={dotRef} className="bounce-dot" aria-hidden="true" /></nav>
    </aside>
    <div className="main">
      <div className="mobile-nav" role="navigation" aria-label="Primary">{nav(true)}</div>
      <header className="topbar">
        <div className="top-actions">
          <div ref={searchContainerRef} className={`search global-search ${searchOpen ? 'open' : ''}`}>
            {searchOpen ? <>
              <label className="search-field"><span className="sr-only">Search papers and settings</span><MagnifyingGlass size={17} weight="regular" aria-hidden="true" /><input ref={searchRef} className="input" placeholder="Search papers and settings" value={searchQuery} role="combobox" aria-expanded={!!searchQuery} aria-controls="global-search-results" aria-activedescendant={results[searchCursor] ? `search-result-${results[searchCursor].id}` : undefined} onChange={e => { setSearchQuery(e.target.value); setSearchCursor(0); }} onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setSearchCursor(i => Math.min(i + 1, results.length - 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setSearchCursor(i => Math.max(0, i - 1)); } else if (e.key === 'Enter') { e.preventDefault(); chooseResult(searchCursor); } }} /></label>
              {searchQuery.trim() && <div id="global-search-results" className="search-results" role="listbox" aria-label="Search results">{results.length ? (['Papers', 'Settings'] as const).map(category => { const group = results.filter(result => result.category === category); return group.length ? <div key={category} className="search-group"><div className="search-group-label">{category}</div>{group.map(result => { const index = results.indexOf(result); return <button type="button" role="option" aria-selected={index === searchCursor} id={`search-result-${result.id}`} className={`search-result ${index === searchCursor ? 'active' : ''}`} key={result.id} onMouseEnter={() => setSearchCursor(index)} onClick={() => chooseResult(index)}><span className="search-result-title">{result.title}</span><small>{result.detail}</small></button>; })}</div> : null; }) : <p className="search-empty">No matching papers or settings.</p>}</div>}
            </> : <button type="button" className="search-trigger" onClick={openSearch} aria-label="Open search, shortcut slash"><MagnifyingGlass size={18} weight="regular" aria-hidden="true" /><span>Search</span><kbd aria-hidden="true">/</kbd></button>}
          </div>
          <button className="btn provider-button" onClick={() => app.setPage('settings')}><ActionIcon kind={app.source === 'local' ? 'local' : 'cloud'} />{app.source === 'local' ? (app.localStatus?.available ? 'Local AI selected' : 'Local model missing') : (app.connected ? 'Provider connected' : 'Connect provider')}</button>
        </div>
      </header>
      <main className="content" id="main-content">
        {children}
      </main>
    </div>
    <Toast app={app} />
  </div>;
}
