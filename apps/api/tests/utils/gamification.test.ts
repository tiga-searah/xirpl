import { describe, expect, test } from 'bun:test';
import {
	applyEventMultiplier,
	computeStreakAlert,
	eventsOverlap,
	getPreviousWibMonth,
	getWibMonthUtcBounds,
	resolveMaxMultiplier,
	sortLeaderboardEntries,
} from '../../src/lib/utils/gamification';

describe('gamification helpers', () => {
	test('resolveMaxMultiplier picks highest active multiplier >= 1', () => {
		expect(resolveMaxMultiplier([])).toBe(1);
		expect(resolveMaxMultiplier([{ multiplier: '0.50' }])).toBe(1);
		expect(
			resolveMaxMultiplier([{ multiplier: '1.50' }, { multiplier: '2.00' }]),
		).toBe(2);
		expect(applyEventMultiplier(15, 1.5)).toBe(23);
	});

	test('eventsOverlap checks both window intersection and module scope', () => {
		const base = {
			startsAt: new Date('2026-12-01T00:00:00Z'),
			endsAt: new Date('2026-12-10T00:00:00Z'),
			targetModule: 'journal',
		};
		expect(
			eventsOverlap(base, {
				startsAt: new Date('2026-12-05T00:00:00Z'),
				endsAt: new Date('2026-12-15T00:00:00Z'),
				targetModule: 'all',
			}),
		).toBe(true);
		expect(
			eventsOverlap(base, {
				startsAt: new Date('2026-12-05T00:00:00Z'),
				endsAt: new Date('2026-12-15T00:00:00Z'),
				targetModule: 'checkin',
			}),
		).toBe(false);
		expect(
			eventsOverlap(base, {
				startsAt: new Date('2026-12-10T00:00:00Z'),
				endsAt: new Date('2026-12-15T00:00:00Z'),
				targetModule: 'journal',
			}),
		).toBe(false);
	});

	test('sortLeaderboardEntries applies score DESC, tieBreakerTs ASC, displayName ASC', () => {
		const ranked = sortLeaderboardEntries([
			{
				userId: 'u1',
				username: 'arya',
				displayName: 'Arya',
				avatarUrl: null,
				score: 2,
				tieBreakerTs: new Date('2026-12-20T06:50:00+07:00'),
			},
			{
				userId: 'u2',
				username: 'budi',
				displayName: 'Budi',
				avatarUrl: null,
				score: 2,
				tieBreakerTs: new Date('2026-12-20T06:30:00+07:00'),
			},
			{
				userId: 'u3',
				username: 'citra',
				displayName: 'Citra',
				avatarUrl: null,
				score: 3,
				tieBreakerTs: new Date('2026-12-20T06:40:00+07:00'),
			},
			{
				userId: 'u4',
				username: 'ani',
				displayName: 'Ani',
				avatarUrl: null,
				score: 3,
				tieBreakerTs: new Date('2026-12-20T06:40:00+07:00'),
			},
		]);

		expect(ranked.map((r) => `${r.rank}:${r.displayName}`)).toEqual([
			'1:Ani',
			'2:Citra',
			'3:Budi',
			'4:Arya',
		]);
	});

	test('getPreviousWibMonth and getWibMonthUtcBounds handle year boundaries', () => {
		expect(getPreviousWibMonth(new Date('2026-01-01T00:00:00+07:00'))).toBe(
			'2025-12',
		);
		expect(getPreviousWibMonth(new Date('2026-12-20T12:00:00+07:00'))).toBe(
			'2026-11',
		);
		const feb = getWibMonthUtcBounds('2026-02');
		expect(feb.startDate).toBe('2026-02-01');
		expect(feb.endDate).toBe('2026-02-28');
		expect(feb.startUtc.toISOString()).toBe('2026-01-31T17:00:00.000Z');
		expect(feb.endUtc.toISOString()).toBe('2026-02-28T16:59:59.999Z');
	});

	test('computeStreakAlert covers none, frozen, and lost states', () => {
		expect(
			computeStreakAlert({
				today: '2026-12-20',
				streakCount: 5,
				streakFreezes: 2,
				todayCheckin: null,
				previousCheckin: { date: '2026-12-19', isLate: false },
			}).kind,
		).toBe('none');

		expect(
			computeStreakAlert({
				today: '2026-12-20',
				streakCount: 5,
				streakFreezes: 2,
				todayCheckin: null,
				previousCheckin: { date: '2026-12-18', isLate: false },
			}),
		).toEqual({
			kind: 'frozen',
			previousStreak: 5,
			freezesUsed: 1,
			freezesRemaining: 1,
		});

		expect(
			computeStreakAlert({
				today: '2026-12-20',
				streakCount: 5,
				streakFreezes: 0,
				todayCheckin: null,
				previousCheckin: { date: '2026-12-18', isLate: false },
			}),
		).toEqual({
			kind: 'lost',
			previousStreak: 5,
			freezesUsed: 0,
			freezesRemaining: 0,
		});

		expect(
			computeStreakAlert({
				today: '2026-12-20',
				streakCount: 6,
				streakFreezes: 1,
				todayCheckin: { freezeUsed: true },
				previousCheckin: { date: '2026-12-18', isLate: false },
			}),
		).toEqual({
			kind: 'frozen',
			previousStreak: 5,
			freezesUsed: 1,
			freezesRemaining: 1,
		});
	});
});
