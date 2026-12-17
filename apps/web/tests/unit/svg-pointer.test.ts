import { describe, expect, it } from 'bun:test';
import { clientToSvgPoint } from '#lib/components/shared/svg-pointer.ts';

describe('clientToSvgPoint', () => {
  it('maps unscaled client coordinates relative to rect origin', () => {
    const pt = clientToSvgPoint(
      140,
      90,
      { left: 40, top: 30, width: 320, height: 220 },
      320,
      220,
    );
    expect(pt).toEqual({ x: 100, y: 60 });
  });

  it('scales coordinates when CSS dimensions differ from SVG viewBox', () => {
    const pt = clientToSvgPoint(
      120,
      85,
      { left: 40, top: 30, width: 160, height: 110 },
      320,
      220,
    );
    expect(pt).toEqual({ x: 160, y: 110 });
  });

  it('guards against zero rect dimensions without producing NaN or Infinity', () => {
    const pt = clientToSvgPoint(
      50,
      40,
      { left: 10, top: 10, width: 0, height: 0 },
      320,
      220,
    );
    expect(pt).toEqual({ x: 40 * 320, y: 30 * 220 });
    expect(Number.isFinite(pt.x)).toBe(true);
    expect(Number.isFinite(pt.y)).toBe(true);
  });
});
