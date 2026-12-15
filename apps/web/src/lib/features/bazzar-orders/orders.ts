import type { BazzarOrder } from '@be/modules/bazzar-orders/model';
import type { UserModel } from '@be/modules/user/model';

type Student = UserModel['Student'];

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

export const STUDENT_SORT_LABELS: Record<StudentSortKey, string> = {
  orders: 'Jumlah Pesanan',
  revenue: 'Total Penjualan',
  name: 'Nama Siswa',
  nis: 'Nomor NIS',
  food: 'Pangsit',
  drink: 'Lemon Tea',
};

export const TABLE_COLUMNS: {
  key: SortKey;
  label: string;
}[] = [
  { key: 'customer_name', label: 'Pelanggan' },
  { key: 'seller', label: 'Penjual' },
  { key: 'food_quantity', label: 'Pangsit' },
  { key: 'food_flavors', label: 'Rasa' },
  { key: 'drink_quantity', label: 'Lemon Tea' },
  { key: 'price', label: 'Total' },
  { key: 'note', label: 'Catatan' },
  { key: 'created_at', label: 'Waktu' },
];

export type FlavorRow = { id: number; picked: string[] };

export type OrderForm = {
  customer_name: string;
  seller: string;
  food_quantity: number;
  drink_quantity: number;
  note: string;
  /** One row per pangsit: the flavours picked for that piece. */
  flavors: FlavorRow[];
};

export const createEmptyForm = (): OrderForm => ({
  customer_name: '',
  seller: '',
  food_quantity: 0,
  drink_quantity: 0,
  note: '',
  flavors: [],
});

export const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export const clock = (iso: string) =>
  new Date(iso).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

let nextFlavorRowId = 0;
export const allocFlavorRowId = () => nextFlavorRowId++;

/** Keep picked flavours when the quantity grows; drop rows when it shrinks. */
export const resizeFlavors = (
  flavors: FlavorRow[],
  quantity: number,
): FlavorRow[] =>
  Array.from(
    { length: quantity },
    (_, index) => flavors[index] ?? { id: allocFlavorRowId(), picked: [] },
  );

export const toPayloadFlavor = (picked: string[]) => {
  const selected = FLAVORS.filter((flavor) => picked.includes(flavor));
  return selected.length > 0 ? selected.join('+') : 'original';
};

export const flavorLabel = (entry: string) => {
  if (!entry || entry === 'original') return 'Original';
  return entry
    .split('+')
    .map((flavor) => FLAVOR_LABEL[flavor] ?? flavor)
    .join(' + ');
};

/** Group identical picks so the summary reads "Pedas ×2" not "Pedas, Pedas". */
export function flavorGroups(
  entries: string[],
  foodQuantity?: number,
): { entry: string; count: number }[] {
  const groups = new Map<string, { entry: string; count: number }>();
  let recordedCount = 0;
  for (const entry of entries) {
    const key = !entry || entry === 'original' ? 'original' : entry;
    const group = groups.get(key);
    if (group) group.count += 1;
    else groups.set(key, { entry: key, count: 1 });
    recordedCount += 1;
  }
  if (foodQuantity && foodQuantity > recordedCount) {
    const remaining = foodQuantity - recordedCount;
    const group = groups.get('original');
    if (group) group.count += remaining;
    else groups.set('original', { entry: 'original', count: remaining });
  }
  return [...groups.values()];
}

export function defaultSortDirForKey(key: SortKey): SortDir {
  return key === 'created_at' ||
    key === 'price' ||
    key === 'food_quantity' ||
    key === 'drink_quantity'
    ? 'desc'
    : 'asc';
}

export function defaultStudentSortDirForKey(key: StudentSortKey): SortDir {
  return key === 'name' || key === 'nis' ? 'asc' : 'desc';
}

