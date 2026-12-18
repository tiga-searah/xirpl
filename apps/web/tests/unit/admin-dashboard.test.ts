import { describe, expect, it } from 'bun:test';
import type { Member, MemberRow } from '#lib/constants/habit-admin.ts';
import { levelsByDay, scoreLevel } from '#lib/constants/habit-data.ts';
import {
  buildMemberUrl,
  filterAndSortMemberRows,
  findMemberByNis,
  isMonthFinished,
  scoreBarClass,
  setMonthIndex,
  stepMonthDate,
} from '#lib/features/admin/admin-utils.ts';
import {
  BUCKET_HEX,
  computeBarChartLayout,
  computeModuleProgress,
  computeNiceTicks,
  computeRadarLayout,
  findBarIndexAtX,
  findNearestRadarAxis,
  topRoundedBarPath,
} from '#lib/features/admin/charts/chart-utils.ts';

function makeMember(
  id: string,
  name: string,
  nis: number,
  role: Member['role'] = 'member',
): Member {
  return {
    id,
    name,
    nis,
    role,
    avatar_url: null,
  };
}

function makeRow(
  member: Member,
  overrides: Partial<Omit<MemberRow, 'member'>> = {},
): MemberRow {
  return {
    member,
    score: 80,
    totalScore: 800,
    modules: { ibadah: 16, hadir: 24, olahraga: 20, belajar: 20 },
    late: 0,
    absent: 0,
    present: 10,
    ...overrides,
  };
}

describe('admin chart calculations and geometry', () => {
  it('computes module progress with totals override and exact module colors', () => {
    const progress = computeModuleProgress(
      { ibadah: 10, hadir: 15, olahraga: 25, belajar: 20 },
      { ibadah: 180, hadir: 270, olahraga: 250, belajar: 150 },
      10,
      1,
    );

    expect(progress.map((p) => p.key)).toEqual([
      'ibadah',
      'hadir',
      'olahraga',
      'belajar',
    ]);
    expect(progress.map((p) => p.fill)).toEqual([
      '#8b5cf6',
      '#0ea5e9',
      '#10b981',
      '#f59e0b',
    ]);
    expect(progress[0]).toMatchObject({
      label: 'Ibadah',
      collected: 180,
      target: 200,
      pct: 90,
      value: 90,
    });
    expect(progress[1]).toMatchObject({
      label: 'Kehadiran',
      collected: 270,
      target: 300,
      pct: 90,
      value: 90,
    });
    expect(progress[2]).toMatchObject({
      label: 'Olahraga',
      collected: 250,
      target: 250,
      pct: 100,
      value: 100,
    });
    expect(progress[3]).toMatchObject({
      label: 'Belajar',
      collected: 150,
      target: 250,
      pct: 60,
      value: 60,
    });
  });

  it('falls back to averages and clamps radar percentage to 0..100', () => {
    const progress = computeModuleProgress(
      { ibadah: 25, hadir: 0, olahraga: 12.5, belajar: 25 },
      undefined,
      4,
      2,
    );

    expect(progress[0]!.target).toBe(160);
    expect(progress[0]!.collected).toBe(200);
    expect(progress[0]!.pct).toBe(125);
    expect(progress[0]!.value).toBe(100);
    expect(progress[1]!.value).toBe(0);
  });

  it('builds 4-axis radar geometry and detects nearest hovered axis', () => {
    const items = computeModuleProgress(
      { ibadah: 20, hadir: 15, olahraga: 25, belajar: 0 },
      undefined,
      1,
      1,
    );
    const layout = computeRadarLayout(items, 320, 220);

    expect(layout.rings).toHaveLength(4);
    expect(layout.axes).toHaveLength(4);
    expect(layout.polygonPoints.split(' ')).toHaveLength(4);

    // First axis (Ibadah) sits directly at top (x === cx, y < cy)
    const topAxis = layout.axes[0]!;
    expect(topAxis.x2).toBeCloseTo(layout.cx, 1);
    expect(topAxis.y2).toBeLessThan(layout.cy);

    // Second axis (Kehadiran) sits to the right (x > cx, y === cy)
    const rightAxis = layout.axes[1]!;
    expect(rightAxis.x2).toBeGreaterThan(layout.cx);
    expect(rightAxis.y2).toBeCloseTo(layout.cy, 1);

    expect(findNearestRadarAxis(layout, topAxis.vx, topAxis.vy)).toBe(0);
    expect(findNearestRadarAxis(layout, rightAxis.vx, rightAxis.vy)).toBe(1);
    expect(findNearestRadarAxis(layout, 999, 999)).toBeNull();
  });

  it('computes nice integer Y ticks and bar chart paths for distribution and module bars', () => {
    expect(computeNiceTicks(0, false)).toEqual([0, 1, 2, 3, 4]);
    expect(computeNiceTicks(3, false)).toEqual([0, 1, 2, 3]);
    expect(computeNiceTicks(23, false)).toEqual([0, 10, 20, 30]);

    expect(topRoundedBarPath(10, 20, 30, 0, 6)).toBe('');
    const rounded = topRoundedBarPath(10, 20, 30, 80, 6);
    expect(rounded.startsWith('M 10 100')).toBe(true);
    expect(rounded).toContain(' Q ');
    expect(rounded.endsWith(' Z')).toBe(true);

    const layout = computeBarChartLayout(
      [
        { label: '0–20', value: 2, color: BUCKET_HEX[0] },
        { label: '21–40', value: 0, color: BUCKET_HEX[1] },
        { label: '81–100', value: 18, color: BUCKET_HEX[4] },
      ],
      360,
      220,
      { marginLeft: 26, allowDecimals: false },
    );

    expect(layout.bars).toHaveLength(3);
    expect(layout.bars[1]!.height).toBe(0);
    expect(layout.bars[1]!.path).toBe('');
    expect(layout.bars[2]!.height).toBeGreaterThan(layout.bars[0]!.height);
    expect(findBarIndexAtX(layout.bars, layout.bars[0]!.centerX)).toBe(0);
    expect(findBarIndexAtX(layout.bars, layout.bars[2]!.centerX)).toBe(2);
    expect(findBarIndexAtX(layout.bars, 0)).toBeNull();
  });
});

