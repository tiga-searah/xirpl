import { describe, expect, test } from 'bun:test';
import {
	computeStreakUpdate,
	evaluateCheckin,
	resolveCheckinWindow,
} from '../../src/lib/utils/checkins';
import {
	diffDays,
	formatWibMinute,
	getWibMinutes,
	isWeekendDate,
	toWibDateString,
} from '../../src/lib/utils/time';

describe('WIB time helpers', () => {
	test('converts UTC boundary around WIB midnight accurately', () => {
		const beforeMidnight = new Date('2026-04-10T16:59:00Z');
		const atMidnight = new Date('2026-04-10T17:00:00Z');

		expect(toWibDateString(beforeMidnight)).toBe('2026-04-10');
		expect(getWibMinutes(beforeMidnight)).toBe(23 * 60 + 59);
		expect(toWibDateString(atMidnight)).toBe('2026-04-11');
		expect(getWibMinutes(atMidnight)).toBe(0);
	});

	test('detects weekends, day differences, and formats minutes', () => {
		expect(isWeekendDate('2026-04-10')).toBe(false); // Friday
		expect(isWeekendDate('2026-04-11')).toBe(true); // Saturday
		expect(isWeekendDate('2026-04-12')).toBe(true); // Sunday
		expect(diffDays('2026-04-10', '2026-04-13')).toBe(3);
		expect(formatWibMinute(420)).toBe('07:00');
		expect(formatWibMinute(0)).toBe('00:00');
	});
});

describe('evaluateCheckin', () => {
	test('enforces weekday attendance window and late point penalties', () => {
		const weekday = resolveCheckinWindow(false);

		expect(evaluateCheckin(weekday, 5 * 60 + 59)).toEqual({ open: false });
		expect(evaluateCheckin(weekday, 6 * 60)).toEqual({
			open: true,
			isLate: false,
			points: 30,
			xpEarned: 15,
		});
		expect(evaluateCheckin(weekday, 7 * 60)).toEqual({
			open: true,
			isLate: false,
			points: 30,
			xpEarned: 15,
		});
		expect(evaluateCheckin(weekday, 7 * 60 + 1)).toEqual({
			open: true,
			isLate: true,
			points: 29,
			xpEarned: 5,
		});
		expect(evaluateCheckin(weekday, 8 * 60)).toEqual({
			open: true,
			isLate: true,
			points: 29,
			xpEarned: 5,
		});
		expect(evaluateCheckin(weekday, 8 * 60 + 10)).toEqual({
			open: true,
			isLate: true,
			points: 28,
			xpEarned: 5,
		});
	});

	test('enforces weekend/holiday early_wake window', () => {
		const holiday = resolveCheckinWindow(true);

		expect(evaluateCheckin(holiday, 0)).toEqual({
			open: true,
			isLate: false,
			points: 30,
			xpEarned: 15,
		});
		expect(evaluateCheckin(holiday, 6 * 60)).toEqual({
			open: true,
			isLate: false,
			points: 30,
			xpEarned: 15,
		});
		expect(evaluateCheckin(holiday, 6 * 60 + 1)).toEqual({
			open: true,
			isLate: true,
			points: 29,
			xpEarned: 5,
		});
	});
});

describe('computeStreakUpdate', () => {
	test('handles first check-in, consecutive days, and late reset', () => {
		expect(
			computeStreakUpdate({
				today: '2026-04-10',
				isLate: false,
				currentStreak: 0,
				streakFreezes: 2,
				lastCheckin: null,
			}),
		).toEqual({ newStreak: 1, freezesConsumed: 0, freezeUsed: false });

		expect(
			computeStreakUpdate({
				today: '2026-04-11',
				isLate: false,
				currentStreak: 4,
				streakFreezes: 2,
				lastCheckin: { date: '2026-04-10', isLate: false },
			}),
		).toEqual({ newStreak: 5, freezesConsumed: 0, freezeUsed: false });

		expect(
			computeStreakUpdate({
				today: '2026-04-11',
				isLate: true,
				currentStreak: 5,
				streakFreezes: 2,
				lastCheckin: { date: '2026-04-10', isLate: false },
			}),
		).toEqual({ newStreak: 0, freezesConsumed: 0, freezeUsed: false });

		expect(
			computeStreakUpdate({
				today: '2026-04-11',
				isLate: false,
				currentStreak: 0,
				streakFreezes: 2,
				lastCheckin: { date: '2026-04-10', isLate: true },
			}),
		).toEqual({ newStreak: 1, freezesConsumed: 0, freezeUsed: false });
	});

	test('consumes freezes for missed days or resets when insufficient', () => {
		expect(
			computeStreakUpdate({
				today: '2026-04-12',
				isLate: false,
				currentStreak: 6,
				streakFreezes: 2,
				lastCheckin: { date: '2026-04-10', isLate: false },
			}),
		).toEqual({ newStreak: 7, freezesConsumed: 1, freezeUsed: true });

		expect(
			computeStreakUpdate({
				today: '2026-04-13',
				isLate: false,
				currentStreak: 6,
				streakFreezes: 1,
				lastCheckin: { date: '2026-04-10', isLate: false },
			}),
		).toEqual({ newStreak: 1, freezesConsumed: 0, freezeUsed: false });

		expect(
			computeStreakUpdate({
				today: '2026-04-13',
				isLate: false,
				currentStreak: 6,
				streakFreezes: 2,
				lastCheckin: { date: '2026-04-10', isLate: true },
			}),
		).toEqual({ newStreak: 1, freezesConsumed: 0, freezeUsed: false });
	});
});
