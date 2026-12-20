import { TREASURY_XP_LATE, TREASURY_XP_ON_TIME } from '../constants';
import { shiftDateString, toWibDateString } from './time';

/**
 * Computes the ISO-8601 week year and week number for a `YYYY-MM-DD` date string.
 * @param wibDateStr Calendar date string in `YYYY-MM-DD` format.
 * @returns ISO week year and 1-based week number (`1..53`).
 */
export function getIsoWeek(wibDateStr: string) {
	const target = new Date(`${wibDateStr}T00:00:00Z`);
	const dayNum = target.getUTCDay() || 7;
	target.setUTCDate(target.getUTCDate() + 4 - dayNum);
	const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
	const week = Math.ceil(
		((target.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7,
	);
	return { year: target.getUTCFullYear(), week };
}

/**
 * Returns the Sunday (`YYYY-MM-DD`) ending the specified ISO-8601 week.
 * @param isoYear ISO-8601 week year.
 * @param isoWeek ISO-8601 week number (`1..53`).
 * @returns Calendar date string of that ISO week's Sunday.
 */
export function getIsoWeekEndDate(isoYear: number, isoWeek: number) {
	const jan4 = new Date(Date.UTC(isoYear, 0, 4));
	const jan4Day = jan4.getUTCDay() || 7;
	const week1Monday = shiftDateString(
		jan4.toISOString().slice(0, 10),
		1 - jan4Day,
	);
	return shiftDateString(week1Monday, (isoWeek - 1) * 7 + 6);
}

/**
 * Validates that `(isoYear, isoWeek)` represents a real ISO-8601 week.
 * @param isoYear ISO-8601 week year (`2000..2100`).
 * @param isoWeek ISO-8601 week number (`1..53`).
 * @returns True when the year/week pair round-trips cleanly.
 */
export function isValidIsoWeek(isoYear: number, isoWeek: number) {
	if (
		!Number.isInteger(isoYear) ||
		!Number.isInteger(isoWeek) ||
		isoYear < 2000 ||
		isoYear > 2100 ||
		isoWeek < 1 ||
		isoWeek > 53
	) {
		return false;
	}
	const resolved = getIsoWeek(getIsoWeekEndDate(isoYear, isoWeek));
	return resolved.year === isoYear && resolved.week === isoWeek;
}

/**
 * Checks whether a payment timestamp is on or before the ISO week's Sunday in WIB.
 * @param periodYear Due ISO-8601 week year.
 * @param periodWeek Due ISO-8601 week number.
 * @param paidAt Payment timestamp.
 * @returns True when paid on time (on or before Sunday `23:59 WIB`).
 */
export function isDuesPaymentOnTime(
	periodYear: number,
	periodWeek: number,
	paidAt: Date,
) {
	return toWibDateString(paidAt) <= getIsoWeekEndDate(periodYear, periodWeek);
}

/**
 * Computes XP awarded for a weekly treasury dues payment (`+15` on time, `+5` overdue).
 * @param periodYear Due ISO-8601 week year.
 * @param periodWeek Due ISO-8601 week number.
 * @param paidAt Payment timestamp.
 * @returns XP amount to award.
 */
export function computeDuesXp(
	periodYear: number,
	periodWeek: number,
	paidAt: Date,
) {
	return isDuesPaymentOnTime(periodYear, periodWeek, paidAt)
		? TREASURY_XP_ON_TIME
		: TREASURY_XP_LATE;
}

/**
 * Escapes XML special characters for safe embedding in OOXML worksheet cells.
 * @param value Raw cell text.
 * @returns XML-escaped string.
 */
export function escapeXml(value: string) {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}
