<script lang="ts">
	import type { JournalSummaryModules } from '../types.js';
	import {
		computeModuleProgress,
		DEFAULT_MODULE_MAX_SCORES,
	} from './chart-utils.js';

	let {
		modules,
		maxScores = DEFAULT_MODULE_MAX_SCORES,
		height = 220,
	}: {
		modules: JournalSummaryModules;
		maxScores?: JournalSummaryModules;
		height?: number;
	} = $props();

	let hoveredIndex = $state<number | null>(null);

	let items = $derived(computeModuleProgress(modules, maxScores));
	let hasData = $derived(items.some((item) => item.max > 0));
	let activeItem = $derived(
		hoveredIndex !== null ? (items[hoveredIndex] ?? null) : null,
	);
</script>

{#if !hasData}
	<p
		style:min-height={`${height}px`}
		class="flex items-center justify-center rounded-xl bg-muted/30 text-sm text-muted-foreground"
	>
		Belum ada data aktivitas modul
	</p>
{:else}
	<fieldset
		style:min-height={`${height}px`}
		class="relative flex flex-col justify-center gap-3.5 border-0 p-0 select-none"
		onpointerleave={() => (hoveredIndex = null)}
	>
		{#each items as item, index (item.key)}
			{const isDimmed = $derived(
				hoveredIndex !== null && hoveredIndex !== index,
			)}
			<button
				type="button"
				class={[
					'group relative block w-full cursor-default space-y-1.5 text-left transition-opacity duration-150 focus-visible:outline-none',
					isDimmed && 'opacity-50',
				]}
				aria-label={`${item.label}: ${item.score} dari ${item.max} poin (${item.pct}%)`}
				onpointerenter={() => (hoveredIndex = index)}
				onpointerdown={() => (hoveredIndex = index)}
				onfocus={() => (hoveredIndex = index)}
				onblur={() => (hoveredIndex = null)}
			>
				<div class="flex items-baseline justify-between gap-2 text-xs">
					<span class="flex items-center gap-2 font-medium text-foreground">
						<span
							class="size-2.5 shrink-0 rounded-full"
							style:background={item.color}
						></span>
						{item.label}
					</span>
					<span class="text-muted-foreground tabular-nums">
						<span class="font-semibold text-foreground">{item.score}</span
						>/{item.max}
						<span class="ml-1">({item.pct}%)</span>
					</span>
				</div>
				<div
					class="bg-secondary h-3 w-full overflow-hidden rounded-full dark:bg-secondary/60"
				>
					<div
						class="h-full rounded-full transition-[width] duration-300 ease-out"
						style:width={`${item.pct}%`}
						style:background={item.color}
					></div>
				</div>
			</button>
		{/each}

		{#if activeItem}
			<div
				class="pointer-events-none absolute -top-2 right-0 z-10 rounded-xl border border-border/80 bg-popover px-3 py-1.5 text-xs whitespace-nowrap shadow-sm"
			>
				<p class="text-muted-foreground flex items-center gap-1.5">
					<span
						class="size-2 shrink-0 rounded-full"
						style:background={activeItem.color}
					></span>
					<span class="font-semibold text-foreground">{activeItem.label}</span>
					<span class="tabular-nums">
						{activeItem.score}/{activeItem.max} poin ({activeItem.pct}%)
					</span>
				</p>
			</div>
		{/if}
	</fieldset>
{/if}
