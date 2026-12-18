export function highlightSearchTarget(id: string, reducedMotion: boolean) {
  window.setTimeout(() => {
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'center' });
    target.classList.remove('search-target-highlight');
    void target.offsetWidth;
    target.classList.add('search-target-highlight');
    window.setTimeout(() => target.classList.remove('search-target-highlight'), 1600);
  }, 80);
}
