import { describe, expect, it } from 'vitest';
import { DAY_THEME_INIT_SCRIPT, getDayTheme } from '#lib/day-theme.ts';

describe('day-theme', () => {
  it('returns green on Tuesdays (excluding Nov 25)', () => {
    // 2026-04-14 is a Tuesday
    expect(getDayTheme(new Date(2026, 3, 14))).toBe('green');
  });

  it('returns yellow on Fridays', () => {
    // 2026-04-17 is a Friday
    expect(getDayTheme(new Date(2026, 3, 17))).toBe('yellow');
  });

  it('returns yellow on November 25 even when it falls on a Tuesday', () => {
    // 2025-11-25 is a Tuesday (Teacher's Day / Hari Guru)
    expect(getDayTheme(new Date(2025, 10, 25))).toBe('yellow');
    // 2026-11-25 is a Wednesday
    expect(getDayTheme(new Date(2026, 10, 25))).toBe('yellow');
  });

  it('returns default on other weekdays and weekends', () => {
    // Monday, Wednesday, Thursday, Saturday, Sunday
    expect(getDayTheme(new Date(2026, 3, 13))).toBe('default');
    expect(getDayTheme(new Date(2026, 3, 15))).toBe('default');
    expect(getDayTheme(new Date(2026, 3, 16))).toBe('default');
    expect(getDayTheme(new Date(2026, 3, 18))).toBe('default');
    expect(getDayTheme(new Date(2026, 3, 19))).toBe('default');
  });

  it('provides an inline init script matching the date rules', () => {
    expect(DAY_THEME_INIT_SCRIPT).toContain('dataset.dayTheme');
    expect(DAY_THEME_INIT_SCRIPT).toContain('m===10&&dt===25');
    expect(DAY_THEME_INIT_SCRIPT).toContain('day===2');
    expect(DAY_THEME_INIT_SCRIPT).toContain('day===5');
  });
});
