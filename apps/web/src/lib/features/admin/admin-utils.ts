import type { Member, MemberRow } from '#lib/constants/habit-admin.ts';

export type SortKey = 'score' | 'name' | 'late' | 'absent';

export const SORTS: readonly { key: SortKey; label: string }[] = [
  { key: 'score', label: 'Rata-rata tertinggi' },
  { key: 'name', label: 'Nama A–Z' },
  { key: 'late', label: 'Paling sering telat' },
  { key: 'absent', label: 'Paling sering absen' },
];

export function filterAndSortMemberRows(
  rows: readonly MemberRow[],
  query: string,
  sort: SortKey,
): MemberRow[] {
  const q = query.trim().toLowerCase();
  const list = q
    ? rows.filter(
        (r) =>
          r.member.name.toLowerCase().includes(q) ||
          String(r.member.nis).includes(q),
      )
    : [...rows];

  return list.sort((a, b) => {
    switch (sort) {
      case 'name':
        return a.member.name.localeCompare(b.member.name);
      case 'late':
        return b.late - a.late;
      case 'absent':
        return b.absent - a.absent;
      default:
        return b.score - a.score;
    }
  });
}

export function scoreBarClass(v: number): string {
  if (v > 80) return 'bg-emerald-500';
  if (v > 60) return 'bg-lime-400';
  if (v > 40) return 'bg-yellow-400';
  if (v > 20) return 'bg-amber-500';
  return 'bg-rose-500';
}

export function findMemberByNis(
  members: readonly Member[] | null | undefined,
  nisParam: string | null | undefined,
): Member | null {
  if (!members || !nisParam) return null;
  return members.find((mb) => String(mb.nis) === nisParam) ?? null;
}

export function buildMemberUrl(pathname: string, nis: number): string {
  return `${pathname}?member=${encodeURIComponent(String(nis))}`;
}

export function stepMonthDate(month: Date, delta: number): Date {
  return new Date(month.getFullYear(), month.getMonth() + delta, 1);
}

export function setMonthIndex(month: Date, monthIndex: number): Date {
  return new Date(month.getFullYear(), monthIndex, 1);
}

/** Whether `month` is strictly before the current calendar month. */
export function isMonthFinished(month: Date, now: Date = new Date()): boolean {
  return (
    month.getFullYear() < now.getFullYear() ||
    (month.getFullYear() === now.getFullYear() &&
      month.getMonth() < now.getMonth())
  );
}
