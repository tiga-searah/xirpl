export const BAZZAR_LOCKED = true;

export const FLAVORS = ['pedas', 'balado', 'manis'] as const;

export const FLAVOR_LABEL: Record<string, string> = {
  pedas: 'Pedas',
  balado: 'Balado',
  manis: 'Manis',
  original: 'Original',
};

export const FLAVOR_STYLE: Record<string, string> = {
  Pedas:
    'border-red-300 bg-red-100 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300',
  Balado:
    'border-orange-300 bg-orange-100 text-orange-800 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-300',
  Manis:
    'border-pink-300 bg-pink-100 text-pink-800 dark:border-pink-900 dark:bg-pink-950/40 dark:text-pink-300',
  Original:
    'border-slate-300 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
};

export type GroupBy = 'none' | 'students' | 'item';
export type SortKey =
  | 'created_at'
  | 'customer_name'
  | 'seller'
  | 'food_quantity'
  | 'food_flavors'
  | 'drink_quantity'
  | 'price'
  | 'note'
  | 'done';
export type SortDir = 'asc' | 'desc';
export type StudentSortKey =
  | 'orders'
  | 'revenue'
  | 'name'
  | 'nis'
  | 'food'
  | 'drink';

export const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'created_at', label: 'Waktu' },
  { key: 'customer_name', label: 'Pelanggan' },
  { key: 'seller', label: 'Penjual' },
  { key: 'food_quantity', label: 'Pangsit' },
  { key: 'food_flavors', label: 'Rasa' },
  { key: 'drink_quantity', label: 'Lemon Tea' },
  { key: 'price', label: 'Total' },
  { key: 'note', label: 'Catatan' },
  { key: 'done', label: 'Status' },
];

export const SORT_LABELS: Record<SortKey, string> = {
  created_at: 'Waktu',
  customer_name: 'Pelanggan',
  seller: 'Penjual',
  food_quantity: 'Pangsit',
  food_flavors: 'Rasa',
  drink_quantity: 'Lemon Tea',
  price: 'Total',
  note: 'Catatan',
  done: 'Status',
};

export const STUDENT_SORT_OPTIONS: { key: StudentSortKey; label: string }[] = [
  { key: 'orders', label: 'Jumlah Pesanan' },
  { key: 'revenue', label: 'Total Penjualan' },
  { key: 'name', label: 'Nama Siswa' },
  { key: 'nis', label: 'Nomor NIS' },
  { key: 'food', label: 'Pangsit' },
  { key: 'drink', label: 'Lemon Tea' },
];
