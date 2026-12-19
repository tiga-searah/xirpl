import { MODULE_HEX } from '#lib/constants/habit-admin.ts';
import { MODULES } from '#lib/constants/habit-data.ts';
import type { ModuleKey } from '#lib/types/habit.ts';

export const BUCKET_HEX = [
  '#f43f5e',
  '#f59e0b',
  '#facc15',
  '#a3e635',
  '#10b981',
] as const;

export interface ModuleProgressItem {
  key: ModuleKey;
  label: string;
  value: number;
  collected: number;
  target: number;
  pct: number;
  fill: string;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Shared module completion calculation for radar, bar charts, member table,
 * and member detail breakdowns.
 */
export function computeModuleProgress(
  stats: Record<ModuleKey, number>,
  totals?: Record<ModuleKey, number>,
  days = 1,
  multiplier = 1,
): ModuleProgressItem[] {
  const effectiveDays = Math.max(1, days);
  const effectiveMultiplier = Math.max(1, multiplier);

  return MODULES.map((m) => {
    const maxPerDay = m.max || 25;
    const target = effectiveDays * effectiveMultiplier * maxPerDay;
    const collected =
      totals?.[m.key] !== undefined
        ? totals[m.key]
        : Math.round((stats[m.key] ?? 0) * effectiveDays * effectiveMultiplier);
    const pct =
      target > 0 ? Math.min(100, Math.round((collected / target) * 100)) : 0;
    return {
      key: m.key,
      label: m.label,
      value: Math.min(100, Math.max(0, pct)),
      collected,
      target,
      pct,
      fill: MODULE_HEX[m.key],
    };
  });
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

const RADAR_RING_RATIOS = [0.25, 0.5, 0.75, 1] as const;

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
    Math.max(28, (Math.min(safeWidth, safeHeight) / 2) * 0.72),
  );
  const count = items.length;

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
    const labelRadius = outerRadius + 14;
    const textAnchor: RadarAxisPoint['textAnchor'] =
      Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end';
    const dominantBaseline: RadarAxisPoint['dominantBaseline'] =
      Math.abs(sin) < 0.2 ? 'central' : sin > 0 ? 'hanging' : 'auto';
    const valRadius = (item.value / 100) * outerRadius;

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

export function findNearestRadarAxis(
  layout: Pick<RadarLayout, 'cx' | 'cy' | 'outerRadius' | 'axes'>,
  localX: number,
  localY: number,
): number | null {
  if (layout.axes.length === 0) return null;
  const dx = localX - layout.cx;
  const dy = localY - layout.cy;
  const dist = Math.hypot(dx, dy);
  if (dist > layout.outerRadius + 36) return null;

  let bestIndex = 0;
  let bestDist = Infinity;
  for (const axis of layout.axes) {
    const d = Math.hypot(localX - axis.vx, localY - axis.vy);
    const axisMidX = (layout.cx + axis.x2) / 2;
    const axisMidY = (layout.cy + axis.y2) / 2;
    const dAxis = Math.min(d, Math.hypot(localX - axisMidX, localY - axisMidY));
    if (dAxis < bestDist) {
      bestDist = dAxis;
      bestIndex = axis.index;
    }
  }
  return bestIndex;
}

export function computeNiceTicks(
  maxValue: number,
  allowDecimals = false,
  targetCount = 5,
): number[] {
  if (maxValue <= 0) {
    return [0, 1, 2, 3, 4];
  }

  const rawStep = maxValue / Math.max(1, targetCount - 1);
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;

  const factors =
    !allowDecimals && magnitude === 1 ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10];
  const niceFactor = factors.find((f) => normalized <= f) ?? 10;
  const step = allowDecimals
    ? niceFactor * magnitude
    : Math.max(1, Math.ceil(niceFactor * magnitude));

  const top = Math.ceil(maxValue / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= top + step * 1e-6; v += step) {
    ticks.push(round2(v));
  }
  return ticks;
}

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
    top: options.marginTop ?? 8,
    right: options.marginRight ?? 8,
    bottom: options.marginBottom ?? 22,
    left: options.marginLeft ?? 36,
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
  const barWidth = round2(Math.min(56, Math.max(8, bandWidth * 0.62)));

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
