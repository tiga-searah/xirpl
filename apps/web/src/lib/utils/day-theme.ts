export const DAY_THEME_STORAGE_KEY = 'day-theme-mode';

/**
 * Reads the persisted day-theme mode from `localStorage` (SSR-safe).
 * Any value other than `'normal'` defaults to `'dynamic'`.
 */
export function getDayThemeMode(): DayThemeMode {
	if (typeof localStorage === 'undefined') {
		return 'dynamic';
	}
	try {
		return localStorage.getItem(DAY_THEME_STORAGE_KEY) === 'normal'
			? 'normal'
			: 'dynamic';
	} catch {
		return 'dynamic';
	}
}

/**
 * Persists the day-theme mode, applies the resolved theme immediately,
 * and broadcasts a `day-theme-change` event for listeners in the same tab.
 */
export function setDayThemeMode(mode: DayThemeMode): void {
	if (typeof localStorage !== 'undefined') {
		try {
			localStorage.setItem(DAY_THEME_STORAGE_KEY, mode);
		} catch {}
	}
	applyDayTheme(resolveDayTheme(new Date(), mode));
	if (typeof window !== 'undefined') {
		window.dispatchEvent(new CustomEvent('day-theme-change'));
	}
}

/**
 * Resolves the XI RPL uniform day theme using local browser date rules.
 * Priority: normal mode -> Nov 25 (yellow) -> Tue (green) -> Fri (yellow) -> blue.
 * @param now Instant to evaluate in local time.
 * @param mode Theme mode override (`'dynamic'` or `'normal'`).
 * @returns Theme identifier matching `html[data-day-theme]`.
 */
export function resolveDayTheme(
	now = new Date(),
	mode: DayThemeMode = getDayThemeMode(),
): DayTheme {
	if (mode === 'normal') {
		return 'blue';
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

/**
 * Applies a day theme attribute directly on `document.documentElement`.
 * @param theme Theme identifier to activate.
 */
export function applyDayTheme(theme: DayTheme): void {
	if (typeof document !== 'undefined') {
		document.documentElement.dataset.dayTheme = theme;
	}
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
	if (mode === 'normal') {
		return 'Normal';
	}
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
export type DayThemeMode = 'dynamic' | 'normal';