export function sortOrders(
  list: readonly BazzarOrder[],
  sortKey: SortKey,
  sortDir: SortDir,
): BazzarOrder[] {
  return [...list].sort((a, b) => {
    let cmp = 0;
    switch (sortKey) {
      case 'created_at':
        cmp =
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        break;
      case 'customer_name':
        cmp = a.customer_name.localeCompare(b.customer_name, 'id-ID', {
          sensitivity: 'base',
        });
        break;
      case 'seller':
        cmp = a.seller.localeCompare(b.seller, 'id-ID', {
          sensitivity: 'base',
        });
        break;
      case 'food_quantity':
        cmp = a.food_quantity - b.food_quantity;
        break;
      case 'food_flavors':
        cmp = a.food_flavors
          .join('+')
          .localeCompare(b.food_flavors.join('+'), 'id-ID');
        break;
      case 'drink_quantity':
        cmp = a.drink_quantity - b.drink_quantity;
        break;
      case 'price':
        cmp = a.price - b.price;
        break;
      case 'note':
        cmp = (a.note ?? '').localeCompare(b.note ?? '', 'id-ID');
        break;
      case 'done':
        cmp = Number(a.done) - Number(b.done);
        break;
    }
    if (cmp === 0) {
      cmp = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    return sortDir === 'asc' ? cmp : -cmp;
  });
}

export type OrderGroupSummary = {
  orderCount: number;
  foodCount: number;
  drinkCount: number;
  totalPrice: number;
  doneCount: number;
};

export type OrderGroup = {
  id: string;
  title: string;
  subtitle?: string;
  nis?: number;
  icon: 'food' | 'drink' | 'student';
  orders: BazzarOrder[];
  summary: OrderGroupSummary;
};

export function groupByItem(
  sortedOrders: readonly BazzarOrder[],
): OrderGroup[] {
  const foodOrders = sortedOrders.filter((o) => o.food_quantity > 0);
  const drinkOrders = sortedOrders.filter((o) => o.drink_quantity > 0);

  const foodSum = foodOrders.reduce((sum, o) => sum + o.food_quantity, 0);
  const drinkSum = drinkOrders.reduce((sum, o) => sum + o.drink_quantity, 0);

  return [
    {
      id: 'food',
      title: 'Pangsit Sitt',
      subtitle: 'Rp5.000/porsi · Varian: Pedas, Balado, Manis, Original',
      icon: 'food',
      orders: foodOrders,
      summary: {
        orderCount: foodOrders.length,
        foodCount: foodSum,
        drinkCount: 0,
        totalPrice: foodSum * 5000,
        doneCount: foodOrders.filter((o) => o.done).length,
      },
    },
    {
      id: 'drink',
      title: 'Es Lemon Tea Mager',
      subtitle: 'Rp5.000/cup · Minuman dingin segar',
      icon: 'drink',
      orders: drinkOrders,
      summary: {
        orderCount: drinkOrders.length,
        foodCount: 0,
        drinkCount: drinkSum,
        totalPrice: drinkSum * 5000,
        doneCount: drinkOrders.filter((o) => o.done).length,
      },
    },
  ];
}

export function groupByStudents(
  students: readonly Pick<Student, 'name' | 'nis'>[],
  orders: readonly BazzarOrder[],
  sortedOrders: readonly BazzarOrder[],
  studentSortKey: StudentSortKey,
  studentSortDir: SortDir,
): OrderGroup[] {
  const known = new Set<string>();
  const list: { name: string; nis?: number }[] = [];

  for (const s of students) {
    const key = s.name.trim().toLowerCase();
    if (!known.has(key)) {
      known.add(key);
      list.push({ name: s.name, nis: s.nis });
    }
  }

  for (const o of orders) {
    const key = o.seller.trim().toLowerCase();
    if (key && !known.has(key)) {
      known.add(key);
      list.push({ name: o.seller });
    }
  }

  const result: OrderGroup[] = list.map((st) => {
    const stOrders = sortedOrders.filter(
      (o) => o.seller.trim().toLowerCase() === st.name.trim().toLowerCase(),
    );
    const foodSum = stOrders.reduce((sum, o) => sum + o.food_quantity, 0);
    const drinkSum = stOrders.reduce((sum, o) => sum + o.drink_quantity, 0);
    const totalPrice = stOrders.reduce((sum, o) => sum + o.price, 0);
    const doneCount = stOrders.filter((o) => o.done).length;

    return {
      id: `student-${st.name}`,
      title: st.name,
      subtitle: st.nis ? `NIS: ${st.nis}` : 'Penjual',
      nis: st.nis,
      icon: 'student',
      orders: stOrders,
      summary: {
        orderCount: stOrders.length,
        foodCount: foodSum,
        drinkCount: drinkSum,
        totalPrice,
        doneCount,
      },
    };
  });

  return result.sort((a, b) => {
    let cmp = 0;
    switch (studentSortKey) {
      case 'name':
        cmp = a.title.localeCompare(b.title, 'id-ID');
        break;
      case 'nis': {
        const nisA = a.nis ?? 999999;
        const nisB = b.nis ?? 999999;
        cmp = nisA - nisB;
        break;
      }
      case 'orders':
        cmp = a.summary.orderCount - b.summary.orderCount;
        break;
      case 'revenue':
        cmp = a.summary.totalPrice - b.summary.totalPrice;
        break;
      case 'food':
        cmp = a.summary.foodCount - b.summary.foodCount;
        break;
      case 'drink':
        cmp = a.summary.drinkCount - b.summary.drinkCount;
        break;
    }
    if (cmp === 0) {
      return a.title.localeCompare(b.title, 'id-ID');
    }
    return studentSortDir === 'asc' ? cmp : -cmp;
  });
}

export function computeOrderTotals(orders: readonly BazzarOrder[]) {
  const foodCount = orders.reduce((sum, order) => sum + order.food_quantity, 0);
  const drinkCount = orders.reduce(
    (sum, order) => sum + order.drink_quantity,
    0,
  );
  const totalPrice = orders.reduce((sum, order) => sum + order.price, 0);
  const doneCount = orders.filter((order) => order.done).length;
  return { foodCount, drinkCount, totalPrice, doneCount };
}
