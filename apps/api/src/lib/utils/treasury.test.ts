import { describe, expect, test } from 'bun:test';
import {
	computeDuesXp,
	escapeXml,
	getIsoWeek,
	getIsoWeekEndDate,
	isDuesPaymentOnTime,
	isValidIsoWeek,
} from './treasury';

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

	test('escapeXml escapes all five XML special characters', () => {
		expect(escapeXml(`<a & "b"='c'>`)).toBe(
			'&lt;a &amp; &quot;b&quot;=&apos;c&apos;&gt;',
		);
	});
});
