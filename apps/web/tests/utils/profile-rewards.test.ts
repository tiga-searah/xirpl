import { describe, expect, test } from 'vitest';
import {
	buildRecentlyEarned,
	selectFeaturedMedalSlots,
	selectFeaturedMedals,
} from '../../src/lib/features/profile/rewards';
import type {
	AchievementItem,
	XpLogItem,
} from '../../src/lib/features/profile/types';

function makeXpLog(overrides: Partial<XpLogItem> & { id: string }): XpLogItem {
	return {
		userId: '00000000-0000-0000-0000-000000000001',
		sourceType: 'checkin',
		sourceId: null,
		amount: 25,
		description: 'Check-in tepat waktu',
		createdAt: new Date('2026-12-20T01:00:00Z'),
		...overrides,
	};
}

function makeAchievement(
	overrides: Partial<AchievementItem> & { slug: string },
): AchievementItem {
	return {
		family: 'penjaga-pagi',
		name: `Medal ${overrides.slug}`,
		description: 'Deskripsi pencapaian',
		tier: 'bronze',
		target: 10,
		xpReward: 50,
		decorationSlug: null,
		progress: 10,
		unlocked: true,
		unlockedAt: new Date('2026-12-20T02:00:00Z'),
		...overrides,
	};
}

describe('buildRecentlyEarned', () => {
	test('returns empty array for empty or null inputs', () => {
		expect(buildRecentlyEarned([], [])).toEqual([]);
		expect(buildRecentlyEarned(null, undefined)).toEqual([]);
	});

	test('mixes XP logs and unlocked achievements sorted newest-first and caps at 3', () => {
		const xpLogs = [
			makeXpLog({
				id: 'xp-1',
				amount: 10,
				description: 'XP lama',
				createdAt: new Date('2026-12-20T01:00:00Z'),
			}),
			makeXpLog({
				id: 'xp-2',
				amount: 30,
				description: 'XP terbaru',
				createdAt: new Date('2026-12-22T05:00:00Z'),
			}),
		];
		const achievements = [
			makeAchievement({
				slug: 'ach-mid',
				name: 'Mid Medal',
				tier: 'silver',
				unlockedAt: new Date('2026-12-21T03:00:00Z'),
			}),
			makeAchievement({
				slug: 'ach-new',
				name: 'New Medal',
				tier: 'gold',
				unlockedAt: new Date('2026-12-22T02:00:00Z'),
			}),
			makeAchievement({
				slug: 'ach-locked',
				name: 'Locked Medal',
				unlocked: false,
				unlockedAt: new Date('2026-12-25T00:00:00Z'),
			}),
		];

		const result = buildRecentlyEarned(xpLogs, achievements);
		expect(result.map((item) => item.key)).toEqual([
			'xp:xp-2',
			'medal:ach-new',
			'medal:ach-mid',
		]);
		expect(result[0]).toMatchObject({
			type: 'xp',
			title: '+30 XP',
			subtitle: 'XP terbaru',
			amount: 30,
		});
		expect(result[1]).toMatchObject({
			type: 'medal',
			title: 'New Medal',
			tier: 'gold',
		});
	});

	test('skips missing or invalid timestamps without crashing', () => {
		const xpLogs = [
			makeXpLog({
				id: 'xp-null',
				createdAt: null as unknown as Date,
			}),
			makeXpLog({
				id: 'xp-invalid',
				createdAt: 'not-a-date' as unknown as Date,
			}),
			makeXpLog({
				id: 'xp-valid',
				createdAt: '2026-12-20T10:00:00Z' as unknown as Date,
			}),
		];
		const achievements = [
			makeAchievement({
				slug: 'ach-null',
				unlockedAt: null,
			}),
			makeAchievement({
				slug: 'ach-invalid',
				unlockedAt: new Date('invalid'),
			}),
			makeAchievement({
				slug: 'ach-valid',
				unlockedAt: '2026-12-21T10:00:00Z' as unknown as Date,
			}),
		];

		const result = buildRecentlyEarned(xpLogs, achievements);
		expect(result.map((item) => item.key)).toEqual([
			'medal:ach-valid',
			'xp:xp-valid',
		]);
	});

	test('deduplicates entries by type and id', () => {
		const xpLogs = [
			makeXpLog({
				id: 'dup-xp',
				createdAt: new Date('2026-12-21T01:00:00Z'),
			}),
			makeXpLog({
				id: 'dup-xp',
				createdAt: new Date('2026-12-21T02:00:00Z'),
			}),
		];
		const achievements = [
			makeAchievement({
				slug: 'dup-ach',
				unlockedAt: new Date('2026-12-22T01:00:00Z'),
			}),
			makeAchievement({
				slug: 'dup-ach',
				unlockedAt: new Date('2026-12-22T02:00:00Z'),
			}),
		];

		const result = buildRecentlyEarned(xpLogs, achievements);
		expect(result).toHaveLength(2);
		expect(result.map((item) => item.key)).toEqual([
			'medal:dup-ach',
			'xp:dup-xp',
		]);
	});
});

