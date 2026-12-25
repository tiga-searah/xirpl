export interface TrendPoint {
	day: number;
	value: number;
}

export interface PlottedPoint {
	x: number;
	y: number;
	day: number;
	value: number;
}

export interface TrendLayout {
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
	points: PlottedPoint[];
	yTicks: { value: number; y: number }[];
	xTicks: { day: number; x: number }[];
	linePath: string;
	areaPath: string;
}

const Y_TICK_VALUES = [0, 25, 50, 75, 100] as const;

const clamp = (v: number, min: number, max: number) =>
	Math.min(max, Math.max(min, v));

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Fritsch-Carlson monotone cubic spline path matching Recharts `type="monotone"`.
 * Guarantees the curve stays within `[plot.top, plot.bottom]` without overshoot.
 */
export function buildMonotoneLinePath(
	points: readonly Pick<PlottedPoint, 'x' | 'y'>[],
	yMin: number,
	yMax: number,
): string {
	const n = points.length;
	if (n === 0) return '';
	const first = points[0];
	if (!first) return '';
	if (n === 1) return `M ${round2(first.x)} ${round2(first.y)}`;

	const dx: number[] = [];
	const slopes: number[] = [];

	for (let i = 0; i < n - 1; i++) {
		const p0 = points[i];
		const p1 = points[i + 1];
		if (!p0 || !p1) continue;
		const deltaX = p1.x - p0.x;
		dx.push(deltaX);
		slopes.push(deltaX === 0 ? 0 : (p1.y - p0.y) / deltaX);
	}

	const tangents = new Array<number>(n).fill(0);
	tangents[0] = slopes[0] ?? 0;
	tangents[n - 1] = slopes[n - 2] ?? 0;

	for (let i = 1; i < n - 1; i++) {
		const s0 = slopes[i - 1] ?? 0;
		const s1 = slopes[i] ?? 0;
		if (s0 * s1 <= 0) {
			tangents[i] = 0;
		} else {
			const dx0 = dx[i - 1] ?? 0;
			const dx1 = dx[i] ?? 0;
			const common = dx0 + dx1;
			tangents[i] = (3 * common) / ((common + dx1) / s0 + (common + dx0) / s1);
		}
	}

	for (let i = 0; i < n - 1; i++) {
		const s = slopes[i] ?? 0;
		if (s === 0) {
			tangents[i] = 0;
			tangents[i + 1] = 0;
			continue;
		}
		const alpha = (tangents[i] ?? 0) / s;
		const beta = (tangents[i + 1] ?? 0) / s;
		const sq = alpha * alpha + beta * beta;
		if (sq > 9) {
			const tau = 3 / Math.sqrt(sq);
			tangents[i] = tau * alpha * s;
			tangents[i + 1] = tau * beta * s;
		}
	}

	const parts: string[] = [`M ${round2(first.x)} ${round2(first.y)}`];

	for (let i = 0; i < n - 1; i++) {
		const p0 = points[i];
		const p1 = points[i + 1];
		if (!p0 || !p1) continue;
		const segDx = (dx[i] ?? 0) / 3;
		const cp1x = round2(p0.x + segDx);
		const cp1y = round2(clamp(p0.y + (tangents[i] ?? 0) * segDx, yMin, yMax));
		const cp2x = round2(p1.x - segDx);
		const cp2y = round2(
			clamp(p1.y - (tangents[i + 1] ?? 0) * segDx, yMin, yMax),
		);
		parts.push(
			`C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${round2(p1.x)} ${round2(p1.y)}`,
		);
	}

	return parts.join(' ');
}

export function buildAreaPath(
	linePath: string,
	points: readonly Pick<PlottedPoint, 'x' | 'y'>[],
	baselineY: number,
): string {
	if (!linePath || points.length === 0) return '';
	const first = points[0];
	const last = points[points.length - 1];
	if (!first || !last) return '';
	return `${linePath} L ${round2(last.x)} ${round2(baselineY)} L ${round2(first.x)} ${round2(baselineY)} Z`;
}

export function computeTrendLayout(
	series: readonly TrendPoint[],
	width: number,
	height: number,
): TrendLayout {
	const safeWidth = Math.max(120, width);
	const safeHeight = Math.max(80, height);
	const margin = { top: 8, right: 8, bottom: 22, left: 28 };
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

	const count = series.length;
	const points: PlottedPoint[] = series.map((pt, index) => {
		const ratioX = count <= 1 ? 0 : index / (count - 1);
		const clampedVal = clamp(pt.value, 0, 100);
		const ratioY = clampedVal / 100;
		return {
			x: round2(plot.left + ratioX * plot.width),
			y: round2(plot.bottom - ratioY * plot.height),
			day: pt.day,
			value: pt.value,
		};
	});

	const yTicks = Y_TICK_VALUES.map((value) => ({
		value,
		y: round2(plot.bottom - (value / 100) * plot.height),
	}));

	const maxXTicks = Math.max(2, Math.floor(plot.width / 34));
	const step = Math.max(1, Math.ceil(points.length / maxXTicks));
	const xTicks = points
		.filter((_, idx) => idx % step === 0 || idx === points.length - 1)
		.map((pt) => ({ day: pt.day, x: pt.x }));

	const linePath = buildMonotoneLinePath(points, plot.top, plot.bottom);
	const areaPath = buildAreaPath(linePath, points, plot.bottom);

	return {
		width: safeWidth,
		height: safeHeight,
		plot,
		points,
		yTicks,
		xTicks,
		linePath,
		areaPath,
	};
}

export function findNearestPointIndex(
	points: readonly Pick<PlottedPoint, 'x'>[],
	x: number,
): number | null {
	const first = points[0];
	if (!first) return null;
	let bestIndex = 0;
	let bestDist = Math.abs(first.x - x);
	for (let i = 1; i < points.length; i++) {
		const point = points[i];
		if (!point) continue;
		const dist = Math.abs(point.x - x);
		if (dist < bestDist) {
			bestDist = dist;
			bestIndex = i;
		}
	}
	return bestIndex;
}
