import { describe, expect, it } from 'bun:test';
import {
  buildAreaPath,
  buildMonotoneLinePath,
  computeTrendLayout,
  findNearestPointIndex,
} from '#lib/components/shared/trend-area.ts';

describe('trend-area layout and monotone SVG math', () => {
  it('computes plot dimensions, y-ticks 0..100, and clamped point coordinates', () => {
    const layout = computeTrendLayout(
      [
        { day: 1, value: 0 },
        { day: 2, value: 50 },
        { day: 3, value: 100 },
        { day: 4, value: 120 }, // clamps to 100
      ],
      320,
      150,
    );

    expect(layout.yTicks.map((t) => t.value)).toEqual([0, 25, 50, 75, 100]);
    expect(layout.points).toHaveLength(4);
    expect(layout.points[0]!.x).toBe(layout.plot.left);
    expect(layout.points[0]!.y).toBe(layout.plot.bottom);
    expect(layout.points[2]!.y).toBe(layout.plot.top);
    expect(layout.points[3]!.y).toBe(layout.plot.top);
    expect(layout.points[3]!.x).toBe(layout.plot.right);
  });

  it('produces closed area path and monotonic bezier line path', () => {
    const layout = computeTrendLayout(
      [
        { day: 1, value: 20 },
        { day: 5, value: 80 },
        { day: 10, value: 40 },
        { day: 15, value: 90 },
      ],
      400,
      220,
    );

    expect(layout.linePath.startsWith('M ')).toBe(true);
    expect(layout.linePath).toContain(' C ');
    expect(layout.areaPath.startsWith(layout.linePath)).toBe(true);
    expect(layout.areaPath.endsWith(' Z')).toBe(true);

    // Control point y-values must stay within [plot.top, plot.bottom]
    const cubicMatches = [
      ...layout.linePath.matchAll(/C ([^,]+), ([^,]+), ([\d.]+) ([\d.]+)/g),
    ];
    expect(cubicMatches.length).toBe(3);
    for (const match of cubicMatches) {
      const cp1Coords = match[1]!.trim().split(/\s+/);
      const cp2Coords = match[2]!.trim().split(/\s+/);
      const cp1y = Number(cp1Coords[1]);
      const cp2y = Number(cp2Coords[1]);
      expect(cp1y).toBeGreaterThanOrEqual(layout.plot.top);
      expect(cp1y).toBeLessThanOrEqual(layout.plot.bottom);
      expect(cp2y).toBeGreaterThanOrEqual(layout.plot.top);
      expect(cp2y).toBeLessThanOrEqual(layout.plot.bottom);
    }
  });

  it('handles edge cases for monotone path and nearest point lookup', () => {
    expect(buildMonotoneLinePath([], 8, 128)).toBe('');
    expect(buildMonotoneLinePath([{ x: 10, y: 20 }], 8, 128)).toBe('M 10 20');
    expect(buildAreaPath('', [], 128)).toBe('');

    const pts = [{ x: 28 }, { x: 120 }, { x: 212 }, { x: 304 }];
    expect(findNearestPointIndex([], 50)).toBeNull();
    expect(findNearestPointIndex(pts, 10)).toBe(0);
    expect(findNearestPointIndex(pts, 110)).toBe(1);
    expect(findNearestPointIndex(pts, 250)).toBe(2);
    expect(findNearestPointIndex(pts, 350)).toBe(3);
  });
});
