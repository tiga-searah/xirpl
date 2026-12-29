import type { Treaty } from '@elysia/eden';
import type { api } from '#lib/api/client.js';

export type BazaarOrder = Treaty.Data<
	typeof api.activities.bazaar.orders.get
>['data'][number];

export type BazaarSummary = Treaty.Data<
	typeof api.activities.bazaar.summary.get
>['data'];

export type GroupBy = 'none' | 'sellers' | 'item';
export type SortDir = 'asc' | 'desc';
export type SortKey =
	| 'buyerName'
	| 'sellerName'
	| 'foodQty'
	| 'foodFlavors'
	| 'drinkQty'
	| 'price'
	| 'notes'
	| 'createdAt'
	| 'done';

export interface OrderSummaryTotals {
	orderCount: number;
	doneCount: number;
	foodCount: number;
	drinkCount: number;
	totalPrice: number;
}

export interface OrderGroup {
	id: string;
	title: string;
	subtitle?: string;
	icon: 'food' | 'drink' | 'seller';
	orders: BazaarOrder[];
	summary: OrderSummaryTotals;
}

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
	Original: 'border-border bg-muted text-muted-foreground',
};

export const SORT_OPTIONS: { key: SortKey; label: string }[] = [
	{ key: 'createdAt', label: 'Waktu' },
	{ key: 'buyerName', label: 'Pelanggan' },
	{ key: 'sellerName', label: 'Penjual' },
	{ key: 'foodQty', label: 'Pangsit' },
	{ key: 'foodFlavors', label: 'Rasa' },
	{ key: 'drinkQty', label: 'Lemon Tea' },
	{ key: 'price', label: 'Total' },
	{ key: 'notes', label: 'Catatan' },
	{ key: 'done', label: 'Status' },
];

export const SORT_LABELS: Record<SortKey, string> = {
	createdAt: 'Waktu',
	buyerName: 'Pelanggan',
	sellerName: 'Penjual',
	foodQty: 'Pangsit',
	foodFlavors: 'Rasa',
	drinkQty: 'Lemon Tea',
	price: 'Total',
	notes: 'Catatan',
	done: 'Status',
};

export const TABLE_COLUMNS: { key: SortKey; label: string }[] = [
	{ key: 'buyerName', label: 'Pelanggan' },
	{ key: 'sellerName', label: 'Penjual' },
	{ key: 'foodQty', label: 'Pangsit' },
	{ key: 'foodFlavors', label: 'Rasa' },
	{ key: 'drinkQty', label: 'Lemon Tea' },
	{ key: 'price', label: 'Total' },
	{ key: 'notes', label: 'Catatan' },
	{ key: 'createdAt', label: 'Waktu' },
];

export function defaultSortDir(key: SortKey): SortDir {
	return key === 'createdAt' ||
		key === 'price' ||
		key === 'foodQty' ||
		key === 'drinkQty'
		? 'desc'
		: 'asc';
}

export function formatFlavorLabel(entry: string): string {
	const trimmed = entry.trim();
	if (!trimmed || trimmed.toLowerCase() === 'original') return 'Original';
	return trimmed
		.split('+')
		.map((part) => {
			const key = part.trim().toLowerCase();
			return FLAVOR_LABEL[key] ?? part.trim();
		})
		.filter(Boolean)
		.join(' + ');
}

export function flavorChipClass(entry: string): string {
	if (entry.includes('+')) return 'border-border bg-secondary text-foreground';
	const label = FLAVOR_LABEL[entry.trim().toLowerCase()] ?? 'Original';
	return FLAVOR_STYLE[label] ?? 'border-border bg-muted text-muted-foreground';
}

export function groupFlavors(
	entries: string[],
	foodQty: number,
): { entry: string; count: number }[] {
	const map = new Map<string, number>();
	let counted = 0;
	for (const raw of entries) {
		const trimmed = raw.trim();
		const key =
			!trimmed || trimmed.toLowerCase() === 'original' ? 'original' : trimmed;
		map.set(key, (map.get(key) ?? 0) + 1);
		counted += 1;
	}
	if (foodQty > counted) {
		map.set('original', (map.get('original') ?? 0) + (foodQty - counted));
	}
	return [...map.entries()].map(([entry, count]) => ({ entry, count }));
}

export function sortOrderList(
	list: BazaarOrder[],
	key: SortKey,
	dir: SortDir,
): BazaarOrder[] {
	const factor = dir === 'asc' ? 1 : -1;
	return [...list].sort((a, b) => {
		let cmp = 0;
		switch (key) {
			case 'createdAt':
				cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
				break;
			case 'buyerName':
				cmp = a.buyerName.localeCompare(b.buyerName, 'id');
				break;
			case 'sellerName':
				cmp = a.sellerName.localeCompare(b.sellerName, 'id');
				break;
			case 'foodQty':
				cmp = a.foodQty - b.foodQty;
				break;
			case 'drinkQty':
				cmp = a.drinkQty - b.drinkQty;
				break;
			case 'price':
				cmp = a.price - b.price;
				break;
			case 'foodFlavors':
				cmp = a.foodFlavors
					.join(', ')
					.localeCompare(b.foodFlavors.join(', '), 'id');
				break;
			case 'notes':
				cmp = (a.notes ?? '').localeCompare(b.notes ?? '', 'id');
				break;
			case 'done':
				cmp = Number(a.done) - Number(b.done);
				break;
		}
		return cmp * factor;
	});
}

export function summarizeOrders(list: BazaarOrder[]): OrderSummaryTotals {
	let doneCount = 0;
	let foodCount = 0;
	let drinkCount = 0;
	let totalPrice = 0;
	for (const order of list) {
		if (order.done) doneCount += 1;
		foodCount += order.foodQty;
		drinkCount += order.drinkQty;
		totalPrice += order.price;
	}
	return {
		orderCount: list.length,
		doneCount,
		foodCount,
		drinkCount,
		totalPrice,
	};
}

export function buildSellerGroups(list: BazaarOrder[]): OrderGroup[] {
	const map = new Map<string, BazaarOrder[]>();
	for (const order of list) {
		const bucket = map.get(order.sellerName);
		if (bucket) bucket.push(order);
		else map.set(order.sellerName, [order]);
	}
	return [...map.entries()]
		.map(([sellerName, bucket]) => ({
			id: `seller-${sellerName}`,
			title: sellerName,
			subtitle: 'Penjual',
			icon: 'seller' as const,
			orders: bucket,
			summary: summarizeOrders(bucket),
		}))
		.sort((a, b) => b.summary.orderCount - a.summary.orderCount);
}

export function buildItemGroups(list: BazaarOrder[]): OrderGroup[] {
	const foodOrders = list.filter((order) => order.foodQty > 0);
	const drinkOrders = list.filter((order) => order.drinkQty > 0);
	const groups: OrderGroup[] = [];
	if (foodOrders.length > 0) {
		groups.push({
			id: 'item-food',
			title: 'Pangsit Sitt',
			subtitle: 'Pesanan dengan porsi Pangsit Sitt',
			icon: 'food',
			orders: foodOrders,
			summary: summarizeOrders(foodOrders),
		});
	}
	if (drinkOrders.length > 0) {
		groups.push({
			id: 'item-drink',
			title: 'Es Lemon Tea Mager',
			subtitle: 'Pesanan dengan cup Es Lemon Tea Mager',
			icon: 'drink',
			orders: drinkOrders,
			summary: summarizeOrders(drinkOrders),
		});
	}
	return groups;
}
