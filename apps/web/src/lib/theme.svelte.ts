import { revealTheme } from '@xirpl/shared/theme-transition';
import {
  mode,
  resetMode,
  setMode,
  toggleMode,
  userPrefersMode,
} from 'mode-watcher';
import { flushSync } from 'svelte';

export { mode, resetMode, revealTheme, setMode, toggleMode, userPrefersMode };
export type ThemeMode = 'light' | 'dark' | 'system';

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