describe('selectFeaturedMedals', () => {
	test('filters to unlocked achievements only', () => {
		const achievements = [
			makeAchievement({ slug: 'locked-gold', tier: 'gold', unlocked: false }),
			makeAchievement({
				slug: 'unlocked-bronze',
				tier: 'bronze',
				unlocked: true,
			}),
		];

		const result = selectFeaturedMedals(achievements);
		expect(result.map((item) => item.slug)).toEqual(['unlocked-bronze']);
	});

	test('orders by tier (gold, silver, bronze), then unlockedAt descending, then name ascending', () => {
		const achievements = [
			makeAchievement({
				slug: 'bronze-1',
				name: 'Bronze One',
				tier: 'bronze',
				unlockedAt: new Date('2026-12-25T00:00:00Z'),
			}),
			makeAchievement({
				slug: 'silver-old',
				name: 'Silver Old',
				tier: 'silver',
				unlockedAt: new Date('2026-12-20T00:00:00Z'),
			}),
			makeAchievement({
				slug: 'gold-b',
				name: 'Bravo Gold',
				tier: 'gold',
				unlockedAt: new Date('2026-12-22T00:00:00Z'),
			}),
			makeAchievement({
				slug: 'gold-a',
				name: 'Alpha Gold',
				tier: 'gold',
				unlockedAt: new Date('2026-12-22T00:00:00Z'),
			}),
			makeAchievement({
				slug: 'silver-new',
				name: 'Silver New',
				tier: 'silver',
				unlockedAt: new Date('2026-12-23T00:00:00Z'),
			}),
			makeAchievement({
				slug: 'gold-newest',
				name: 'Newest Gold',
				tier: 'gold',
				unlockedAt: new Date('2026-12-24T00:00:00Z'),
			}),
		];

		const result = selectFeaturedMedals(achievements);
		expect(result.map((item) => item.slug)).toEqual([
			'gold-newest',
			'gold-a',
			'gold-b',
			'silver-new',
			'silver-old',
			'bronze-1',
		]);
	});

	test('caps featured medals at 9 by default', () => {
		const achievements = Array.from({ length: 12 }, (_, index) =>
			makeAchievement({
				slug: `medal-${index + 1}`,
				name: `Medal ${index + 1}`,
				tier: index < 4 ? 'gold' : index < 8 ? 'silver' : 'bronze',
				unlockedAt: new Date(Date.UTC(2026, 11, index + 1)),
			}),
		);

		const result = selectFeaturedMedals(achievements);
		expect(result).toHaveLength(9);
		expect(result.slice(0, 4).every((item) => item.tier === 'gold')).toBe(true);
		expect(result.slice(4, 8).every((item) => item.tier === 'silver')).toBe(
			true,
		);
		expect(result[8]?.tier).toBe('bronze');
	});

	test('falls back to deterministic order when featuredSlugs is null or undefined', () => {
		const achievements = [
			makeAchievement({ slug: 'bronze-1', name: 'Bronze', tier: 'bronze' }),
			makeAchievement({ slug: 'gold-1', name: 'Gold', tier: 'gold' }),
		];

		expect(
			selectFeaturedMedals(achievements, null).map((item) => item.slug),
		).toEqual(['gold-1', 'bronze-1']);
		expect(
			selectFeaturedMedals(achievements, undefined).map((item) => item.slug),
		).toEqual(['gold-1', 'bronze-1']);
	});

	test('returns empty array when featuredSlugs is explicitly empty', () => {
		const achievements = [
			makeAchievement({ slug: 'gold-1', tier: 'gold', unlocked: true }),
		];

		expect(selectFeaturedMedals(achievements, [])).toEqual([]);
	});

	test('preserves custom featuredSlugs order, deduplicates, and ignores locked or unknown slugs', () => {
		const achievements = [
			makeAchievement({ slug: 'bronze-1', tier: 'bronze', unlocked: true }),
			makeAchievement({ slug: 'silver-1', tier: 'silver', unlocked: true }),
			makeAchievement({ slug: 'gold-1', tier: 'gold', unlocked: true }),
			makeAchievement({ slug: 'locked-1', tier: 'gold', unlocked: false }),
		];

		const result = selectFeaturedMedals(achievements, [
			'bronze-1',
			'unknown-slug',
			'locked-1',
			'gold-1',
			'bronze-1',
			'silver-1',
		]);
		expect(result.map((item) => item.slug)).toEqual([
			'bronze-1',
			'gold-1',
			'silver-1',
		]);
	});
});

describe('selectFeaturedMedalSlots', () => {
	test('pads default top unlocked medals with null to exact length 9', () => {
		const achievements = [
			makeAchievement({ slug: 'bronze-1', name: 'Bronze', tier: 'bronze' }),
			makeAchievement({ slug: 'gold-1', name: 'Gold', tier: 'gold' }),
		];

		const slots = selectFeaturedMedalSlots(achievements, null);
		expect(slots).toHaveLength(9);
		expect(slots[0]?.slug).toBe('gold-1');
		expect(slots[1]?.slug).toBe('bronze-1');
		expect(slots.slice(2).every((item) => item === null)).toBe(true);
	});

	test('preserves sparse slot positions including slot 9 (index 8)', () => {
		const achievements = [
			makeAchievement({ slug: 'gold-1', tier: 'gold', unlocked: true }),
			makeAchievement({ slug: 'silver-1', tier: 'silver', unlocked: true }),
			makeAchievement({ slug: 'locked-1', tier: 'gold', unlocked: false }),
		];

		const sparse = [
			'gold-1',
			null,
			'locked-1',
			'unknown',
			null,
			'gold-1',
			null,
			null,
			'silver-1',
		];
		const slots = selectFeaturedMedalSlots(achievements, sparse);
		expect(slots).toHaveLength(9);
		expect(slots.map((item) => item?.slug ?? null)).toEqual([
			'gold-1',
			null,
			null,
			null,
			null,
			null,
			null,
			null,
			'silver-1',
		]);
	});

	test('returns 9 nulls when featuredSlugs is explicitly empty', () => {
		const achievements = [
			makeAchievement({ slug: 'gold-1', tier: 'gold', unlocked: true }),
		];

		const slots = selectFeaturedMedalSlots(achievements, []);
		expect(slots).toHaveLength(9);
		expect(slots.every((item) => item === null)).toBe(true);
	});
});
