<script lang="ts">
	import {
		deriveAchievementFamily,
		groupAchievementsByFamily,
	} from './achievement-groups.js';
	import FeaturedAchievementsGrid, {
		type FeaturedSlotView,
	} from './FeaturedAchievementsGrid.svelte';
	import FeaturedBadgesSection from './FeaturedBadgesSection.svelte';
	import { selectFeaturedMedalSlots } from './rewards.js';
	import type { AchievementItem, BadgeItem } from './types.js';

	const MAX_FEATURED = 9;
	const MAX_DISPLAY_BADGES = 6;

	const dateFormatter = new Intl.DateTimeFormat('id-ID', {
		timeZone: 'Asia/Jakarta',
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	});

	function formatUnlockDate(value: Date | string | null | undefined) {
		if (!value) return null;
		const date = value instanceof Date ? value : new Date(value);
		if (!Number.isFinite(date.getTime())) return null;
		return dateFormatter.format(date);
	}

	let {
		achievements = [],
		badges = [],
		featuredSlugs = null,
		featuredBadgeSlugs = null,
		isSelf = false,
		isVisible = true,
		isBadgesVisible = true,
		onToggleVisibility,
		onToggleBadgesVisibility,
		onViewAll,
	}: {
		achievements?: readonly AchievementItem[];
		badges?: readonly BadgeItem[];
		featuredSlugs?: readonly (string | null)[] | null;
		featuredBadgeSlugs?: readonly (string | null)[] | null;
		isSelf?: boolean;
		isVisible?: boolean;
		isBadgesVisible?: boolean;
		onToggleVisibility?: () => void;
		onToggleBadgesVisibility?: () => void;
		onViewAll?: () => void;
	} = $props();

	let awardedBadges = $derived.by(() => {
		const bySlug = new Map(
			badges
				.filter((badge) => badge.awarded)
				.map((badge) => [badge.slug, badge]),
		);
		if (featuredBadgeSlugs !== null && featuredBadgeSlugs !== undefined) {
			const selected: BadgeItem[] = [];
			const seen = new Set<string>();
			for (const slug of featuredBadgeSlugs) {
				if (!slug || seen.has(slug)) continue;
				const badge = bySlug.get(slug);
				if (!badge) continue;
				seen.add(slug);
				selected.push(badge);
				if (selected.length >= MAX_DISPLAY_BADGES) break;
			}
			return selected;
		}
		return badges.filter((badge) => badge.awarded).slice(0, MAX_DISPLAY_BADGES);
	});

	let achievementGroups = $derived(groupAchievementsByFamily(achievements));
	let groupByFamily = $derived(
		new Map(achievementGroups.map((group) => [group.family, group])),
	);

	let featuredSlots = $derived.by(() => {
		const rawSlots = selectFeaturedMedalSlots(
			achievements,
			featuredSlugs,
			MAX_FEATURED,
		);
		const seenFamilies = new Set<string>();
		const deduped: (FeaturedSlotView | null)[] = [];

		for (const medal of rawSlots) {
			if (!medal) {
				deduped.push(null);
				continue;
			}
			const family = deriveAchievementFamily(medal);
			if (seenFamilies.has(family)) continue;
			seenFamilies.add(family);
			const group = groupByFamily.get(family) ?? null;
			const displayMedal = group?.highestUnlockedTier ?? medal;
			const nextTarget = group?.nextLockedTier?.target ?? null;
			const nextProgress = group?.nextLockedTier?.progress ?? 0;
			deduped.push({
				medal: displayMedal,
				family,
				group,
				unlockedDate: formatUnlockDate(displayMedal.unlockedAt),
				familyProgress:
					group && group.totalCount > 1 ? group.progressLabel : null,
				nextPercent:
					nextTarget && nextTarget > 0
						? Math.min(100, Math.round((nextProgress / nextTarget) * 100))
						: null,
			});
		}

		while (deduped.length < MAX_FEATURED) {
			deduped.push(null);
		}
		return deduped.slice(0, MAX_FEATURED);
	});

	let featuredCount = $derived(
		featuredSlots.filter((slot) => slot !== null).length,
	);
	let hiddenForSelf = $derived(isSelf && !isVisible);
</script>

<div class="flex h-full flex-col gap-8">
	<FeaturedBadgesSection
		{awardedBadges}
		{isSelf}
		isVisible={isBadgesVisible}
		{hiddenForSelf}
		onToggleVisibility={onToggleBadgesVisibility}
		{onViewAll}
	/>

	<FeaturedAchievementsGrid
		{featuredSlots}
		{featuredCount}
		{isSelf}
		{isVisible}
		{onToggleVisibility}
		{onViewAll}
	/>
</div>
