import { WIB_OFFSET_MINUTES } from '../constants';

const DAY_MS = 86_400_000;

/**
 * Formats a timestamp as a WIB (`UTC+7`) calendar date string (`YYYY-MM-DD`).
 * @param date Timestamp to format.
 * @returns Date string in `YYYY-MM-DD` format.
 */
export function toWibDateString(date = new Date()) {
	return new Date(date.getTime() + WIB_OFFSET_MINUTES * 60_000)
		.toISOString()
		.slice(0, 10);
}

/**
 * Returns elapsed minutes since midnight in WIB (`0..1439`).
 * @param date Timestamp to evaluate.
 * @returns Minutes since WIB midnight.
 */
export function getWibMinutes(date = new Date()) {
	const shifted = new Date(date.getTime() + WIB_OFFSET_MINUTES * 60_000);
	return shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
}

/**
 * Returns the day of week (`0` = Sunday .. `6` = Saturday) for a `YYYY-MM-DD` date string.
 * @param dateStr Calendar date string in `YYYY-MM-DD` format.
 * @returns Numeric day of week.
 */
export function getWibDayOfWeek(dateStr: string) {
	return new Date(`${dateStr}T00:00:00Z`).getUTCDay();
}

/**
 * Checks whether a `YYYY-MM-DD` calendar date falls on Saturday or Sunday.
 * @param dateStr Calendar date string in `YYYY-MM-DD` format.
 * @returns True on weekend dates.
 */
export function isWeekendDate(dateStr: string) {
	const day = getWibDayOfWeek(dateStr);
	return day === 0 || day === 6;
}

/**
 * Computes the signed integer day difference (`toDateStr - fromDateStr`).
 * @param fromDateStr Earlier calendar date (`YYYY-MM-DD`).
 * @param toDateStr Later calendar date (`YYYY-MM-DD`).
 * @returns Difference in whole calendar days.
 */
export function diffDays(fromDateStr: string, toDateStr: string) {
	return Math.round(
		(Date.parse(`${toDateStr}T00:00:00Z`) -
			Date.parse(`${fromDateStr}T00:00:00Z`)) /
			DAY_MS,
	);
}

/**
 * Formats minutes since midnight (`0..1439`) as `HH:MM`.
 * @param minute Minute offset from midnight.
 * @returns Zero-padded `HH:MM` clock string.
 */
export function formatWibMinute(minute: number) {
	const hours = Math.floor(minute / 60);
	const mins = minute % 60;
	return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}
