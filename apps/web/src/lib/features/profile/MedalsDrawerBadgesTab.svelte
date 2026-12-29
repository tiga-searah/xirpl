<script lang="ts">
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconChevronLeft from '@tabler/icons-svelte-runes/icons/chevron-left';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import CatalogBadge from '#lib/components/shared/CatalogBadge.svelte';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { cn } from '#lib/utils/cn.js';
	import type { BadgeItem } from './types.js';

	type MedalFilter = 'all' | 'unlocked' | 'locked';

	let {
		isSelf,
		filter = $bindable<MedalFilter>('all'),
		visibleBadges,
		filteredBadges,
		awardedBadgeCount,
		lockedBadgeCount,
		selectedBadgeCount,
		maxFeaturedBadges,
		selectedBadgeSet,
		previewBadgeSlots,
		savingFeaturedBadges,
		onToggleFeaturedBadge,
		onMoveFeaturedBadge,
	}: {
		isSelf: boolean;
		filter: MedalFilter;
		visibleBadges: BadgeItem[];
		filteredBadges: BadgeItem[];
		awardedBadgeCount: number;
		lockedBadgeCount: number;
		selectedBadgeCount: number;
		maxFeaturedBadges: number;
		selectedBadgeSet: Set<string>;
		previewBadgeSlots: { index: number; item: BadgeItem | null }[];
		savingFeaturedBadges: boolean;
		onToggleFeaturedBadge: (slug: string) => void;
		onMoveFeaturedBadge: (index: number, delta: number) => void;
	} = $props();
</script>

