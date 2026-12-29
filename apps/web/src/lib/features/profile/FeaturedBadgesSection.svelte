<script lang="ts">
	import IconArrowRight from '@tabler/icons-svelte-runes/icons/arrow-right';
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconEye from '@tabler/icons-svelte-runes/icons/eye';
	import IconEyeOff from '@tabler/icons-svelte-runes/icons/eye-off';
	import CatalogBadge from '#lib/components/shared/CatalogBadge.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils/cn.js';
	import type { BadgeItem } from './types.js';

	let {
		awardedBadges,
		isSelf,
		isVisible,
		hiddenForSelf,
		onToggleVisibility,
		onViewAll,
	}: {
		awardedBadges: BadgeItem[];
		isSelf: boolean;
		isVisible: boolean;
		hiddenForSelf: boolean;
		onToggleVisibility?: () => void;
		onViewAll?: () => void;
	} = $props();

	let badgesHiddenForPublic = $derived(!isSelf && !isVisible);
	let badgesHiddenForSelf = $derived(isSelf && !isVisible);
</script>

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
