import type { JournalSummaryModules } from '../types.js';

export const DEFAULT_MODULE_MAX_SCORES: JournalSummaryModules = {
	checkin: 30,
	worship: 20,
	exercise: 25,
	study: 25,
};

export interface ModuleMeta {
	key: keyof JournalSummaryModules;
	label: string;
	color: string;
}

export const MODULE_META: readonly ModuleMeta[] = [
	{
		key: 'worship',
		label: 'Ibadah',
		color: 'var(--chart-worship, oklch(0.62 0.2 293))',
	},
	{ key: 'checkin', label: 'Kehadiran', color: 'var(--brand)' },
	{ key: 'exercise', label: 'Olahraga', color: 'var(--success)' },
	{ key: 'study', label: 'Belajar', color: 'var(--warning)' },
] as const;

export const SCORE_BUCKETS = [
	'0-20',
	'21-40',
	'41-60',
	'61-80',
	'81-100',
] as const;

export const SCORE_BUCKET_COLORS: Record<
	(typeof SCORE_BUCKETS)[number],
	string
> = {
	'0-20': 'var(--danger)',
	'21-40': 'var(--streak)',
	'41-60': 'var(--warning)',
	'61-80': 'var(--chart-lime, oklch(0.768 0.233 130.85))',
	'81-100': 'var(--success)',
};

export interface ModuleProgressItem {
	key: keyof JournalSummaryModules;
	label: string;
	score: number;
	max: number;
	pct: number;
	color: string;
}

export interface RadarAxisPoint {
	index: number;
	item: ModuleProgressItem;
	x2: number;
	y2: number;
	labelX: number;
	labelY: number;
	textAnchor: 'start' | 'middle' | 'end';
	dominantBaseline: 'auto' | 'central' | 'hanging';
	vx: number;
	vy: number;
}

export interface RadarLayout {
	width: number;
	height: number;
	cx: number;
	cy: number;
	outerRadius: number;
	rings: string[];
	axes: RadarAxisPoint[];
	polygonPoints: string;
}

export interface BarInputItem {
	label: string;
	value: number;
	color: string;
}

export interface PlottedBar extends BarInputItem {
	index: number;
	x: number;
	y: number;
	width: number;
	height: number;
	path: string;
	hitX: number;
	hitWidth: number;
	centerX: number;
}

export interface BarChartLayout {
	width: number;
	height: number;
	plot: {
		left: number;
		top: number;
		right: number;
		bottom: number;
		width: number;
		height: number;
	};
	yTicks: { value: number; y: number }[];
	bars: PlottedBar[];
}

export interface DonutSegmentInput {
	label: string;
	value: number;
	color: string;
	hint?: string;
}

export interface PlottedDonutSegment extends DonutSegmentInput {
	index: number;
	pct: number;
	path: string;
	midX: number;
	midY: number;
}

const RADAR_RING_RATIOS = [0.25, 0.5, 0.75, 1] as const;

function round2(n: number) {
	return Math.round(n * 100) / 100;
}

/**
 * Normalizes module scores against max targets for bar and radar charts.
 */
export function computeModuleProgress(
	modules: JournalSummaryModules,
	maxScores: JournalSummaryModules = DEFAULT_MODULE_MAX_SCORES,
): ModuleProgressItem[] {
	return MODULE_META.map((meta) => {
		const rawMax = maxScores[meta.key];
		const max = Math.max(0, rawMax);
		const score = Math.max(0, round2(modules[meta.key] ?? 0));
		const pct = max > 0 ? Math.min(100, Math.round((score / max) * 100)) : 0;
		return {
			key: meta.key,
			label: meta.label,
			score,
			max,
			pct,
			color: meta.color,
		};
	});
}

/**
 * Computes evenly spaced axis ticks starting at zero.
 */
export function computeNiceTicks(
	maxValue: number,
	allowDecimals = false,
	targetCount = 5,
): number[] {
	if (maxValue <= 0) return [0, 1, 2, 3, 4];
	const roughStep = maxValue / Math.max(1, targetCount - 1);
	const magnitude = 10 ** Math.floor(Math.log10(roughStep));
	const residual = roughStep / magnitude;

	let niceResidual = 1;
	if (residual > 5) niceResidual = 10;
	else if (residual > 2) niceResidual = 5;
	else if (residual > 1) niceResidual = 2;

	let step = niceResidual * magnitude;
	if (!allowDecimals) {
		step = Math.max(1, Math.ceil(step));
	}

	const top = Math.ceil(maxValue / step) * step;
	const ticks: number[] = [];
	for (let v = 0; v <= top + step * 1e-6; v += step) {
		ticks.push(round2(v));
	}
	return ticks;
}

/**
 * Builds an SVG path for a vertical bar with rounded top corners only.
 */
