import { describe, expect, test } from 'bun:test';
import {
	computeDuesXp,
	escapeXml,
	getDateForDayInIsoWeek,
	getDueDeadlineDate,
	getIsoWeek,
	getIsoWeekEndDate,
	getIsoWeekStartDate,
	getWeekdaysInIsoWeek,
	isDuesPaymentOnTime,
	isNoKasWeek,
	isValidIsoWeek,
	listIsoWeeksInMonth,
} from '#lib/utils/treasury';

describe('treasury helpers', () => {
	test('getIsoWeek handles year boundaries accurately', () => {
		expect(getIsoWeek('2024-12-30')).toEqual({ year: 2025, week: 1 });
		expect(getIsoWeek('2026-01-01')).toEqual({ year: 2026, week: 1 });
		expect(getIsoWeek('2026-12-31')).toEqual({ year: 2026, week: 53 });
	});

	test('getIsoWeekEndDate returns the ISO week Sunday', () => {
		expect(getIsoWeekEndDate(2025, 1)).toBe('2025-01-05');
		expect(getIsoWeekEndDate(2026, 53)).toBe('2027-01-03');
	});

	test('isValidIsoWeek accepts 53-week years and rejects invalid week 53', () => {
		expect(isValidIsoWeek(2026, 53)).toBe(true);
		expect(isValidIsoWeek(2025, 53)).toBe(false);
		expect(isValidIsoWeek(2026, 0)).toBe(false);
		expect(isValidIsoWeek(2026, 54)).toBe(false);
	});

	test('isDuesPaymentOnTime and computeDuesXp enforce Sunday 23:59 WIB cutoff', () => {
		const onTime = new Date('2025-01-05T23:59:59+07:00');
		const overdue = new Date('2025-01-06T00:00:00+07:00');
		expect(isDuesPaymentOnTime(2025, 1, onTime)).toBe(true);
		expect(computeDuesXp(2025, 1, onTime)).toBe(15);
		expect(isDuesPaymentOnTime(2025, 1, overdue)).toBe(false);
		expect(computeDuesXp(2025, 1, overdue)).toBe(5);
	});

	test('kasDay helpers and override deadlines extending past Sunday', () => {
		expect(getIsoWeekStartDate(2025, 1)).toBe('2024-12-30');
		expect(getDateForDayInIsoWeek(2025, 1, 'friday')).toBe('2025-01-03');
		expect(getDueDeadlineDate(2025, 1, '2025-01-04')).toBe('2025-01-05');
		expect(getDueDeadlineDate(2025, 1, '2025-01-07')).toBe('2025-01-07');
		expect(isDuesPaymentOnTime(2025, 1, '2025-01-07', '2025-01-07')).toBe(true);
		expect(isDuesPaymentOnTime(2025, 1, '2025-01-08', '2025-01-07')).toBe(
			false,
		);
		expect(computeDuesXp(2025, 1, '2025-01-07', '2025-01-07')).toBe(15);
		expect(listIsoWeeksInMonth('2025-01').length).toBeGreaterThanOrEqual(4);
	});

	test('getWeekdaysInIsoWeek and isNoKasWeek detect full-week holidays', () => {
		const weekdays = getWeekdaysInIsoWeek(2026, 52);
		expect(weekdays).toEqual([
			'2026-12-21',
			'2026-12-22',
			'2026-12-23',
			'2026-12-24',
			'2026-12-25',
		]);
		expect(isNoKasWeek(2026, 52, new Set(weekdays))).toBe(true);
		expect(isNoKasWeek(2026, 52, new Set(weekdays.slice(0, 4)))).toBe(false);
		expect(isNoKasWeek(2026, 52, new Set())).toBe(false);
	});

	test('escapeXml escapes all five XML special characters', () => {
		expect(escapeXml(`<a & "b"='c'>`)).toBe(
			'&lt;a &amp; &quot;b&quot;=&apos;c&apos;&gt;',
		);
	});
});
