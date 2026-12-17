import {
  mode,
  resetMode,
  setMode,
  toggleMode,
  userPrefersMode,
} from 'mode-watcher';
import { flushSync } from 'svelte';

export { mode, resetMode, setMode, toggleMode, userPrefersMode };
export type ThemeMode = 'light' | 'dark' | 'system';

/**
 * Theme switch with a circular reveal growing from the click point
 * (View Transitions API). Falls back to a plain apply when unsupported.
 */
export function revealTheme(
  origin: { clientX: number; clientY: number },
  apply: () => void,
) {
  if (!document.startViewTransition) return apply();

  const { clientX: x, clientY: y } = origin;
  const r = Math.hypot(
    Math.max(x, innerWidth - x),
    Math.max(y, innerHeight - y),
  );
  // body has transition-colors; freeze it so the new snapshot is painted
  // with final colors immediately, else the reveal crossfades wrongly.
  document.documentElement.classList.add('vt-active');
  const t = document.startViewTransition(apply);
  t.finished.finally(() =>
    document.documentElement.classList.remove('vt-active'),
  );
  t.ready.then(() => {
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${r}px at ${x}px ${y}px)`,
        ],
      },
      {
        duration: 450,
        easing: 'ease-in-out',
        pseudoElement: '::view-transition-new(root)',
      },
    );
  });
}

export function isDarkTheme(): boolean {
  return mode.current === 'dark';
}

/**
 * Toggle between light and dark mode using the circular View Transition reveal
 * from the trigger's pointer coordinates when supported.
 */
export function toggleThemeWithReveal(origin?: {
  clientX: number;
  clientY: number;
}) {
  const next: ThemeMode = mode.current === 'dark' ? 'light' : 'dark';
  const apply = () => {
    flushSync(() => {
      setMode(next);
    });
  };
  if (origin) {
    revealTheme(origin, apply);
  } else {
    apply();
  }
}