export function topRoundedBarPath(
	x: number,
	y: number,
	width: number,
	height: number,
	radius = 6,
): string {
	if (width <= 0 || height <= 0) return '';
	const r = round2(Math.min(radius, width / 2, height));
	const x0 = round2(x);
	const y0 = round2(y);
	const x1 = round2(x + width);
	const y1 = round2(y + height);
	return `M ${x0} ${y1} L ${x0} ${round2(y0 + r)} Q ${x0} ${y0} ${round2(x0 + r)} ${y0} L ${round2(x1 - r)} ${y0} Q ${x1} ${y0} ${x1} ${round2(y0 + r)} L ${x1} ${y1} Z`;
}

/**
 * Computes responsive vertical bar chart geometry.
 */
export function computeBarChartLayout(
	items: readonly BarInputItem[],
	width: number,
	height: number,
	options: {
		marginLeft?: number;
		marginRight?: number;
		marginTop?: number;
		marginBottom?: number;
		allowDecimals?: boolean;
	} = {},
): BarChartLayout {
	const safeWidth = Math.max(160, width);
	const safeHeight = Math.max(100, height);
	const margin = {
		top: options.marginTop ?? 10,
		right: options.marginRight ?? 10,
		bottom: options.marginBottom ?? 24,
		left: options.marginLeft ?? 32,
	};

	const plotWidth = Math.max(10, safeWidth - margin.left - margin.right);
	const plotHeight = Math.max(10, safeHeight - margin.top - margin.bottom);
	const plot = {
		left: margin.left,
		top: margin.top,
		right: margin.left + plotWidth,
		bottom: margin.top + plotHeight,
		width: plotWidth,
		height: plotHeight,
	};

	const maxVal = items.reduce((m, it) => Math.max(m, it.value), 0);
	const tickValues = computeNiceTicks(maxVal, options.allowDecimals ?? false);
	const yMax = tickValues[tickValues.length - 1] || 1;

	const yTicks = tickValues.map((value) => ({
		value,
		y: round2(plot.bottom - (value / yMax) * plot.height),
	}));

	const count = Math.max(1, items.length);
	const bandWidth = plot.width / count;
	const barWidth = round2(Math.min(56, Math.max(10, bandWidth * 0.62)));

	const bars: PlottedBar[] = items.map((item, index) => {
		const clamped = Math.max(0, item.value);
		const barHeight = round2((clamped / yMax) * plot.height);
		const hitX = round2(plot.left + index * bandWidth);
		const x = round2(hitX + (bandWidth - barWidth) / 2);
		const y = round2(plot.bottom - barHeight);

		return {
			...item,
			index,
			x,
			y,
			width: barWidth,
			height: barHeight,
			path: topRoundedBarPath(x, y, barWidth, barHeight, 6),
			hitX,
			hitWidth: round2(bandWidth),
			centerX: round2(hitX + bandWidth / 2),
		};
	});

	return {
		width: safeWidth,
		height: safeHeight,
		plot,
		yTicks,
		bars,
	};
}

/**
 * Finds which bar band contains `localX`.
 */
export function findBarIndexAtX(
	bars: readonly Pick<PlottedBar, 'index' | 'hitX' | 'hitWidth'>[],
	localX: number,
): number | null {
	for (const bar of bars) {
		if (localX >= bar.hitX && localX <= bar.hitX + bar.hitWidth) {
			return bar.index;
		}
	}
	return null;
}

/**
 * Computes responsive polygon radar chart geometry.
 */
export function computeRadarLayout(
	items: readonly ModuleProgressItem[],
	width: number,
	height: number,
): RadarLayout {
	const safeWidth = Math.max(180, width);
	const safeHeight = Math.max(160, height);
	const cx = round2(safeWidth / 2);
	const cy = round2(safeHeight / 2);
	const outerRadius = round2(
		Math.max(28, (Math.min(safeWidth, safeHeight) / 2) * 0.68),
	);
	const count = Math.max(1, items.length);

	const angleAt = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / count;

	const rings = RADAR_RING_RATIOS.map((ratio) => {
		const r = outerRadius * ratio;
		return items
			.map((_, i) => {
				const a = angleAt(i);
				return `${round2(cx + r * Math.cos(a))},${round2(cy + r * Math.sin(a))}`;
			})
			.join(' ');
	});

	const axes: RadarAxisPoint[] = items.map((item, i) => {
		const a = angleAt(i);
		const cos = Math.cos(a);
		const sin = Math.sin(a);
		const labelRadius = outerRadius + 16;
		const textAnchor: RadarAxisPoint['textAnchor'] =
			Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end';
		const dominantBaseline: RadarAxisPoint['dominantBaseline'] =
			Math.abs(sin) < 0.2 ? 'central' : sin > 0 ? 'hanging' : 'auto';
		const valRadius = (item.pct / 100) * outerRadius;

		return {
			index: i,
			item,
			x2: round2(cx + outerRadius * cos),
			y2: round2(cy + outerRadius * sin),
			labelX: round2(cx + labelRadius * cos),
			labelY: round2(cy + labelRadius * sin),
			textAnchor,
			dominantBaseline,
			vx: round2(cx + valRadius * cos),
			vy: round2(cy + valRadius * sin),
		};
	});

	const polygonPoints = axes.map((a) => `${a.vx},${a.vy}`).join(' ');

	return {
		width: safeWidth,
		height: safeHeight,
		cx,
		cy,
		outerRadius,
		rings,
		axes,
		polygonPoints,
	};
}

