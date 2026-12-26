<script lang="ts">
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import IconEye from '@tabler/icons-svelte-runes/icons/eye';
	import IconEyeOff from '@tabler/icons-svelte-runes/icons/eye-off';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { cn } from '#lib/utils/cn.js';
	import {
		getAchievementIcon,
		getAchievementTierStyle,
	} from './decorations.js';
	import { selectFeaturedMedalSlots } from './rewards.js';
	import type { AchievementItem } from './types.js';

	const MAX_FEATURED = 9;

	const dateFormatter = new Intl.DateTimeFormat('id-ID', {
		timeZone: 'Asia/Jakarta',
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	});

	const TIER_LABELS_ID: Record<string, string> = {
		bronze: 'Perunggu',
		silver: 'Perak',
		gold: 'Emas',
	};

	function formatUnlockDate(value: Date | string | null | undefined) {
		if (!value) return null;
		const date = value instanceof Date ? value : new Date(value);
		if (!Number.isFinite(date.getTime())) return null;
		return dateFormatter.format(date);
	}

	let {
		achievements = [],
		featuredSlugs = null,
		isSelf = false,
		isVisible = true,
		onToggleVisibility,
		onViewAll,
	}: {
		achievements?: readonly AchievementItem[];
		featuredSlugs?: readonly (string | null)[] | null;
		isSelf?: boolean;
		isVisible?: boolean;
		onToggleVisibility?: () => void;
		onViewAll?: () => void;
	} = $props();

	let featuredSlots = $derived(
		selectFeaturedMedalSlots(achievements, featuredSlugs, MAX_FEATURED).map(
			(medal) => {
				if (!medal) return null;
				const tier = getAchievementTierStyle(medal.tier);
				return {
					medal,
					Icon: getAchievementIcon(medal.family),
					tier,
					tierLabel: TIER_LABELS_ID[medal.tier.toLowerCase()] ?? tier.label,
					unlockedDate: formatUnlockDate(medal.unlockedAt),
				};
			},
		),
	);
	let featuredCount = $derived(
		featuredSlots.filter((slot) => slot !== null).length,
	);
	let hiddenForPublic = $derived(!isSelf && !isVisible);
	let hiddenForSelf = $derived(isSelf && !isVisible);
</script>

<section
	aria-labelledby="featured-medals-heading"
	class="flex h-full flex-col space-y-4"
>
	<div class="flex items-start justify-between gap-3">
		<div class="space-y-0.5">
			<div class="flex flex-wrap items-center gap-2">
				<h2
					id="featured-medals-heading"
					class="font-display text-base font-semibold tracking-tight text-foreground"
				>
					Lencana
				</h2>
				{#if isSelf}
					<span class="text-xs tabular-nums text-muted-foreground">
						{featuredCount}/{MAX_FEATURED}
					</span>
				{/if}

				{#if isSelf && onToggleVisibility}
					<button
						type="button"
						onclick={onToggleVisibility}
						aria-label={isVisible
							? 'Tampil ke publik (klik untuk sembunyikan)'
							: 'Disembunyikan dari publik (klik untuk tampilkan)'}
						title={isVisible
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
				{/if}

				{#if hiddenForSelf}
					<span class="text-[11px] font-medium text-muted-foreground">
						Tersembunyi
					</span>
				{/if}
			</div>
		</div>

		{#if onViewAll && !hiddenForPublic}
			<button
				type="button"
				onclick={onViewAll}
				class="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:underline"
			>
				<span>{isSelf ? 'Atur lencana' : 'Lihat semua'}</span>
				<IconChevronRight class="size-3.5" />
			</button>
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
				'grid flex-1 grid-cols-3 overflow-hidden rounded-2xl border border-dashed border-border transition-opacity',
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
							<div
								class={cn(
									'flex size-12 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-110 group-active:scale-95 sm:size-14',
									item.tier.surfaceClass,
								)}
							>
								<item.Icon
									class={cn('size-6 sm:size-7', item.tier.iconClass)}
									aria-hidden="true"
								/>
							</div>
							<span
								class="line-clamp-2 max-w-[11ch] text-xs font-medium leading-tight text-foreground/90"
							>
								{item.medal.name}
							</span>
						</Popover.Trigger>

						<Popover.Content class="w-64 space-y-2 p-3.5">
							<div class="flex items-start gap-2.5">
								<div
									class={cn(
										'flex size-9 shrink-0 items-center justify-center rounded-full',
										item.tier.surfaceClass,
									)}
								>
									<item.Icon
										class={cn('size-5', item.tier.iconClass)}
										aria-hidden="true"
									/>
								</div>
								<div class="min-w-0 flex-1">
									<div class="flex flex-wrap items-center gap-1.5">
										<p
											class="font-display text-sm font-semibold leading-tight text-foreground"
										>
											{item.medal.name}
										</p>
										<span
											class={cn(
												'inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-medium leading-none',
												item.tier.badgeClass,
											)}
										>
											{item.tierLabel}
										</span>
									</div>
									{#if item.unlockedDate}
										<p class="mt-0.5 text-[11px] text-muted-foreground">
											Terbuka {item.unlockedDate}
										</p>
									{/if}
								</div>
							</div>

							<p class="text-xs leading-relaxed text-muted-foreground">
								{item.medal.description}
							</p>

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
			<IconAward class="size-7 text-muted-foreground/60" aria-hidden="true" />
			<p class="text-sm text-muted-foreground">
				{isSelf
					? 'Belum ada lencana terbuka. Selesaikan kebiasaan dan tugas untuk meraih lencana pertamamu.'
					: 'Belum ada lencana terbuka.'}
			</p>
		</div>
	{/if}
</section>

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