describe('admin member filtering, sorting, URL state, and heatmap levels', () => {
  const ali = makeMember('u1', 'Ali Ahmad', 1024);
  const budi = makeMember('u2', 'Budi Santoso', 1025);
  const citra = makeMember('u3', 'Citra Dewi', 1026);
  const rows: MemberRow[] = [
    makeRow(budi, { score: 65, late: 4, absent: 1 }),
    makeRow(ali, { score: 92, late: 1, absent: 0 }),
    makeRow(citra, { score: 45, late: 2, absent: 5 }),
  ];

  it('filters by name or NIS without mutating source rows', () => {
    expect(
      filterAndSortMemberRows(rows, '  budi ', 'score').map(
        (r) => r.member.nis,
      ),
    ).toEqual([1025]);
    expect(
      filterAndSortMemberRows(rows, '1026', 'score').map((r) => r.member.id),
    ).toEqual(['u3']);
    expect(rows[0]!.member.id).toBe('u2');
  });

  it('sorts by score, name, late, and absent', () => {
    expect(
      filterAndSortMemberRows(rows, '', 'score').map((r) => r.member.id),
    ).toEqual(['u1', 'u2', 'u3']);
    expect(
      filterAndSortMemberRows(rows, '', 'name').map((r) => r.member.id),
    ).toEqual(['u1', 'u2', 'u3']);
    expect(
      filterAndSortMemberRows(rows, '', 'late').map((r) => r.member.id),
    ).toEqual(['u2', 'u3', 'u1']);
    expect(
      filterAndSortMemberRows(rows, '', 'absent').map((r) => r.member.id),
    ).toEqual(['u3', 'u2', 'u1']);
  });

  it('maps score bar thresholds and member URL/month helpers', () => {
    expect(scoreBarClass(81)).toBe('bg-emerald-500');
    expect(scoreBarClass(80)).toBe('bg-lime-400');
    expect(scoreBarClass(61)).toBe('bg-lime-400');
    expect(scoreBarClass(55)).toBe('bg-yellow-400');
    expect(scoreBarClass(25)).toBe('bg-amber-500');
    expect(scoreBarClass(20)).toBe('bg-rose-500');

    expect(findMemberByNis([ali, budi], '1025')?.id).toBe('u2');
    expect(findMemberByNis([ali, budi], '9999')).toBeNull();
    expect(findMemberByNis(null, '1025')).toBeNull();

    expect(buildMemberUrl('/admin/habit', 1025)).toBe(
      '/admin/habit?member=1025',
    );

    const jan = new Date(2026, 0, 1);
    expect(stepMonthDate(jan, -1).getFullYear()).toBe(2025);
    expect(stepMonthDate(jan, -1).getMonth()).toBe(11);
    expect(setMonthIndex(jan, 6).getMonth()).toBe(6);

    const now = new Date(2026, 11, 18);
    expect(isMonthFinished(new Date(2026, 10, 1), now)).toBe(true);
    expect(isMonthFinished(new Date(2025, 11, 1), now)).toBe(true);
    expect(isMonthFinished(new Date(2026, 11, 1), now)).toBe(false);
    expect(isMonthFinished(new Date(2027, 0, 1), now)).toBe(false);
  });

  it('computes heatmap levels 0..4 for member calendar days', () => {
    expect(scoreLevel(0)).toBe(0);
    expect(scoreLevel(25)).toBe(1);
    expect(scoreLevel(50)).toBe(2);
    expect(scoreLevel(75)).toBe(3);
    expect(scoreLevel(100)).toBe(4);

    const levels = levelsByDay([
      { date: '2026-04-01', score: 0 },
      { date: '2026-04-02', score: 25 },
      { date: '2026-04-03', score: 50 },
      { date: '2026-04-04', score: 75 },
      { date: '2026-04-05', score: 100 },
    ]);
    expect(levels.get(1)).toBe(0);
    expect(levels.get(2)).toBe(1);
    expect(levels.get(3)).toBe(2);
    expect(levels.get(4)).toBe(3);
    expect(levels.get(5)).toBe(4);
    expect(levels.has(6)).toBe(false);
  });
});