/**
 * Finds the nearest radar axis to a pointer position inside the SVG.
 */
export function findNearestRadarAxis(
	layout: Pick<RadarLayout, 'cx' | 'cy' | 'outerRadius' | 'axes'>,
	localX: number,
	localY: number,
): number | null {
	if (layout.axes.length === 0) return null;
	const dist = Math.hypot(localX - layout.cx, localY - layout.cy);
	if (dist > layout.outerRadius + 40) return null;

	let bestIndex = 0;
	let bestDist = Infinity;
	for (const axis of layout.axes) {
		const dVertex = Math.hypot(localX - axis.vx, localY - axis.vy);
		const axisMidX = (layout.cx + axis.x2) / 2;
		const axisMidY = (layout.cy + axis.y2) / 2;
		const dAxis = Math.min(
			dVertex,
			Math.hypot(localX - axisMidX, localY - axisMidY),
		);
		if (dAxis < bestDist) {
			bestDist = dAxis;
			bestIndex = axis.index;
		}
	}
	return bestIndex;
}

function buildDonutArcPath(
	cx: number,
	cy: number,
	outerRadius: number,
	innerRadius: number,
	startAngle: number,
	endAngle: number,
): string {
	const sweep = Math.min(
		Math.PI * 2 - 0.0001,
		Math.max(0, endAngle - startAngle),
	);
	if (sweep <= 0) return '';
	const largeArc = sweep > Math.PI ? 1 : 0;
	const actualEnd = startAngle + sweep;

	const ox0 = round2(cx + outerRadius * Math.cos(startAngle));
	const oy0 = round2(cy + outerRadius * Math.sin(startAngle));
	const ox1 = round2(cx + outerRadius * Math.cos(actualEnd));
	const oy1 = round2(cy + outerRadius * Math.sin(actualEnd));

	const ix1 = round2(cx + innerRadius * Math.cos(actualEnd));
	const iy1 = round2(cy + innerRadius * Math.sin(actualEnd));
	const ix0 = round2(cx + innerRadius * Math.cos(startAngle));
	const iy0 = round2(cy + innerRadius * Math.sin(startAngle));

	return [
		`M ${ox0} ${oy0}`,
		`A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${ox1} ${oy1}`,
		`L ${ix1} ${iy1}`,
		`A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${ix0} ${iy0}`,
		'Z',
	].join(' ');
}

/**
 * Computes SVG arc paths and tooltip anchor midpoints for a donut chart.
 */
export function computeDonutSegments(
	segments: readonly DonutSegmentInput[],
	cx: number,
	cy: number,
	outerRadius: number,
	innerRadius: number,
): { total: number; items: PlottedDonutSegment[] } {
	const positive = segments.map((seg) => ({
		...seg,
		value: Math.max(0, seg.value),
	}));
	const total = positive.reduce((sum, seg) => sum + seg.value, 0);
	if (total <= 0) return { total: 0, items: [] };

	const nonZeroCount = positive.filter((seg) => seg.value > 0).length;
	const gapAngle = nonZeroCount > 1 ? 0.035 : 0;
	let cursor = -Math.PI / 2;

	const items: PlottedDonutSegment[] = positive.map((seg, index) => {
		const rawSweep = (seg.value / total) * Math.PI * 2;
		const start = cursor + (seg.value > 0 ? gapAngle / 2 : 0);
		const end = cursor + rawSweep - (seg.value > 0 ? gapAngle / 2 : 0);
		cursor += rawSweep;

		const midAngle = start + (end - start) / 2;
		const midRadius = (outerRadius + innerRadius) / 2;

		return {
			...seg,
			index,
			pct: Math.round((seg.value / total) * 100),
			path:
				seg.value > 0 && end > start
					? buildDonutArcPath(cx, cy, outerRadius, innerRadius, start, end)
					: '',
			midX: round2(cx + midRadius * Math.cos(midAngle)),
			midY: round2(cy + midRadius * Math.sin(midAngle)),
		};
	});

	return { total, items };
}
