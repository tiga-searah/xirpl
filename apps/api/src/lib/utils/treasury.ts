import {
	DAY_ORDER,
	TREASURY_XP_LATE,
	TREASURY_XP_ON_TIME,
} from '#lib/constants';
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
 * Returns the Monday (`YYYY-MM-DD`) starting the specified ISO-8601 week.
 * @param isoYear ISO-8601 week year.
 * @param isoWeek ISO-8601 week number (`1..53`).
 */
export function getIsoWeekStartDate(isoYear: number, isoWeek: number) {
	const jan4 = new Date(Date.UTC(isoYear, 0, 4));
	const jan4Day = jan4.getUTCDay() || 7;
	const week1Monday = shiftDateString(
		jan4.toISOString().slice(0, 10),
		1 - jan4Day,
	);
	return shiftDateString(week1Monday, (isoWeek - 1) * 7);
}

/**
 * Returns the Sunday (`YYYY-MM-DD`) ending the specified ISO-8601 week.
 * @param isoYear ISO-8601 week year.
 * @param isoWeek ISO-8601 week number (`1..53`).
 * @returns Calendar date string of that ISO week's Sunday.
 */
export function getIsoWeekEndDate(isoYear: number, isoWeek: number) {
	return shiftDateString(getIsoWeekStartDate(isoYear, isoWeek), 6);
}

/**
 * Returns the `YYYY-MM-DD` date for a named weekday inside an ISO-8601 week.
 * @param isoYear ISO-8601 week year.
 * @param isoWeek ISO-8601 week number (`1..53`).
 * @param kasDay Day of week enum string (`monday`..`sunday`).
 */
export function getDateForDayInIsoWeek(
	isoYear: number,
	isoWeek: number,
	kasDay: keyof typeof DAY_ORDER,
) {
	return shiftDateString(
		getIsoWeekStartDate(isoYear, isoWeek),
		DAY_ORDER[kasDay],
	);
}

/**
 * Returns the 5 weekday dates (Monday through Friday) inside an ISO-8601 week.
 * @param isoYear ISO-8601 week year.
 * @param isoWeek ISO-8601 week number (`1..53`).
 */
export function getWeekdaysInIsoWeek(isoYear: number, isoWeek: number) {
	const monday = getIsoWeekStartDate(isoYear, isoWeek);
	return [0, 1, 2, 3, 4].map((offset) => shiftDateString(monday, offset));
}

/**
 * Returns true when every weekday (Monday–Friday) of an ISO week is a holiday.
 * Such weeks are automatically treated as "No Kas Weeks".
 * @param isoYear ISO-8601 week year.
 * @param isoWeek ISO-8601 week number (`1..53`).
 * @param holidayDates Set of `YYYY-MM-DD` holiday dates.
 */
export function isNoKasWeek(
	isoYear: number,
	isoWeek: number,
	holidayDates: ReadonlySet<string>,
) {
	return getWeekdaysInIsoWeek(isoYear, isoWeek).every((date) =>
		holidayDates.has(date),
	);
}

/**
 * Computes the effective due deadline for an ISO week, extending past Sunday
 * when a custom `kasDate` override pushes collection into the next week.
 * @param isoYear ISO-8601 week year.
 * @param isoWeek ISO-8601 week number.
 * @param effectiveKasDate Effective `kasDate` (`YYYY-MM-DD`).
 */
export function getDueDeadlineDate(
	isoYear: number,
	isoWeek: number,
	effectiveKasDate: string,
) {
	const sunday = getIsoWeekEndDate(isoYear, isoWeek);
	return effectiveKasDate > sunday ? effectiveKasDate : sunday;
}

/**
 * Compares two `(periodYear, periodWeek)` pairs chronologically.
 * @param a First ISO week.
 * @param b Second ISO week.
 */
export function compareIsoWeek(
	a: { year: number; week: number },
	b: { year: number; week: number },
) {
	return a.year - b.year || a.week - b.week;
}

/**
 * Lists all distinct ISO-8601 weeks covering `[startDate, endDate]` inclusive.
 * @param startDate Inclusive start date (`YYYY-MM-DD`).
 * @param endDate Inclusive end date (`YYYY-MM-DD`).
 */
export function listIsoWeeksInRange(startDate: string, endDate: string) {
	if (startDate > endDate) {
		return [];
	}

	const weeks: Array<{ year: number; week: number }> = [];
	const seen = new Set<string>();
	let cursor = startDate;
	while (cursor <= endDate) {
		const iso = getIsoWeek(cursor);
		const key = `${iso.year}-W${iso.week}`;
		if (!seen.has(key)) {
			seen.add(key);
			weeks.push(iso);
		}
		cursor = shiftDateString(cursor, 1);
	}
	return weeks;
}

/**
 * Lists all ISO-8601 weeks overlapping a `YYYY-MM` calendar month.
 * @param month Target month string (`YYYY-MM`).
 */
export function listIsoWeeksInMonth(month: string) {
	const year = Number(month.slice(0, 4));
	const monthIndex = Number(month.slice(5, 7)) - 1;
	const startDate = `${month}-01`;
	const nextMonthStart = new Date(Date.UTC(year, monthIndex + 1, 1))
		.toISOString()
		.slice(0, 10);
	const endDate = shiftDateString(nextMonthStart, -1);
	return listIsoWeeksInRange(startDate, endDate);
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
 * Checks whether a payment date string or timestamp is on or before the week's deadline.
 * @param periodYear Due ISO-8601 week year.
 * @param periodWeek Due ISO-8601 week number.
 * @param paidAt Payment timestamp or `YYYY-MM-DD` transaction date.
 * @param overrideKasDate Optional custom `kasDate` override for that week.
 */
export function isDuesPaymentOnTime(
	periodYear: number,
	periodWeek: number,
	paidAt: Date | string,
	overrideKasDate?: string | null,
) {
	const paidDate =
		typeof paidAt === 'string' ? paidAt : toWibDateString(paidAt);
	const deadline = overrideKasDate
		? getDueDeadlineDate(periodYear, periodWeek, overrideKasDate)
		: getIsoWeekEndDate(periodYear, periodWeek);
	return paidDate <= deadline;
}

/**
 * Computes XP awarded for a weekly treasury dues payment (`+15` on time, `+5` overdue).
 * @param periodYear Due ISO-8601 week year.
 * @param periodWeek Due ISO-8601 week number.
 * @param paidAt Payment timestamp or `YYYY-MM-DD` transaction date.
 * @param overrideKasDate Optional custom `kasDate` override for that week.
 */
export function computeDuesXp(
	periodYear: number,
	periodWeek: number,
	paidAt: Date | string,
	overrideKasDate?: string | null,
) {
	return isDuesPaymentOnTime(periodYear, periodWeek, paidAt, overrideKasDate)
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
