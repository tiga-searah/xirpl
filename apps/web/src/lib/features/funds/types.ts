export interface KasStudent {
  id: string;
  nis: number | null;
  name: string;
  avatar_url: string | null;
  role: string;
}

export interface KasPayment {
  studentId: string;
  year: number;
  month: number; // 1-12
  week: number; // 1-5
  amount: number;
  paidAt: string; // YYYY-MM-DD
  recordedBy: string;
  updatedAt: string;
}

export type KasTransactionType = 'income' | 'expense';

export interface KasTransaction {
  id: string;
  type: KasTransactionType;
  title: string;
  amount: number;
  date: string; // YYYY-MM-DD
  recordedBy: string;
  createdAt: string;
}

export interface KasWeekColumn {
  week: number;
  label: string;
  dateIso: string;
  shortDateLabel: string;
}

export const DEFAULT_KAS_AMOUNT = 5000;

/** JS Date.getDay(): 0 = Minggu, 1 = Senin, ..., 5 = Jumat, 6 = Sabtu */
export const DEFAULT_KAS_DAY = 5;

export const KAS_DAY_OPTIONS = [
  { value: 1, label: 'Senin', short: 'Sen' },
  { value: 2, label: 'Selasa', short: 'Sel' },
  { value: 3, label: 'Rabu', short: 'Rab' },
  { value: 4, label: 'Kamis', short: 'Kam' },
  { value: 5, label: 'Jumat', short: 'Jum' },
  { value: 6, label: 'Sabtu', short: 'Sab' },
  { value: 0, label: 'Minggu', short: 'Min' },
] as const;

export function getKasDayLabel(day: number): string {
  return KAS_DAY_OPTIONS.find((d) => d.value === day)?.label ?? 'Jumat';
}

export function getKasDayShort(day: number): string {
  return KAS_DAY_OPTIONS.find((d) => d.value === day)?.short ?? 'Jum';
}

export const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

export function paymentKey(
  studentId: string,
  year: number,
  month: number,
  week: number,
): string {
  return `${studentId}:${year}-${String(month).padStart(2, '0')}:W${week}`;
}

export function getWeeksInMonth(
  year: number,
  month: number,
  kasDay: number = DEFAULT_KAS_DAY,
): KasWeekColumn[] {
  const daysInMonth = new Date(year, month, 0).getDate();
  const shortMonth = MONTH_SHORT_ID[month - 1] ?? '';
  const dayShort = getKasDayShort(kasDay);
  const columns: KasWeekColumn[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const weekday = new Date(year, month - 1, day).getDay();
    if (weekday === kasDay) {
      const week = columns.length + 1;
      const dd = String(day).padStart(2, '0');
      const mm = String(month).padStart(2, '0');
      columns.push({
        week,
        label: `Minggu ${week}`,
        dateIso: `${year}-${mm}-${dd}`,
        shortDateLabel: `${dayShort}, ${dd} ${shortMonth}`,
      });
    }
  }

  return columns;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatShortDateId(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const day = Number.parseInt(match[3]!, 10);
  const monthIdx = Number.parseInt(match[2]!, 10) - 1;
  return `${String(day).padStart(2, '0')} ${MONTH_SHORT_ID[monthIdx] ?? match[2]}`;
}

export function canEditKas(role: string | null | undefined): boolean {
  return role === 'treasurer' || role === 'developer';
}
