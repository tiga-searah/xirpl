<script lang="ts">
	import { clientToSvgPoint } from '#lib/components/shared/svg-pointer.js';
	import {
		buildAreaPath,
		buildMonotoneLinePath,
		findNearestPointIndex,
		type PlottedPoint,
	} from '#lib/components/shared/trend-area.js';
	import { formatRupiah, formatWibShortDate } from '#lib/utils/format.js';

	export interface BalancePoint {
		date: string;
		value: number;
	}

	let {
		points,
		height = 96,
		variant = 'blue',
		interactive = true,
	}: {
		points: BalancePoint[];
		height?: number;
		variant?: 'blue' | 'success' | 'danger';
		interactive?: boolean;
	} = $props();

	const uid = $props.id();
	const gradId = $derived(`${uid}-area-fill`);

	const strokeClass = $derived(
		variant === 'success'
			? 'stroke-success-ink/65'
			: variant === 'danger'
				? 'stroke-danger-ink/65'
				: 'stroke-blue-600/80 dark:stroke-sky-200',
	);
	const areaClass = $derived(
		variant === 'success'
			? 'text-success-ink'
			: variant === 'danger'
				? 'text-danger-ink'
				: 'text-blue-500 dark:text-sky-300',
	);
	const dotClass = $derived(
		variant === 'success'
			? 'fill-success-ink stroke-background'
			: variant === 'danger'
				? 'fill-danger-ink stroke-background'
				: 'fill-blue-600 stroke-white dark:fill-sky-300 dark:stroke-slate-900',
	);

	let containerWidth = $state(0);
	let hoveredIndex = $state<number | null>(null);

	let layout = $derived.by(() => {
		if (points.length < 2) return null;
		const width = Math.max(180, containerWidth || 360);
		const safeHeight = Math.max(24, height);
		const padTop = interactive ? 6 : 3;
		const padBottom = interactive ? 4 : 2;
		const padX = 0;
		const plotW = Math.max(10, width - padX * 2);
		const plotH = Math.max(10, safeHeight - padTop - padBottom);

		const values = points.map((p) => p.value);
		const minVal = Math.min(...values);
		const maxVal = Math.max(...values);
		const span = maxVal - minVal || Math.max(1000, Math.abs(maxVal) * 0.1);
		const yLow = minVal - span * 0.12;
		const yHigh = maxVal + span * 0.12;
		const yRange = yHigh - yLow || 1;

		const plotted: (PlottedPoint & { date: string })[] = points.map(
			(pt, i) => ({
				x: Math.round((padX + (i / (points.length - 1)) * plotW) * 100) / 100,
				y:
					Math.round(
						(padTop + (1 - (pt.value - yLow) / yRange) * plotH) * 100,
					) / 100,
				day: i,
				value: pt.value,
				date: pt.date,
			}),
		);

		const linePath = buildMonotoneLinePath(plotted, padTop, padTop + plotH);
		const areaPath = buildAreaPath(linePath, plotted, safeHeight);

		return {
			width,
			height: safeHeight,
			plotted,
			linePath,
			areaPath,
		};
	});

	let activePoint = $derived(
		layout && hoveredIndex !== null
			? (layout.plotted[hoveredIndex] ?? null)
			: null,
	);

	let tooltipStyle = $derived.by(() => {
		if (!layout || !activePoint) return '';
		const pct = (activePoint.x / layout.width) * 100;
		const clampedPct = Math.min(82, Math.max(18, pct));
		const top = Math.max(0, activePoint.y - 44);
		return `left: ${clampedPct}%; top: ${top}px; transform: translateX(-50%);`;
	});

	function updateHover(clientX: number, target: SVGSVGElement) {
		if (!layout) return;
		const { x } = clientToSvgPoint(
			clientX,
			0,
			target.getBoundingClientRect(),
			layout.width,
			layout.height,
		);
		hoveredIndex = findNearestPointIndex(layout.plotted, x);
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

{#if layout}
	<div
		bind:clientWidth={containerWidth}
		style:height={`${layout.height}px`}
		class="relative w-full select-none"
	>
		<svg
			width="100%"
			height={layout.height}
			viewBox={`0 0 ${layout.width} ${layout.height}`}
			class="overflow-visible"
			role="img"
			aria-label="Grafik perubahan saldo kas"
			onpointermove={interactive ? handlePointerMove : undefined}
			onpointerdown={interactive ? handlePointerMove : undefined}
			onpointerleave={interactive ? handlePointerLeave : undefined}
		>
			<defs>
				<linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
					<stop
						offset="0%"
						stop-color="currentColor"
						stop-opacity={interactive ? 0.22 : 0.16}
					/>
					<stop offset="100%" stop-color="currentColor" stop-opacity="0.02" />
				</linearGradient>
			</defs>

			<path d={layout.areaPath} class={areaClass} fill={`url(#${gradId})`} />
			<path
				d={layout.linePath}
				fill="none"
				class={strokeClass}
				stroke-width={interactive ? 2.25 : 1.75}
				stroke-linecap="round"
				stroke-linejoin="round"
			/>

			{#if interactive && activePoint}
				<circle
					cx={activePoint.x}
					cy={activePoint.y}
					r="5.5"
					class={dotClass}
					stroke-width="2.5"
				/>
			{/if}

			{#if interactive}
				<rect
					x="0"
					y="0"
					width={layout.width}
					height={layout.height}
					fill="transparent"
					class="cursor-crosshair"
				/>
			{/if}
		</svg>

		{#if interactive && activePoint}
			<div
				style={tooltipStyle}
				class="pointer-events-none absolute z-10 flex items-center gap-1.5 rounded-full bg-slate-900 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-white shadow-md tabular-nums dark:bg-white dark:text-slate-900"
			>
				<span>{formatRupiah(activePoint.value)}</span>
				<span class="font-normal opacity-75">
					· {formatWibShortDate(activePoint.date)}
				</span>
			</div>
		{/if}
	</div>
{/if}
