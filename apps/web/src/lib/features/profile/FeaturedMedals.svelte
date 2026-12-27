<script lang="ts">
	import IconArrowRight from '@tabler/icons-svelte-runes/icons/arrow-right';
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconEye from '@tabler/icons-svelte-runes/icons/eye';
	import IconEyeOff from '@tabler/icons-svelte-runes/icons/eye-off';
	import CatalogBadge from '#lib/components/shared/CatalogBadge.svelte';
	import LencanaBadge from '#lib/components/shared/LencanaBadge.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils/cn.js';
	import {
		deriveAchievementFamily,
		groupAchievementsByFamily,
	} from './achievement-groups.js';
	import { getAchievementTierStyle } from './decorations.js';
	import { selectFeaturedMedalSlots } from './rewards.js';
	import type { AchievementItem, BadgeItem } from './types.js';

	const MAX_FEATURED = 9;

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

	const MAX_DISPLAY_BADGES = 6;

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
		const deduped: (ReturnType<typeof toSlotView> | null)[] = [];

		function toSlotView(medal: AchievementItem) {
			const family = deriveAchievementFamily(medal);
			const group = groupByFamily.get(family) ?? null;
			const displayMedal = group?.highestUnlockedTier ?? medal;
			const tier = getAchievementTierStyle(displayMedal.tier);
			const nextTarget = group?.nextLockedTier?.target ?? null;
			const nextProgress = group?.nextLockedTier?.progress ?? 0;
			return {
				medal: displayMedal,
				family,
				group,
				tier,
				unlockedDate: formatUnlockDate(displayMedal.unlockedAt),
				familyProgress:
					group && group.totalCount > 1 ? group.progressLabel : null,
				nextPercent:
					nextTarget && nextTarget > 0
						? Math.min(100, Math.round((nextProgress / nextTarget) * 100))
						: null,
			};
		}

		for (const medal of rawSlots) {
			if (!medal) {
				deduped.push(null);
				continue;
			}
			const family = deriveAchievementFamily(medal);
			if (seenFamilies.has(family)) continue;
			seenFamilies.add(family);
			deduped.push(toSlotView(medal));
		}

		while (deduped.length < MAX_FEATURED) {
			deduped.push(null);
		}
		return deduped.slice(0, MAX_FEATURED);
	});
	let featuredCount = $derived(
		featuredSlots.filter((slot) => slot !== null).length,
	);
	let hiddenForPublic = $derived(!isSelf && !isVisible);
	let hiddenForSelf = $derived(isSelf && !isVisible);
	let badgesHiddenForPublic = $derived(!isSelf && !isBadgesVisible);
	let badgesHiddenForSelf = $derived(isSelf && !isBadgesVisible);
</script>

