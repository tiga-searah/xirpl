<script lang="ts">
	import {
		computeDonutSegments,
		type DonutSegmentInput,
	} from './chart-utils.js';

	let {
		segments,
		totalLabel = 'Total',
		height = 220,
	}: {
		segments: DonutSegmentInput[];
		totalLabel?: string;
		height?: number;
	} = $props();

	let hoveredIndex = $state<number | null>(null);

	const size = 180;
	const cx = size / 2;
	const cy = size / 2;
	const outerRadius = 74;
	const innerRadius = 48;

	let donut = $derived(
		computeDonutSegments(segments, cx, cy, outerRadius, innerRadius),
	);

	let activeItem = $derived(
		hoveredIndex !== null ? (donut.items[hoveredIndex] ?? null) : null,
	);

	let tooltipStyle = $derived.by(() => {
		if (!activeItem) return '';
		const alignRight = activeItem.midX > size * 0.55;
		const top = Math.max(4, Math.min(activeItem.midY - 16, size - 64));
		if (alignRight) {
			return `top: ${top}px; right: ${Math.max(4, size - activeItem.midX + 14)}px;`;
		}
		return `top: ${top}px; left: ${Math.max(4, activeItem.midX + 14)}px;`;
	});
</script>

{#if donut.total <= 0}
	<p
		style:min-height={`${height}px`}
		class="flex items-center justify-center rounded-xl bg-muted/30 text-sm text-muted-foreground"
	>
		Belum ada data partisipasi
	</p>
{:else}
	<div
		style:min-height={`${height}px`}
		class="flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6"
	>
		<div
			class="relative shrink-0 select-none"
			style:width={`${size}px`}
			style:height={`${size}px`}
		>
			<svg
				width={size}
				height={size}
				viewBox={`0 0 ${size} ${size}`}
				class="overflow-visible"
				role="img"
				aria-label={`Diagram donat ${totalLabel}`}
				onpointerleave={() => (hoveredIndex = null)}
			>
				<circle
					{cx}
					{cy}
					r={(outerRadius + innerRadius) / 2}
					fill="none"
					stroke="var(--secondary)"
					stroke-width={outerRadius - innerRadius}
				/>

				{#each donut.items as item (item.label)}
					{#if item.path}
						<!-- svelte-ignore a11y_no_static_element_interactions -->
						<path
							d={item.path}
							fill={item.color}
							opacity={hoveredIndex === null || hoveredIndex === item.index
								? 1
								: 0.35}
							class="cursor-pointer transition-opacity duration-150"
							onpointerenter={() => (hoveredIndex = item.index)}
							onpointerdown={() => (hoveredIndex = item.index)}
						/>
					{/if}
				{/each}

				<text
					x={cx}
					y={cy - 4}
					text-anchor="middle"
					font-size="24"
					font-weight="700"
					fill="currentColor"
					class="font-display text-foreground tabular-nums"
				>
					{activeItem ? activeItem.value : donut.total}
				</text>
				<text
					x={cx}
					y={cy + 14}
					text-anchor="middle"
					font-size="11"
					fill="currentColor"
					class="text-muted-foreground"
				>
					{activeItem ? activeItem.label : totalLabel}
				</text>
			</svg>

			{#if activeItem}
				<div
					style={tooltipStyle}
					class="pointer-events-none absolute z-10 rounded-xl border border-border/80 bg-popover px-3 py-2 text-xs whitespace-nowrap shadow-sm"
				>
					<p
						class="mb-0.5 flex items-center gap-1.5 font-semibold text-foreground"
					>
						<span
							class="size-2 shrink-0 rounded-full"
							style:background={activeItem.color}
						></span>
						{activeItem.label}
					</p>
					<p class="text-muted-foreground tabular-nums">
						<span class="font-semibold text-foreground"
							>{activeItem.value}</span
						>
						({activeItem.pct}%)
					</p>
					{#if activeItem.hint}
						<p class="text-muted-foreground mt-0.5 text-xs">
							{activeItem.hint}
						</p>
					{/if}
				</div>
			{/if}
		</div>

		<ul class="flex w-full min-w-0 flex-1 flex-col gap-2">
			{#each donut.items as item (item.label)}
				<li>
					<button
						type="button"
						onpointerenter={() => (hoveredIndex = item.index)}
						onpointerleave={() => (hoveredIndex = null)}
						onfocus={() => (hoveredIndex = item.index)}
						onblur={() => (hoveredIndex = null)}
						class={[
							'hover:bg-secondary/70 flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors',
							hoveredIndex !== null &&
								hoveredIndex !== item.index &&
								'opacity-50',
						]}
					>
						<span class="flex min-w-0 items-center gap-2">
							<span
								class="size-2.5 shrink-0 rounded-full"
								style:background={item.color}
							></span>
							<span class="truncate font-medium text-foreground">
								{item.label}
							</span>
						</span>
						<span class="shrink-0 tabular-nums">
							<span class="font-semibold text-foreground">{item.value}</span>
							<span class="text-muted-foreground ml-1">({item.pct}%)</span>
						</span>
					</button>
				</li>
			{/each}
		</ul>
	</div>
{/if}
