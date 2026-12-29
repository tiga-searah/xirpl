<script lang="ts">
	import IconArrowRight from '@tabler/icons-svelte-runes/icons/arrow-right';
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconEye from '@tabler/icons-svelte-runes/icons/eye';
	import IconEyeOff from '@tabler/icons-svelte-runes/icons/eye-off';
	import LencanaBadge from '#lib/components/shared/LencanaBadge.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils/cn.js';
	import type { AchievementGroup } from './achievement-groups.js';
	import type { AchievementItem } from './types.js';

	export interface FeaturedSlotView {
		medal: AchievementItem;
		family: string;
		group: AchievementGroup | null;
		unlockedDate: string | null;
		familyProgress: string | null;
		nextPercent: number | null;
	}

	let {
		featuredSlots,
		featuredCount,
		isSelf,
		isVisible,
		onToggleVisibility,
		onViewAll,
	}: {
		featuredSlots: (FeaturedSlotView | null)[];
		featuredCount: number;
		isSelf: boolean;
		isVisible: boolean;
		onToggleVisibility?: () => void;
		onViewAll?: () => void;
	} = $props();

	let hiddenForPublic = $derived(!isSelf && !isVisible);
	let hiddenForSelf = $derived(isSelf && !isVisible);
</script>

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
									<div class="flex items-center justify-between gap-2 text-xs">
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
