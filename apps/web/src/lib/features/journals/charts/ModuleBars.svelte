<script lang="ts">
	import { clientToSvgPoint } from '#lib/components/shared/svg-pointer.js';
	import type { JournalSummaryModules } from '../types.js';
	import {
		computeBarChartLayout,
		computeModuleProgress,
		DEFAULT_MODULE_MAX_SCORES,
		findBarIndexAtX,
	} from './chart-utils.js';

	let {
		modules,
		maxModules = DEFAULT_MODULE_MAX_SCORES,
		height = 220,
	}: {
		modules: JournalSummaryModules;
		maxModules?: JournalSummaryModules;
		height?: number;
	} = $props();

	let containerWidth = $state(0);
	let hoveredIndex = $state<number | null>(null);

	let progress = $derived(computeModuleProgress(modules, maxModules));
	let hasData = $derived(
		progress.some((item) => item.score > 0 || item.max > 0),
	);

	let layout = $derived(
		computeBarChartLayout(
			progress.map((item) => ({
				label: item.label,
				value: item.score,
				color: item.color,
			})),
			containerWidth || 320,
			height,
			{ marginLeft: 44, allowDecimals: false },
		),
	);

	let activeBar = $derived(
		hoveredIndex !== null ? (layout.bars[hoveredIndex] ?? null) : null,
	);
	let activeItem = $derived(
		hoveredIndex !== null ? (progress[hoveredIndex] ?? null) : null,
	);

	let tooltipStyle = $derived.by(() => {
		if (!activeBar) return '';
		const tooltipWidth = Math.min(184, Math.max(120, layout.width - 16));
		const alignRight = activeBar.centerX > layout.width * 0.6;
		const top = Math.max(4, Math.min(activeBar.y - 12, layout.height - 56));
		if (alignRight) {
			const maxRight = Math.max(8, layout.width - tooltipWidth - 8);
			const right = Math.min(
				maxRight,
				Math.max(8, layout.width - activeBar.centerX + 12),
			);
			return `top: ${top}px; right: ${right}px; max-width: ${tooltipWidth}px;`;
		}
		const maxLeft = Math.max(8, layout.width - tooltipWidth - 8);
		const left = Math.min(maxLeft, Math.max(8, activeBar.centerX + 12));
		return `top: ${top}px; left: ${left}px; max-width: ${tooltipWidth}px;`;
	});

	function updateHover(clientX: number, target: SVGSVGElement) {
		const { x } = clientToSvgPoint(
			clientX,
			0,
			target.getBoundingClientRect(),
			layout.width,
			layout.height,
		);
		hoveredIndex = findBarIndexAtX(layout.bars, x);
	}

	function handlePointerMove(
		e: PointerEvent & { currentTarget: SVGSVGElement },
	) {
		updateHover(e.clientX, e.currentTarget);
	}

	function handlePointerLeave() {
		hoveredIndex = null;
	}
</script>

{#if !hasData}
	<p
		style:height={`${height}px`}
		class="flex items-center justify-center rounded-xl bg-muted/30 text-sm text-muted-foreground"
	>
		Belum ada data poin per modul
	</p>
{:else}
	<div
		bind:clientWidth={containerWidth}
		style:height={`${height}px`}
		class="relative w-full select-none"
	>
		<svg
			width="100%"
			{height}
			viewBox={`0 0 ${layout.width} ${layout.height}`}
			class="overflow-visible"
			role="img"
			aria-label="Grafik total poin per modul"
			onpointermove={handlePointerMove}
			onpointerdown={handlePointerMove}
			onpointerleave={handlePointerLeave}
		>
			{#each layout.yTicks as tick (tick.value)}
				<line
					x1={layout.plot.left}
					x2={layout.plot.right}
					y1={tick.y}
					y2={tick.y}
					stroke-dasharray="3 3"
					class="stroke-border"
				/>
				<text
					x={layout.plot.left - 6}
					y={tick.y + 3.5}
					text-anchor="end"
					font-size="11"
					fill="currentColor"
					class="text-muted-foreground tabular-nums"
				>
					{tick.value}
				</text>
			{/each}

			{#each layout.bars as bar (bar.label)}
				{#if bar.path}
					<path
						d={bar.path}
						fill={bar.color}
						opacity={hoveredIndex === null || hoveredIndex === bar.index
							? 1
							: 0.45}
						class="transition-opacity duration-150"
					/>
				{/if}
				<text
					x={bar.centerX}
					y={layout.plot.bottom + 16}
					text-anchor="middle"
					font-size="11"
					fill="currentColor"
					class="text-muted-foreground"
				>
					{bar.label}
				</text>
			{/each}
		</svg>

		{#if activeBar && activeItem}
			<div
				style={tooltipStyle}
				class="pointer-events-none absolute z-10 rounded-xl border border-border/80 bg-popover px-3 py-2 text-xs shadow-sm"
			>
				<p class="mb-1 font-semibold text-foreground">
					{activeItem.label}
				</p>
				<p class="text-muted-foreground flex items-center gap-1.5">
					<span
						class="size-2 shrink-0 rounded-full"
						style:background={activeItem.color}
					></span>
					Total poin:
					<span class="font-semibold text-foreground tabular-nums">
						{activeItem.score} / {activeItem.max} poin ({activeItem.pct}%)
					</span>
				</p>
			</div>
		{/if}
	</div>
{/if}
