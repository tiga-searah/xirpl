import { describe, expect, test } from 'bun:test';
import {
	getWibDayUtcBounds,
	isJournalEmptyForReminder,
	wibTimeToLocalCron,
} from '../../src/lib/utils/cron';

describe('cron helpers', () => {
	test('wibTimeToLocalCron converts WIB times using process local offset', () => {
		const sample = [
			[5, 45],
			[6, 45],
			[19, 0],
			[21, 0],
		] as const;

		for (const [wibHour, wibMinute] of sample) {
			const expr = wibTimeToLocalCron(wibHour, wibMinute);
			const parts = expr.split(' ');
			expect(parts.length).toBe(5);
			expect(parts.slice(2).join(' ')).toBe('* * *');

			const expected = new Date(
				Date.UTC(2026, 0, 15, wibHour, wibMinute) - 420 * 60_000,
			);
			expect(Number(parts[0])).toBe(expected.getMinutes());
			expect(Number(parts[1])).toBe(expected.getHours());
		}
	});

	test('getWibDayUtcBounds maps WIB midnight boundaries to UTC', () => {
		const { start, end } = getWibDayUtcBounds('2026-12-21');
		expect(start.toISOString()).toBe('2026-12-20T17:00:00.000Z');
		expect(end.toISOString()).toBe('2026-12-21T16:59:59.999Z');
	});

	test('isJournalEmptyForReminder treats missing row or zero module entries as empty', () => {
		expect(isJournalEmptyForReminder(undefined)).toBe(true);
		expect(
			isJournalEmptyForReminder({
				worshipEntries: [],
				exerciseEntry: null,
				studyEntry: null,
			}),
		).toBe(true);
		expect(
			isJournalEmptyForReminder({
				worshipEntries: [{ id: 'w1' }],
				exerciseEntry: null,
				studyEntry: null,
			}),
		).toBe(false);
		expect(
			isJournalEmptyForReminder({
				worshipEntries: [],
				exerciseEntry: { id: 'e1' },
				studyEntry: null,
			}),
		).toBe(false);
		expect(
			isJournalEmptyForReminder({
				worshipEntries: [],
				exerciseEntry: null,
				studyEntry: { id: 's1' },
			}),
		).toBe(false);
	});
});