<div class="flex flex-col gap-4">
	{#if isSelf}
		<div
			class="flex flex-col gap-3 rounded-2xl border border-border bg-muted/30 p-3.5"
		>
			<div class="flex items-center justify-between gap-2">
				<div>
					<p class="text-xs font-semibold text-foreground">Lencana Pilihan</p>
					<p class="text-xs text-muted-foreground tabular-nums">
						{selectedBadgeCount}/{maxFeaturedBadges} dipilih
					</p>
				</div>
				{#if savingFeaturedBadges}
					<span
						class="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
					>
						<Spinner class="size-3.5" />
						Menyimpan...
					</span>
				{/if}
			</div>

			<ol
				class="grid grid-cols-3 gap-2.5"
				aria-label={`Pratinjau ${maxFeaturedBadges} lencana pilihan`}
			>
				{#each previewBadgeSlots as slot (slot.index)}
					{#if slot.item}
						<li
							class="relative flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-card p-2.5 text-center"
						>
							<span
								class="absolute top-1.5 left-2 text-xs font-semibold tabular-nums text-muted-foreground/75"
								aria-hidden="true"
							>
								{slot.index + 1}
							</span>
							<button
								type="button"
								aria-label={`Hapus ${slot.item.name} dari lencana pilihan`}
								disabled={savingFeaturedBadges}
								onclick={() => {
									if (slot.item) onToggleFeaturedBadge(slot.item.slug);
								}}
								class="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
							>
								<IconX class="size-3" stroke={2.25} />
							</button>
							<CatalogBadge
								slug={slot.item.slug}
								category={slot.item.category}
								class="mt-1 size-12"
							/>
							<span
								class="line-clamp-1 w-full text-xs font-medium text-foreground"
							>
								{slot.item.name}
							</span>
							<div class="flex items-center gap-1">
								<button
									type="button"
									disabled={savingFeaturedBadges || slot.index === 0}
									aria-label={`Geser ${slot.item.name} ke kiri`}
									onclick={() => onMoveFeaturedBadge(slot.index, -1)}
									class="inline-flex size-6 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
								>
									<IconChevronLeft class="size-3.5" />
								</button>
								<button
									type="button"
									disabled={savingFeaturedBadges ||
										slot.index === maxFeaturedBadges - 1}
									aria-label={`Geser ${slot.item.name} ke kanan`}
									onclick={() => onMoveFeaturedBadge(slot.index, 1)}
									class="inline-flex size-6 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
								>
									<IconChevronRight class="size-3.5" />
								</button>
							</div>
						</li>
					{:else}
						<li
							aria-label={`Slot lencana kosong ${slot.index + 1}`}
							class="flex min-h-30 flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 text-xs font-medium tabular-nums text-muted-foreground"
						>
							{slot.index + 1}
						</li>
					{/if}
				{/each}
			</ol>
		</div>
	{/if}

	<fieldset
		class="flex flex-wrap items-center gap-2"
		aria-label="Filter lencana"
	>
		<button
			type="button"
			onclick={() => (filter = 'all')}
			aria-pressed={filter === 'all'}
			class={cn(
				'rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
				filter === 'all'
					? 'border-brand bg-brand-soft/50 text-brand-ink'
					: 'border-border text-muted-foreground hover:border-foreground/30',
			)}
		>
			Semua ({visibleBadges.length})
		</button>
		<button
			type="button"
			onclick={() => (filter = 'unlocked')}
			aria-pressed={filter === 'unlocked'}
			class={cn(
				'rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
				filter === 'unlocked'
					? 'border-brand bg-brand-soft/50 text-brand-ink'
					: 'border-border text-muted-foreground hover:border-foreground/30',
			)}
		>
			Terbuka ({awardedBadgeCount})
		</button>
		{#if isSelf}
			<button
				type="button"
				onclick={() => (filter = 'locked')}
				aria-pressed={filter === 'locked'}
				class={cn(
					'rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
					filter === 'locked'
						? 'border-brand bg-brand-soft/50 text-brand-ink'
						: 'border-border text-muted-foreground hover:border-foreground/30',
				)}
			>
				Terkunci ({lockedBadgeCount})
			</button>
		{/if}
	</fieldset>

	{#if filteredBadges.length === 0}
		<Empty.Root class="rounded-2xl border border-dashed border-border py-10">
			<Empty.Header>
				<Empty.Media variant="icon"><IconAward /></Empty.Media>
				<Empty.Title>Belum ada lencana untuk ditampilkan</Empty.Title>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<ul class="grid gap-3 sm:grid-cols-2">
			{#each filteredBadges as badge (badge.slug)}
				{const isBadgeSelected = $derived(selectedBadgeSet.has(badge.slug))}
				<li
					class={cn(
						'flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5',
						!badge.awarded && 'opacity-75',
					)}
				>
					<CatalogBadge
						slug={badge.slug}
						category={badge.category}
						locked={!badge.awarded}
						class="size-13 shrink-0"
					/>
					<div class="min-w-0 flex-1 space-y-0.5">
						<div class="flex items-center justify-between gap-2">
							<p class="truncate text-sm font-semibold text-foreground">
								{badge.name}
							</p>
							<span
								class={badge.awarded
									? 'shrink-0 text-xs font-semibold tabular-nums text-success-ink'
									: 'shrink-0 text-xs font-medium text-muted-foreground'}
							>
								{badge.awarded ? `×${badge.awardCount}` : 'Terkunci'}
							</span>
						</div>
						<p class="text-xs capitalize text-muted-foreground">
							{badge.category}
						</p>
						<p class="line-clamp-2 text-xs text-muted-foreground">
							{badge.description}
						</p>
						{#if isSelf && badge.awarded}
							<div class="pt-1.5">
								<button
									type="button"
									disabled={savingFeaturedBadges ||
										(!isBadgeSelected &&
											selectedBadgeCount >= maxFeaturedBadges)}
									aria-pressed={isBadgeSelected}
									onclick={() => onToggleFeaturedBadge(badge.slug)}
									class={cn(
										'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
										isBadgeSelected
											? 'border-brand bg-brand-soft/50 text-brand-ink'
											: 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground',
									)}
								>
									{#if isBadgeSelected}
										<IconCheck class="size-3" stroke={2.5} />
										Ditampilkan
									{:else}
										Tampilkan
									{/if}
								</button>
							</div>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</div>
