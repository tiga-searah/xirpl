export const DAY_THEME_STORAGE_KEY = 'day-theme-mode';

/**
 * Reads the persisted day-theme mode from `localStorage` (SSR-safe).
 * Legacy `'normal'` maps to `'blue'`; unknown values default to `'dynamic'`.
 */
export function getDayThemeMode(): DayThemeMode {
	if (typeof window === 'undefined') {
		return 'dynamic';
	}
	try {
		const raw = window.localStorage.getItem(DAY_THEME_STORAGE_KEY);
		if (raw === 'normal' || raw === 'blue') return 'blue';
		if (raw === 'green') return 'green';
		if (raw === 'yellow') return 'yellow';
		return 'dynamic';
	} catch {
		return 'dynamic';
	}
}

/**
 * Persists the day-theme mode, applies the resolved theme immediately,
 * and broadcasts a `day-theme-change` event for listeners in the same tab.
 */
export function setDayThemeMode(mode: DayThemeMode): void {
	if (typeof window !== 'undefined') {
		try {
			window.localStorage.setItem(DAY_THEME_STORAGE_KEY, mode);
		} catch {}
	}
	applyDayTheme(resolveDayTheme(new Date(), mode));
	if (typeof window !== 'undefined') {
		window.dispatchEvent(new CustomEvent('day-theme-change'));
	}
}

/**
 * Resolves the XI RPL uniform day theme using mode override or local browser date rules.
 * Priority: explicit color -> Nov 25 (yellow) -> Tue (green) -> Fri (yellow) -> blue.
 * @param now Instant to evaluate in local time.
 * @param mode Theme mode override (`'dynamic'`, `'blue'`, `'green'`, or `'yellow'`).
 * @returns Theme identifier matching `html[data-day-theme]`.
 */
export function resolveDayTheme(
	now = new Date(),
	mode: DayThemeMode = getDayThemeMode(),
): DayTheme {
	if (mode === 'blue' || mode === 'green' || mode === 'yellow') {
		return mode;
	}
	const month = now.getMonth();
	const date = now.getDate();
	if (month === 10 && date === 25) {
		return 'yellow';
	}
	const day = now.getDay();
	if (day === 2) {
		return 'green';
	}
	if (day === 5) {
		return 'yellow';
	}
	return 'blue';
}

let themeTransitionTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Applies a day theme attribute directly on `document.documentElement`.
 * Briefly enables smooth color transitions when switching themes.
 * @param theme Theme identifier to activate.
 */
export function applyDayTheme(theme: DayTheme): void {
	if (typeof document === 'undefined') return;
	const root = document.documentElement;
	const prev = root.dataset.dayTheme;
	if (prev && prev !== theme) {
		root.classList.add('day-theme-transitioning');
		if (themeTransitionTimer) clearTimeout(themeTransitionTimer);
		themeTransitionTimer = setTimeout(() => {
			root.classList.remove('day-theme-transitioning');
			themeTransitionTimer = null;
		}, 650);
	}
	root.dataset.dayTheme = theme;
}

/**
 * Returns a localized Indonesian label describing the active day theme.
 * @param now Instant to evaluate in local time.
 * @param mode Theme mode override (`'dynamic'` or `'normal'`).
 */
export function getDayThemeLabel(
	now = new Date(),
	mode: DayThemeMode = getDayThemeMode(),
): string {
	if (mode === 'blue') return 'Biru';
	if (mode === 'green') return 'Hijau';
	if (mode === 'yellow') return 'Kuning';
	if (now.getMonth() === 10 && now.getDate() === 25) {
		return 'Kuning (25 Nov)';
	}
	const day = now.getDay();
	if (day === 2) {
		return 'Hijau (Selasa)';
	}
	if (day === 5) {
		return 'Kuning (Jumat)';
	}
	return 'Biru (Default)';
}

export type DayTheme = 'blue' | 'green' | 'yellow';
export type DayThemeMode = 'dynamic' | 'blue' | 'green' | 'yellow';
