import { describe, expect, test } from 'bun:test';
import {
	computeStreakUpdate,
	evaluateCheckin,
	evaluateDailyStreakSettlement,
	resolveCheckinWindow,
} from '#lib/utils/checkins';
import {
	diffDays,
	formatWibMinute,
	getWibMinutes,
	isWeekendDate,
	toWibDateString,
} from '#lib/utils/time';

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

describe('evaluateDailyStreakSettlement & computeStreakUpdate', () => {
	const cutoff = resolveCheckinWindow(false).cutoffMinute; // 07:00 WIB (420)

	test('example 1: misses day 3, opens late day 4 (consumes 2 freezes), checks in late', () => {
		const day2Checkin = new Date('2026-04-07T23:40:00Z'); // 2026-04-08 06:40 WIB
		const openedLate = evaluateDailyStreakSettlement({
			today: '2026-04-10',
			cutoffMinute: cutoff,
			nowIsPastCutoff: true,
			currentStreak: 2,
			streakFreezes: 2,
			streakUpdatedAt: day2Checkin,
			hasTodayCheckin: false,
			lastCheckin: { date: '2026-04-08', isLate: false },
		});

		expect(openedLate).toEqual({
			changed: true,
			newStreak: 2,
			newFreezes: 0,
			freezesConsumed: 2,
			freezeUsedToday: true,
			lostToday: false,
			kind: 'frozen',
			previousStreak: 2,
		});

		// Subsequent late check-in on day 4 stays at 2 without double-consuming freezes
		expect(
			computeStreakUpdate({
				today: '2026-04-10',
				isLate: true,
				cutoffMinute: cutoff,
				currentStreak: openedLate.newStreak,
				streakFreezes: openedLate.newFreezes,
				streakUpdatedAt: new Date('2026-04-10T01:00:00Z'), // 08:00 WIB
				lastCheckin: { date: '2026-04-08', isLate: false },
			}),
		).toEqual({ newStreak: 2, freezesConsumed: 0, freezeUsed: true });
	});

	test('example 2A: loses streak today due to insufficient freezes, late check-in restarts at 1', () => {
		const day3Checkin = new Date('2026-04-07T23:41:00Z'); // 2026-04-08 06:41 WIB
		const settledLost = evaluateDailyStreakSettlement({
			today: '2026-04-10',
			cutoffMinute: cutoff,
			nowIsPastCutoff: true,
			currentStreak: 2,
			streakFreezes: 1,
			streakUpdatedAt: day3Checkin,
			hasTodayCheckin: false,
			lastCheckin: { date: '2026-04-08', isLate: false },
		});

		expect(settledLost).toEqual({
			changed: true,
			newStreak: 0,
			newFreezes: 0,
			freezesConsumed: 1,
			freezeUsedToday: false,
			lostToday: true,
			kind: 'lost',
			previousStreak: 2,
		});

		// Checking in late right after losing today restarts streak to 1 with 0 freezes left
		expect(
			computeStreakUpdate({
				today: '2026-04-10',
				isLate: true,
				cutoffMinute: cutoff,
				currentStreak: 0,
				streakFreezes: 0,
				streakUpdatedAt: new Date('2026-04-10T00:20:00Z'), // 07:20 WIB today
				lastCheckin: { date: '2026-04-08', isLate: false },
			}),
		).toEqual({ newStreak: 1, freezesConsumed: 0, freezeUsed: false });
	});

	test('already lost yesterday: late check-in stays at 0 (no +1)', () => {
		expect(
			computeStreakUpdate({
				today: '2026-04-11',
				isLate: true,
				cutoffMinute: cutoff,
				currentStreak: 0,
				streakFreezes: 1,
				streakUpdatedAt: new Date('2026-04-10T00:20:00Z'), // lost yesterday
				lastCheckin: { date: '2026-04-08', isLate: false },
			}),
		).toEqual({ newStreak: 0, freezesConsumed: 0, freezeUsed: false });
	});

	test('example 2B: opens on time with 1 freeze left (uses 1 for yesterday), on-time check-in hits 3', () => {
		const day3Checkin = new Date('2026-04-07T23:41:00Z'); // 2026-04-08 06:41 WIB
		const openedOnTime = evaluateDailyStreakSettlement({
			today: '2026-04-10',
			cutoffMinute: cutoff,
			nowIsPastCutoff: false,
			currentStreak: 2,
			streakFreezes: 1,
			streakUpdatedAt: day3Checkin,
			hasTodayCheckin: false,
			lastCheckin: { date: '2026-04-08', isLate: false },
		});

		expect(openedOnTime).toEqual({
			changed: true,
			newStreak: 2,
			newFreezes: 0,
			freezesConsumed: 1,
			freezeUsedToday: false,
			lostToday: false,
			kind: 'frozen',
			previousStreak: 2,
		});

		expect(
			computeStreakUpdate({
				today: '2026-04-10',
				isLate: false,
				cutoffMinute: cutoff,
				currentStreak: openedOnTime.newStreak,
				streakFreezes: openedOnTime.newFreezes,
				streakUpdatedAt: new Date('2026-04-09T23:50:00Z'), // 06:50 WIB today
				lastCheckin: { date: '2026-04-08', isLate: false },
			}),
		).toEqual({ newStreak: 3, freezesConsumed: 0, freezeUsed: false });
	});

	test('handles first check-in, consecutive days, and opened on time then checked in late', () => {
		expect(
			computeStreakUpdate({
				today: '2026-04-10',
				isLate: false,
				cutoffMinute: cutoff,
				currentStreak: 0,
				streakFreezes: 2,
				lastCheckin: null,
			}),
		).toEqual({ newStreak: 1, freezesConsumed: 0, freezeUsed: false });

		expect(
			computeStreakUpdate({
				today: '2026-04-11',
				isLate: false,
				cutoffMinute: cutoff,
				currentStreak: 4,
				streakFreezes: 2,
				streakUpdatedAt: new Date('2026-04-09T23:30:00Z'),
				lastCheckin: { date: '2026-04-10', isLate: false },
			}),
		).toEqual({ newStreak: 5, freezesConsumed: 0, freezeUsed: false });

		// Opened on time (06:30), then checked in late with 1 freeze -> consumes 1, keeps streak
		expect(
			computeStreakUpdate({
				today: '2026-04-11',
				isLate: true,
				cutoffMinute: cutoff,
				currentStreak: 5,
				streakFreezes: 1,
				streakUpdatedAt: new Date('2026-04-10T23:30:00Z'), // 06:30 WIB today
				lastCheckin: { date: '2026-04-10', isLate: false },
			}),
		).toEqual({ newStreak: 5, freezesConsumed: 1, freezeUsed: true });

		// Opened on time (06:30), then checked in late with 0 freezes -> lost today, restarts at 1
		expect(
			computeStreakUpdate({
				today: '2026-04-11',
				isLate: true,
				cutoffMinute: cutoff,
				currentStreak: 5,
				streakFreezes: 0,
				streakUpdatedAt: new Date('2026-04-10T23:30:00Z'),
				lastCheckin: { date: '2026-04-10', isLate: false },
			}),
		).toEqual({ newStreak: 1, freezesConsumed: 0, freezeUsed: false });
	});

	test('keeps frozen state into next day before cutoff when yesterday was frozen without check-in', () => {
		const nextDayMorning = evaluateDailyStreakSettlement({
			today: '2027-01-01',
			cutoffMinute: cutoff,
			nowIsPastCutoff: false,
			currentStreak: 2,
			streakFreezes: 2, // refilled by monthly cron at 00:00 WIB
			streakUpdatedAt: new Date('2026-12-31T02:00:00Z'), // 09:00 WIB (frozen late on Dec 31)
			hasTodayCheckin: false,
			lastCheckin: { date: '2026-12-29', isLate: false },
		});

		expect(nextDayMorning).toEqual({
			changed: false,
			newStreak: 2,
			newFreezes: 2,
			freezesConsumed: 0,
			freezeUsedToday: false,
			lostToday: false,
			kind: 'frozen',
			previousStreak: 2,
		});

		// If user checked in late on Dec 31, Jan 1 before cutoff is 'none' (UI: 'off', not 'frozen')
		const afterLateCheckin = evaluateDailyStreakSettlement({
			today: '2027-01-01',
			cutoffMinute: cutoff,
			nowIsPastCutoff: false,
			currentStreak: 2,
			streakFreezes: 2,
			streakUpdatedAt: new Date('2026-12-31T02:00:00Z'),
			hasTodayCheckin: false,
			lastCheckin: { date: '2026-12-31', isLate: true },
		});

		expect(afterLateCheckin).toEqual({
			changed: false,
			newStreak: 2,
			newFreezes: 2,
			freezesConsumed: 0,
			freezeUsedToday: false,
			lostToday: false,
			kind: 'none',
			previousStreak: 2,
		});
	});
});