<div class="flex h-full flex-col gap-8">
	<section
		aria-labelledby="featured-badges-heading"
		class="flex flex-col space-y-4"
	>
		<div class="flex items-center justify-between gap-3">
			<div class="flex flex-wrap items-center gap-2">
				<h2
					id="featured-badges-heading"
					class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
				>
					Lencana
				</h2>

				{#if isSelf && onToggleBadgesVisibility}
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<button
									{...props}
									type="button"
									onclick={onToggleBadgesVisibility}
									aria-label={isBadgesVisible
										? 'Tampil ke publik (klik untuk sembunyikan)'
										: 'Disembunyikan dari publik (klik untuk tampilkan)'}
									class={cn(
										'inline-flex size-6 items-center justify-center rounded-md transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
										isBadgesVisible
											? 'text-muted-foreground hover:text-foreground'
											: 'text-amber-600 dark:text-amber-400',
									)}
								>
									{#if isBadgesVisible}
										<IconEye class="size-3.5" aria-hidden="true" />
									{:else}
										<IconEyeOff class="size-3.5" aria-hidden="true" />
									{/if}
								</button>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>
							{isBadgesVisible
								? 'Tampil ke publik (klik untuk sembunyikan)'
								: 'Disembunyikan dari publik (klik untuk tampilkan)'}
						</Tooltip.Content>
					</Tooltip.Root>
				{/if}
			</div>

			{#if onViewAll && !badgesHiddenForPublic}
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Button
								{...props}
								variant="ghost"
								size="icon"
								onclick={onViewAll}
								aria-label={isSelf ? 'Atur' : 'Lihat semua'}
								class="group/arrow size-10 shrink-0 rounded-xl hover:bg-transparent active:bg-transparent dark:hover:bg-transparent [&_svg:not([class*=size-])]:size-5"
							>
								<IconArrowRight
									stroke={2.25}
									class="transition-transform duration-200 ease-out group-hover/arrow:translate-x-1"
								/>
							</Button>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>{isSelf ? 'Atur' : 'Lihat semua'}</Tooltip.Content>
				</Tooltip.Root>
			{/if}
		</div>

		{#if badgesHiddenForPublic}
			<div class="flex items-center gap-2 py-4 text-sm text-muted-foreground">
				<IconEyeOff
					class="size-4 shrink-0 text-muted-foreground/70"
					aria-hidden="true"
				/>
				<span>Disembunyikan</span>
			</div>
		{:else if awardedBadges.length > 0}
			<div
				class={cn(
					'flex flex-wrap items-center gap-3',
					badgesHiddenForSelf && 'opacity-65',
				)}
			>
				{#each awardedBadges as badge (badge.slug)}
					<Popover.Root>
						<Popover.Trigger
							class="group rounded-full outline-none transition-transform duration-200 hover:scale-110 active:scale-95 focus-visible:ring-2 focus-visible:ring-ring"
						>
							<CatalogBadge
								slug={badge.slug}
								category={badge.category}
								class="size-12 sm:size-14"
							/>
						</Popover.Trigger>
						<Popover.Content class="w-60 space-y-2 p-3.5">
							<div class="flex items-start gap-2.5">
								<CatalogBadge
									slug={badge.slug}
									category={badge.category}
									class="size-12 shrink-0"
								/>
								<div class="min-w-0 flex-1">
									<p
										class="font-display text-sm font-semibold leading-tight text-foreground"
									>
										{badge.name}
									</p>
									<p class="mt-0.5 text-xs capitalize text-muted-foreground">
										{badge.category}
									</p>
								</div>
							</div>
							<p class="text-xs leading-relaxed text-muted-foreground">
								{badge.description}
							</p>
							<div
								class="flex items-center justify-between border-t border-border/60 pt-2 text-xs"
							>
								<span class="text-muted-foreground">Diperoleh</span>
								<span class="font-semibold tabular-nums text-success-ink">
									×{badge.awardCount}
								</span>
							</div>
						</Popover.Content>
					</Popover.Root>
				{/each}
			</div>
		{:else}
			<div
				class={cn(
					'flex flex-col items-center justify-center gap-2 py-8 text-center',
					hiddenForSelf && 'opacity-65',
				)}
			>
				<IconAward class="size-7 text-muted-foreground" aria-hidden="true" />
				<p class="text-sm text-muted-foreground">
					{isSelf
						? 'Belum ada lencana terbuka. Selesaikan aktivitas untuk meraih lencana pertamamu.'
						: 'Belum ada lencana terbuka.'}
				</p>
			</div>
		{/if}
	</section>

	<section
		aria-labelledby="featured-achievements-heading"
		class="flex flex-col space-y-4"
	>
		<div class="flex items-center justify-between gap-3">
			<div class="flex flex-wrap items-center gap-2">
				<h2
					id="featured-achievements-heading"
					class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
				>
					Pencapaian
				</h2>

				{#if isSelf && onToggleVisibility}
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<button
									{...props}
									type="button"
									onclick={onToggleVisibility}
									aria-label={isVisible
										? 'Tampil ke publik (klik untuk sembunyikan)'
										: 'Disembunyikan dari publik (klik untuk tampilkan)'}
									class={cn(
										'inline-flex size-6 items-center justify-center rounded-md transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
										isVisible
											? 'text-muted-foreground hover:text-foreground'
											: 'text-amber-600 dark:text-amber-400',
									)}
								>
									{#if isVisible}
										<IconEye class="size-3.5" aria-hidden="true" />
									{:else}
										<IconEyeOff class="size-3.5" aria-hidden="true" />
									{/if}
								</button>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>
							{isVisible
								? 'Tampil ke publik (klik untuk sembunyikan)'
								: 'Disembunyikan dari publik (klik untuk tampilkan)'}
						</Tooltip.Content>
					</Tooltip.Root>
				{/if}
			</div>

			{#if onViewAll && !hiddenForPublic}
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Button
								{...props}
								variant="ghost"
								size="icon"
								onclick={onViewAll}
								aria-label={isSelf ? 'Atur' : 'Lihat semua'}
								class="group/arrow size-10 shrink-0 rounded-xl hover:bg-transparent active:bg-transparent dark:hover:bg-transparent [&_svg:not([class*=size-])]:size-5"
							>
								<IconArrowRight
									stroke={2.25}
									class="transition-transform duration-200 ease-out group-hover/arrow:translate-x-1"
								/>
							</Button>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>{isSelf ? 'Atur' : 'Lihat semua'}</Tooltip.Content>
				</Tooltip.Root>
			{/if}
		</div>

		{#if hiddenForPublic}
			<div class="flex items-center gap-2 py-4 text-sm text-muted-foreground">
				<IconEyeOff
					class="size-4 shrink-0 text-muted-foreground/70"
					aria-hidden="true"
				/>
				<span>Disembunyikan</span>
			</div>
		{:else if featuredCount > 0}
			<div
				class={cn(
					'grid grid-cols-3 overflow-hidden rounded-2xl border border-dashed border-border transition-opacity',
					hiddenForSelf && 'opacity-65',
				)}
			>
				{#each featuredSlots as item, index (item
					? item.medal.slug
					: `empty-${index}`)}
					{#if item}
						<Popover.Root>
							<Popover.Trigger
								class={cn(
									'medal-entrance group flex min-h-28 flex-col items-center justify-center gap-2 px-2 py-3 text-center transition-colors outline-none hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
									index % 3 !== 2 && 'border-r border-dashed border-border',
									index < 6 && 'border-b border-dashed border-border',
								)}
								style="--medal-delay: {index * 45}ms"
							>
								<LencanaBadge
									family={item.medal.family}
									tier={item.medal.tier}
									label={String(item.medal.target)}
									class="size-13 transition-transform duration-200 group-hover:scale-110 group-active:scale-95 sm:size-15"
								/>
								<span
									class="line-clamp-2 max-w-[11ch] text-xs font-medium leading-tight text-foreground/90"
								>
									{item.medal.name}
								</span>
							</Popover.Trigger>

							<Popover.Content class="w-64 space-y-2 p-3.5">
								<div class="flex items-start gap-2.5">
									<LencanaBadge
										family={item.medal.family}
										tier={item.medal.tier}
										label={String(item.medal.target)}
										class="size-12 shrink-0"
									/>
									<div class="min-w-0 flex-1">
										<div class="flex flex-wrap items-center gap-1.5">
											<p
												class="font-display text-sm font-semibold leading-tight text-foreground"
											>
												{item.medal.name}
											</p>
											{#if item.familyProgress}
												<span
													class="inline-flex items-center rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium leading-none tabular-nums text-muted-foreground"
												>
													{item.familyProgress}
												</span>
											{/if}
										</div>
										{#if item.unlockedDate}
											<p class="mt-0.5 text-xs text-muted-foreground">
												Terbuka {item.unlockedDate}
											</p>
										{/if}
									</div>
								</div>

								<p class="text-xs leading-relaxed text-muted-foreground">
									{item.medal.description}
								</p>

								{#if item.group}
									<div class="space-y-1.5 rounded-lg bg-muted/50 px-2.5 py-2">
										<div
											class="flex items-center justify-between gap-2 text-xs"
										>
											<span class="font-medium text-foreground/85">
												{item.group.hintLabel}
											</span>
											{#if item.group.nextLockedTier}
												<span class="tabular-nums text-muted-foreground">
													{item.group.nextLockedTier.progress}/{item.group
														.nextLockedTier.target}
												</span>
											{/if}
										</div>
										{#if item.group.nextLockedTier && item.nextPercent !== null}
											<Progress
												value={item.nextPercent}
												max={100}
												class="h-1.5"
											/>
										{/if}
									</div>
								{/if}

								<div
									class="flex items-center justify-between border-t border-border/60 pt-2 text-xs"
								>
									<span class="text-muted-foreground">Hadiah</span>
									<span class="font-semibold tabular-nums text-xp-ink">
										+{item.medal.xpReward} XP
									</span>
								</div>
							</Popover.Content>
						</Popover.Root>
					{:else}
						<div
							aria-hidden="true"
							class={cn(
								'min-h-28',
								index % 3 !== 2 && 'border-r border-dashed border-border',
								index < 6 && 'border-b border-dashed border-border',
							)}
						></div>
					{/if}
				{/each}
			</div>
		{:else}
			<div
				class={cn(
					'flex flex-col items-center justify-center gap-2 py-8 text-center',
					hiddenForSelf && 'opacity-65',
				)}
			>
				<IconAward class="size-7 text-muted-foreground" aria-hidden="true" />
				<p class="text-sm text-muted-foreground">
					{isSelf
						? 'Belum ada pencapaian terbuka. Selesaikan kebiasaan dan tugas untuk membuka pencapaian.'
						: 'Belum ada pencapaian terbuka.'}
				</p>
			</div>
		{/if}
	</section>
</div>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.medal-entrance {
			animation: medal-pop-in 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
			animation-delay: var(--medal-delay, 0ms);
		}
	}

	@keyframes medal-pop-in {
		from {
			opacity: 0;
			transform: translateY(8px) scale(0.94);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}
</style>
