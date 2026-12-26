const TIER_ORDER: Record<string, number> = {
	bronze: 0,
	silver: 1,
	gold: 2,
};

const TIER_LABELS_ID: Record<string, string> = {
	bronze: 'Perunggu',
	silver: 'Perak',
	gold: 'Emas',
};

/**
 * Derives the achievement family slug from an item, falling back to stripping
 * a trailing tier suffix when `family` is omitted.
 * @param item Achievement record with slug and optional family.
 */
export function deriveAchievementFamily(item: {
	family?: string | null;
	slug: string;
}) {
	return item.family || item.slug.replace(/-(bronze|silver|gold)$/i, '');
}

/**
 * Strips trailing tier labels such as "(Bronze)" / "(Silver)" / "(Gold)" from
 * an achievement display name.
 * @param name Raw achievement name from the API.
 */
export function stripAchievementTierSuffix(name: string) {
	return name.replace(/\s*\((?:bronze|silver|gold)\)\s*$/i, '').trim();
}

/**
 * Groups individual achievement tier records into one card per family with
 * `X dari Y` progress metadata and active tier selection.
 * @param achievements Flat list of achievement tier items from the API.
 */
export function groupAchievementsByFamily<T extends AchievementLike>(
	achievements: readonly T[],
): AchievementFamilyGroup<T>[] {
	const buckets = new Map<string, T[]>();

	for (const item of achievements) {
		const family = deriveAchievementFamily(item);
		const existing = buckets.get(family);
		if (existing) {
			existing.push(item);
		} else {
			buckets.set(family, [item]);
		}
	}

	const groups: AchievementFamilyGroup<T>[] = [];

	for (const [family, items] of buckets) {
		const tiers = [...items].sort((a, b) => {
			const orderA = TIER_ORDER[a.tier.toLowerCase()] ?? 9;
			const orderB = TIER_ORDER[b.tier.toLowerCase()] ?? 9;
			if (orderA !== orderB) return orderA - orderB;
			return a.target - b.target;
		});

		const unlockedTiers = tiers.filter((item) => item.unlocked);
		const nextLockedTier = tiers.find((item) => !item.unlocked) ?? null;
		const highestUnlockedTier =
			unlockedTiers.length > 0 ? unlockedTiers[unlockedTiers.length - 1] : null;
		const active = nextLockedTier ?? highestUnlockedTier ?? tiers[0];
		const displayItem = highestUnlockedTier ?? tiers[0];
		const unlockedCount = unlockedTiers.length;
		const totalCount = tiers.length;
		const remainingToNext = nextLockedTier
			? Math.max(0, nextLockedTier.target - nextLockedTier.progress)
			: 0;
		const nextTierLabel = nextLockedTier
			? (TIER_LABELS_ID[nextLockedTier.tier.toLowerCase()] ??
				nextLockedTier.tier)
			: null;
		const hintLabel = nextLockedTier
			? remainingToNext > 0
				? `Butuh ${remainingToNext} lagi ke ${nextTierLabel}`
				: `Siap naik ke ${nextTierLabel}`
			: 'Tingkat maksimal';

		groups.push({
			family,
			name: stripAchievementTierSuffix(displayItem.name),
			description: active.description,
			unlockedCount,
			totalCount,
			progressLabel: `${unlockedCount} dari ${totalCount}`,
			displayTier: highestUnlockedTier?.tier ?? tiers[0].tier,
			displayLocked: highestUnlockedTier === null,
			displayTarget: active.target,
			progress: active.progress,
			xpReward: active.xpReward,
			representativeSlug: displayItem.slug,
			highestUnlockedTier,
			nextLockedTier,
			remainingToNext,
			nextTierLabel,
			hintLabel,
			tiers,
		});
	}

	return groups;
}

export interface AchievementLike {
	slug: string;
	family?: string | null;
	name: string;
	description: string;
	tier: string;
	unlocked: boolean;
	unlockedAt?: Date | string | null;
	progress: number;
	target: number;
	xpReward: number;
}

export interface AchievementFamilyGroup<T extends AchievementLike> {
	family: string;
	name: string;
	description: string;
	unlockedCount: number;
	totalCount: number;
	progressLabel: string;
	displayTier: string;
	displayLocked: boolean;
	displayTarget: number;
	progress: number;
	xpReward: number;
	representativeSlug: string;
	highestUnlockedTier: T | null;
	nextLockedTier: T | null;
	remainingToNext: number;
	nextTierLabel: string | null;
	hintLabel: string;
	tiers: T[];
}
