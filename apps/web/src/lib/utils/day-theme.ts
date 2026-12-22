export type DayTheme = 'blue' | 'green' | 'yellow';

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

/**
 * Resolves the XI RPL uniform day theme for a given instant in WIB (UTC+7).
 * Tuesday -> emerald green; Friday or Nov 25 -> sun yellow; all other days -> blue.
 * @param date Instant to evaluate (defaults to current time).
 * @returns Theme identifier matching `html[data-day-theme]`.
 */
export function resolveDayTheme(date: Date = new Date()): DayTheme {
	const wib = new Date(date.getTime() + WIB_OFFSET_MS);
	const day = wib.getUTCDay();
	const month = wib.getUTCMonth() + 1;
	const dayOfMonth = wib.getUTCDate();

	if (day === 5 || (month === 11 && dayOfMonth === 25)) {
		return 'yellow';
	}
	if (day === 2) {
		return 'green';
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
