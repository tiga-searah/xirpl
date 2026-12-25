<script lang="ts">
	import { clientToSvgPoint } from '#lib/components/shared/svg-pointer.js';
	import type { JournalSummaryModules } from '../types.js';
	import {
		computeModuleProgress,
		computeRadarLayout,
		DEFAULT_MODULE_MAX_SCORES,
		findNearestRadarAxis,
	} from './chart-utils.js';

	let {
		modules,
		maxScores = DEFAULT_MODULE_MAX_SCORES,
		totalModules = undefined,
		maxTotalModules = undefined,
		height = 220,
	}: {
		modules: JournalSummaryModules;
		maxScores?: JournalSummaryModules;
		totalModules?: JournalSummaryModules;
		maxTotalModules?: JournalSummaryModules;
		height?: number;
	} = $props();

	let containerWidth = $state(0);
	let hoveredIndex = $state<number | null>(null);

	let items = $derived(
		computeModuleProgress(
			totalModules ?? modules,
			maxTotalModules ?? maxScores,
		),
	);

	let layout = $derived(
		computeRadarLayout(items, containerWidth || 320, height),
	);

	let activeAxis = $derived(
		hoveredIndex !== null ? (layout.axes[hoveredIndex] ?? null) : null,
	);

	let tooltipStyle = $derived.by(() => {
		if (!activeAxis) return '';
		const alignRight = activeAxis.vx > layout.width * 0.6;
		const top = Math.max(4, Math.min(activeAxis.vy - 12, layout.height - 56));
		if (alignRight) {
			const right = Math.max(8, layout.width - activeAxis.vx + 12);
			return `top: ${top}px; right: ${right}px;`;
		}
		const left = Math.min(layout.width - 170, activeAxis.vx + 12);
		return `top: ${top}px; left: ${Math.max(8, left)}px;`;
	});

	function updateHover(
		clientX: number,
		clientY: number,
		target: SVGSVGElement,
	) {
		const { x, y } = clientToSvgPoint(
			clientX,
			clientY,
			target.getBoundingClientRect(),
			layout.width,
			layout.height,
		);
		hoveredIndex = findNearestRadarAxis(layout, x, y);
	}

	function handlePointerMove(
		e: PointerEvent & { currentTarget: SVGSVGElement },
	) {
		updateHover(e.clientX, e.clientY, e.currentTarget);
	}

	function handlePointerLeave() {
		hoveredIndex = null;
	}
</script>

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
		aria-label="Grafik radar ketuntasan modul"
		onpointermove={handlePointerMove}
		onpointerdown={handlePointerMove}
		onpointerleave={handlePointerLeave}
	>
		{#each layout.rings as ringPoints, i (i)}
			<polygon points={ringPoints} fill="none" class="stroke-border" />
		{/each}

		{#each layout.axes as axis (axis.item.key)}
			<line
				x1={layout.cx}
				y1={layout.cy}
				x2={axis.x2}
				y2={axis.y2}
				class="stroke-border"
			/>
		{/each}

		<polygon
			points={layout.polygonPoints}
			stroke="var(--brand)"
			stroke-width="2"
			fill="var(--brand)"
			fill-opacity="0.28"
			stroke-linejoin="round"
		/>

		{#each layout.axes as axis (axis.item.key)}
			<circle
				cx={axis.vx}
				cy={axis.vy}
				r={activeAxis?.index === axis.index ? 5 : 3}
				fill={activeAxis?.index === axis.index
					? 'var(--brand)'
					: axis.item.color}
				stroke="var(--card)"
				stroke-width="1.5"
			/>
			<text
				x={axis.labelX}
				y={axis.labelY}
				text-anchor={axis.textAnchor}
				dominant-baseline={axis.dominantBaseline}
				font-size="11"
				fill="currentColor"
				class="text-muted-foreground"
			>
				{axis.item.label}
			</text>
		{/each}
	</svg>

	{#if activeAxis}
		<div
			style={tooltipStyle}
			class="pointer-events-none absolute z-10 rounded-xl border border-border/80 bg-popover px-3 py-2 text-xs whitespace-nowrap shadow-sm"
		>
			<p class="mb-1 font-semibold text-foreground">
				{activeAxis.item.label}
			</p>
			<p class="text-muted-foreground flex items-center gap-1.5">
				<span
					class="size-2 shrink-0 rounded-full"
					style:background={activeAxis.item.color}
				></span>
				Ketuntasan:
				<span class="font-semibold text-foreground tabular-nums">
					{activeAxis.item.score}/{activeAxis.item.max} poin ({activeAxis.item
						.pct}%)
				</span>
			</p>
		</div>
	{/if}
</div>
