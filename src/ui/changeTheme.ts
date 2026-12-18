import { flushSync } from 'react-dom';

export function changeTheme(update: () => void, reducedMotion: boolean) {
  const root = document.documentElement;
  const doc = document as Document & {
    startViewTransition?: (callback: () => void) => { finished: Promise<void> };
  };
  if (reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !doc.startViewTransition) {
    update();
    return;
  }
  root.dataset.themeTransition = 'circle-blur';
  const transition = doc.startViewTransition(() => flushSync(update));
  void transition.finished.catch(() => {}).finally(() => { delete root.dataset.themeTransition; });
}
