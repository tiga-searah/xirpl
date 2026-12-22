import type { DayOfWeek } from './types';

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_KEYS = [
	'sunday',
	'monday',
	'tuesday',
	'wednesday',
	'thursday',
	'friday',
	'saturday',
] as const;
const DAY_LABELS = {
	monday: 'Senin',
	tuesday: 'Selasa',
	wednesday: 'Rabu',
	thursday: 'Kamis',
	friday: 'Jumat',
	saturday: 'Sabtu',
	sunday: 'Minggu',
} as const;

/**
 * Returns the lowercase English day-of-week key matching the schedules API in WIB.
 * @param date Instant to evaluate (defaults to now).
 */
export function getWibDayKey(date = new Date()): DayOfWeek {
	return DAY_KEYS[new Date(date.getTime() + WIB_OFFSET_MS).getUTCDay()];
}

/**
 * Returns the localized Indonesian label for a day-of-week key.
 * @param day API day-of-week enum value.
 */
export function getIndonesianDayLabel(day: DayOfWeek) {
	return DAY_LABELS[day];
}

/**
 * Returns minutes elapsed since 00:00 WIB for the given instant.
 * @param date Instant to evaluate (defaults to now).
 */
export function getWibClockMinutes(date = new Date()) {
	const wib = new Date(date.getTime() + WIB_OFFSET_MS);
	return wib.getUTCHours() * 60 + wib.getUTCMinutes();
}

/**
 * Parses an `HH:MM` or `HH:MM:SS` time string into minutes since midnight.
 * @param value Time string from API (`"07:15"` or `"07:15:00"`).
 * @returns Minutes since 00:00, or `null` if malformed.
 */
export function parseTimeMinutes(value: string | null | undefined) {
	if (!value) return null;
	const parts = value.split(':');
	if (parts.length < 2) return null;
	const hours = Number(parts[0]);
	const minutes = Number(parts[1]);
	if (
		!Number.isFinite(hours) ||
		!Number.isFinite(minutes) ||
		hours < 0 ||
		hours > 23 ||
		minutes < 0 ||
		minutes > 59
	) {
		return null;
	}
	return hours * 60 + minutes;
}

/**
 * Trims an `HH:MM:SS` string to `HH:MM` for compact display.
 * @param value Time string from API.
 */
export function formatShortClock(value: string | null | undefined) {
	return value ? value.slice(0, 5) : '--:--';
}

/**
 * Computes clamped completion percentage (`0..100`) for an active lesson slot.
 * @param startTime Lesson start `HH:MM` or `HH:MM:SS`.
 * @param endTime Lesson end `HH:MM` or `HH:MM:SS`.
 * @param nowMinutes Current WIB clock in minutes since midnight.
 */
export function getLessonProgress(
	startTime: string | null | undefined,
	endTime: string | null | undefined,
	nowMinutes: number,
) {
	const start = parseTimeMinutes(startTime);
	const end = parseTimeMinutes(endTime);
	if (start === null || end === null || end <= start) return 0;
	return Math.max(
		0,
		Math.min(100, Math.round(((nowMinutes - start) / (end - start)) * 100)),
	);
}

/**
 * Formats a compact Indonesian countdown string until a target WIB `HH:MM` cutoff.
 * @param targetTime Target clock time (`HH:MM` or `HH:MM:SS`).
 * @param nowMinutes Current WIB clock in minutes since midnight.
 * @returns Label like `"1 jam 15 mnt lagi"`, or `null` once passed/invalid.
 */
export function getCountdownLabel(
	targetTime: string | null | undefined,
	nowMinutes: number,
) {
	const target = parseTimeMinutes(targetTime);
	if (target === null) return null;
	const diff = target - nowMinutes;
	if (diff <= 0) return null;
	const hours = Math.floor(diff / 60);
	const minutes = diff % 60;
	if (hours > 0 && minutes > 0) return `${hours} jam ${minutes} mnt lagi`;
	if (hours > 0) return `${hours} jam lagi`;
	return `${minutes} mnt lagi`;
}
