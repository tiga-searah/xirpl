import { API_BASE_URL } from '#lib/api/client.js';

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const INDONESIAN_MONTHS = [
	'Januari',
	'Februari',
	'Maret',
	'April',
	'Mei',
	'Juni',
	'Juli',
	'Agustus',
	'September',
	'Oktober',
	'November',
	'Desember',
] as const;

export const WEEKDAY_INITIALS = ['S', 'S', 'R', 'K', 'J', 'S', 'M'] as const;

export const WEEKDAY_NAMES = [
	'Senin',
	'Selasa',
	'Rabu',
	'Kamis',
	'Jumat',
	'Sabtu',
	'Minggu',
] as const;

export const CORE_WORSHIP_FIELDS = [
	{ key: 'tahajud', label: 'Salat Tahajud', hint: 'Salat malam' },
	{ key: 'dhuha', label: 'Salat Dhuha', hint: 'Pagi hari' },
	{
		key: 'qobliyahSubuh',
		label: 'Qobliyah Subuh',
		hint: '2 rakaat sebelum subuh',
	},
	{ key: 'badiyahIsya', label: "Ba'diyah Isya", hint: '2 rakaat setelah isya' },
] as const;

export const SPORT_SUGGESTIONS = [
	'Lari / Jogging',
	'Push-up / Bodyweight',
	'Bersepeda',
	'Futsal',
	'Bulutangkis',
	'Jalan santai',
	'Stretching / Yoga',
] as const;

/**
 * Formats a timestamp as a WIB `YYYY-MM-DD` calendar date string.
 * @param now Reference timestamp.
 */
export function toWibDateString(now = new Date()) {
	const wib = new Date(now.getTime() + WIB_OFFSET_MS);
	return `${wib.getUTCFullYear()}-${String(wib.getUTCMonth() + 1).padStart(2, '0')}-${String(wib.getUTCDate()).padStart(2, '0')}`;
}

/**
 * Validates a `YYYY-MM-DD` calendar date string.
 * @param value Candidate date string.
 */
export function isValidDateString(
	value: string | null | undefined,
): value is string {
	return Boolean(value && DATE_PATTERN.test(value));
}

/**
 * Shifts a `YYYY-MM-DD` date string by the given number of calendar days.
 * @param dateStr Base `YYYY-MM-DD` date.
 * @param delta Number of days to add or subtract.
 */
export function shiftDateString(dateStr: string, delta: number) {
	const [year, month, day] = dateStr.split('-').map(Number);
	const utc = new Date(Date.UTC(year, month - 1, day + delta));
	return `${utc.getUTCFullYear()}-${String(utc.getUTCMonth() + 1).padStart(2, '0')}-${String(utc.getUTCDate()).padStart(2, '0')}`;
}

/**
 * Parses a `YYYY-MM-DD` date string into `{ year, month }` (1-indexed month).
 * @param dateStr `YYYY-MM-DD` date string.
 */
export function parseYearMonth(dateStr: string) {
	const [year, month] = dateStr.split('-').map(Number);
	return { year, month };
}

/**
 * Computes `{ from, to }` `YYYY-MM-DD` boundaries for a 1-indexed calendar month.
 * @param year Four-digit year.
 * @param month 1-indexed month (1..12).
 */
export function getMonthRange(year: number, month: number) {
	const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
	const prefix = `${year}-${String(month).padStart(2, '0')}`;
	return {
		from: `${prefix}-01`,
		to: `${prefix}-${String(lastDay).padStart(2, '0')}`,
	};
}

/**
 * Moves a `{ year, month }` pair by `delta` months.
 * @param year Four-digit year.
 * @param month 1-indexed month (1..12).
 * @param delta Month offset.
 */
export function shiftMonth(year: number, month: number, delta: number) {
	const shifted = new Date(Date.UTC(year, month - 1 + delta, 1));
	return {
		year: shifted.getUTCFullYear(),
		month: shifted.getUTCMonth() + 1,
	};
}

/**
 * Builds calendar grid cells (Monday-first leading blanks + day numbers).
 * @param year Four-digit year.
 * @param month 1-indexed month (1..12).
 */
export function getMonthCalendarCells(year: number, month: number) {
	const totalDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
	const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
	const leadingBlanks = (firstWeekday + 6) % 7;
	const prefix = `${year}-${String(month).padStart(2, '0')}`;
	const days = Array.from({ length: totalDays }, (_, index) => {
		const day = index + 1;
		return {
			day,
			date: `${prefix}-${String(day).padStart(2, '0')}`,
		};
	});
	return { leadingBlanks, days };
}

/**
 * Formats a readable Indonesian month heading such as `Desember 2026`.
 * @param year Four-digit year.
 * @param month 1-indexed month (1..12).
 */
export function formatIndonesianMonth(year: number, month: number) {
	return `${INDONESIAN_MONTHS[month - 1]} ${year}`;
}

/**
 * Maps a journal score (`0..100`) to a discrete heatmap intensity bucket (`0..4`).
 * Purely visual; never recalculates domain totals.
 * @param score Daily journal score.
 */
export function getHeatmapLevel(score: number) {
	if (score <= 0) return 0 as const;
	if (score <= 25) return 1 as const;
	if (score <= 55) return 2 as const;
	if (score <= 84) return 3 as const;
	return 4 as const;
}

/**
 * Builds the backend proxy URL for reading a private journal proof image.
 * @param objectKey Stored private storage object key.
 */
export function getPrivateProofSrc(objectKey: string) {
	return `${API_BASE_URL}/api/storage/private/${objectKey}`;
}

/**
 * Builds a direct download URL for the class XLSX journal export.
 * @param from Range start date (`YYYY-MM-DD`).
 * @param to Range end date (`YYYY-MM-DD`).
 */
export function getSummaryExportUrl(from: string, to: string) {
	return `${API_BASE_URL}/api/journals/summary/export?${new URLSearchParams({ from, to, format: 'xlsx' }).toString()}`;
}

/**
 * Formats a `YYYY-MM-DD` date string into Indonesian display copy, e.g. `Selasa, 22 Des 2026`.
 * @param dateStr Target `YYYY-MM-DD` date string.
 */
export function formatJournalDateHeading(dateStr: string) {
	const [year, month, day] = dateStr.split('-').map(Number);
	const utc = new Date(Date.UTC(year, month - 1, day));
	const weekday = WEEKDAY_NAMES[(utc.getUTCDay() + 6) % 7];
	return `${weekday}, ${day} ${INDONESIAN_MONTHS[month - 1].slice(0, 3)} ${year}`;
}
