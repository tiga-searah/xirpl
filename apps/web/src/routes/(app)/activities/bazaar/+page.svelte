<script lang="ts">
	import IconArrowDown from '@tabler/icons-svelte-runes/icons/arrow-down';
	import IconArrowUp from '@tabler/icons-svelte-runes/icons/arrow-up';
	import IconArrowsSort from '@tabler/icons-svelte-runes/icons/arrows-sort';
	import IconArrowsSplit2 from '@tabler/icons-svelte-runes/icons/arrows-split-2';
	import IconBan from '@tabler/icons-svelte-runes/icons/ban';
	import IconBoxMultiple from '@tabler/icons-svelte-runes/icons/box-multiple';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconChevronDown from '@tabler/icons-svelte-runes/icons/chevron-down';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconCoffee from '@tabler/icons-svelte-runes/icons/coffee';
	import IconLayoutList from '@tabler/icons-svelte-runes/icons/layout-list';
	import IconLock from '@tabler/icons-svelte-runes/icons/lock';
	import IconRefresh from '@tabler/icons-svelte-runes/icons/refresh';
	import IconSearch from '@tabler/icons-svelte-runes/icons/search';
	import IconTable from '@tabler/icons-svelte-runes/icons/table';
	import IconToolsKitchen2 from '@tabler/icons-svelte-runes/icons/tools-kitchen-2';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconUsers from '@tabler/icons-svelte-runes/icons/users';
	import IconWallet from '@tabler/icons-svelte-runes/icons/wallet';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import FloatingActionButton from '#lib/components/shared/FloatingActionButton.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import {
		formatRupiah,
		formatWibShortDate,
		formatWibTime,
	} from '#lib/utils/format.js';
	import { can } from '#lib/utils/permissions.js';

	type GroupBy = 'none' | 'sellers' | 'item';
	type SortDir = 'asc' | 'desc';
	type SortKey =
		| 'buyerName'
		| 'sellerName'
		| 'foodQty'
		| 'foodFlavors'
		| 'drinkQty'
		| 'price'
		| 'notes'
		| 'createdAt'
		| 'done';

	interface BazaarOrder {
		id: string;
		buyerName: string;
		sellerName: string;
		foodQty: number;
		drinkQty: number;
		foodFlavors: string[];
		price: number;
		location: string | null;
		notes: string | null;
		done: boolean;
		createdAt: string | Date;
	}

	interface BazaarSummary {
		unitPrice: number;
		totals: {
			orders: number;
			doneOrders: number;
			pendingOrders: number;
			revenue: number;
			foodQty: number;
			drinkQty: number;
		};
		byItem: Array<{
			key: string;
			kind: 'food' | 'drink';
			qty: number;
		}>;
		bySeller: Array<{
			sellerName: string;
			orders: number;
			doneOrders: number;
			revenue: number;
			foodQty: number;
			drinkQty: number;
		}>;
	}

	interface OrderGroup {
		id: string;
		title: string;
		subtitle?: string;
		icon: 'food' | 'drink' | 'seller';
		orders: BazaarOrder[];
		summary: {
			orderCount: number;
			doneCount: number;
			foodCount: number;
			drinkCount: number;
			totalPrice: number;
		};
	}

	const FLAVOR_LABEL: Record<string, string> = {
		pedas: 'Pedas',
		balado: 'Balado',
		manis: 'Manis',
		original: 'Original',
	};

	const FLAVOR_STYLE: Record<string, string> = {
		Pedas:
			'border-red-300 bg-red-100 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300',
		Balado:
			'border-orange-300 bg-orange-100 text-orange-800 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-300',
		Manis:
			'border-pink-300 bg-pink-100 text-pink-800 dark:border-pink-900 dark:bg-pink-950/40 dark:text-pink-300',
		Original:
			'border-slate-300 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
	};

	const SORT_OPTIONS: { key: SortKey; label: string }[] = [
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

	const SORT_LABELS: Record<SortKey, string> = {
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

	const TABLE_COLUMNS: { key: SortKey; label: string }[] = [
		{ key: 'buyerName', label: 'Pelanggan' },
		{ key: 'sellerName', label: 'Penjual' },
		{ key: 'foodQty', label: 'Pangsit' },
		{ key: 'foodFlavors', label: 'Rasa' },
		{ key: 'drinkQty', label: 'Lemon Tea' },
		{ key: 'price', label: 'Total' },
		{ key: 'notes', label: 'Catatan' },
		{ key: 'createdAt', label: 'Waktu' },
	];

	function defaultSortDir(key: SortKey): SortDir {
		return key === 'createdAt' ||
			key === 'price' ||
			key === 'foodQty' ||
			key === 'drinkQty'
			? 'desc'
			: 'asc';
	}

	function formatFlavorLabel(entry: string): string {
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

	function flavorChipClass(entry: string): string {
		if (entry.includes('+'))
			return 'border-border bg-secondary text-foreground';
		const label = FLAVOR_LABEL[entry.trim().toLowerCase()] ?? 'Original';
		return (
			FLAVOR_STYLE[label] ??
			'border-slate-300 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
		);
	}

	function groupFlavors(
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

	function sortOrderList(
		list: BazaarOrder[],
		key: SortKey,
		dir: SortDir,
	): BazaarOrder[] {
		const factor = dir === 'asc' ? 1 : -1;
		return [...list].sort((a, b) => {
			let cmp = 0;
			switch (key) {
				case 'createdAt':
					cmp =
						new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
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

	function summarizeOrders(list: BazaarOrder[]) {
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

	function buildSellerGroups(list: BazaarOrder[]): OrderGroup[] {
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

	function buildItemGroups(list: BazaarOrder[]): OrderGroup[] {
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

	const auth = getAuthContext();
	const gamification = getGamificationContext();

	let orders = $state<BazaarOrder[]>([]);
	let summary = $state<BazaarSummary | null>(null);
	let viewMode = $state<'list' | 'table'>('list');
	let groupBy = $state<GroupBy>('none');
	let sortKey = $state<SortKey>('createdAt');
	let sortDir = $state<SortDir>('desc');
	let search = $state('');
	let doneFilter = $state<'all' | 'pending' | 'done'>('all');
	let loading = $state(true);
	let syncedAt = $state<Date | null>(null);
	let error = $state<string | null>(null);
	let createOpen = $state(false);
	let saving = $state(false);
	let busyId = $state<string | null>(null);
	let pendingDelete = $state<{ id: string; customer: string } | null>(null);

	let buyerName = $state('');
	let sellerName = $state('');
	let foodQty = $state('0');
	let drinkQty = $state('0');
	let flavorsText = $state('');
	let location = $state('');
	let notes = $state('');

	let canCreate = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'activities.create'),
	);
	let canUpdate = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'activities.update'),
	);
	let canDelete = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'activities.delete'),
	);

	let sortedOrders = $derived(sortOrderList(orders, sortKey, sortDir));
	let totals = $derived(summarizeOrders(orders));
	let activeGroups = $derived<OrderGroup[] | null>(
		groupBy === 'sellers'
			? buildSellerGroups(sortedOrders)
			: groupBy === 'item'
				? buildItemGroups(sortedOrders)
				: null,
	);

	function handleSort(key: SortKey) {
		if (sortKey === key) {
			sortDir = sortDir === 'asc' ? 'desc' : 'asc';
		} else {
			sortKey = key;
			sortDir = defaultSortDir(key);
		}
	}

	async function load() {
		loading = true;
		error = null;
		try {
			const [ordersRes, summaryRes] = await Promise.all([
				api.activities.bazaar.orders.get({
					query: {
						limit: 100,
						...(search.trim() ? { search: search.trim() } : {}),
						...(doneFilter === 'done'
							? { done: 'true' }
							: doneFilter === 'pending'
								? { done: 'false' }
								: {}),
					},
				}),
				api.activities.bazaar.summary.get(),
			]);
			orders = unwrapApi(ordersRes).data as BazaarOrder[];
			summary = unwrapApi(summaryRes).data as BazaarSummary;
			syncedAt = new Date();
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Data bazar belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function submitOrder(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		try {
			const result = unwrapApi(
				await api.activities.bazaar.orders.post({
					buyerName: buyerName.trim(),
					sellerName: sellerName.trim(),
					foodQty: Number(foodQty) || 0,
					drinkQty: Number(drinkQty) || 0,
					foodFlavors: flavorsText
						.split(',')
						.map((item) => item.trim())
						.filter(Boolean),
					location: location.trim() || null,
					notes: notes.trim() || null,
				}),
			);
			if (result.gamification) gamification.enqueue(result.gamification);
			toast.success('Pesanan bazar ditambahkan.');
			createOpen = false;
			buyerName = '';
			sellerName = '';
			foodQty = '0';
			drinkQty = '0';
			flavorsText = '';
			location = '';
			notes = '';
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Pesanan gagal disimpan.',
			);
		} finally {
			saving = false;
		}
	}

	async function toggleDone(order: BazaarOrder) {
		busyId = order.id;
		try {
			const result = unwrapApi(
				await api.activities.bazaar
					.orders({ id: order.id })
					.done.patch({ done: !order.done }),
			);
			if (result.gamification) gamification.enqueue(result.gamification);
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Status pesanan gagal diubah.',
			);
		} finally {
			busyId = null;
		}
	}

	async function deleteOrder(id: string) {
		busyId = id;
		try {
			unwrapApi(await api.activities.bazaar.orders({ id }).delete());
			toast.success('Pesanan dihapus.');
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Pesanan gagal dihapus.',
			);
		} finally {
			busyId = null;
		}
	}

	onMount(() => {
		void load();
	});
</script>

{#snippet flavorChip(entry: string)}
	{@const isMix = entry.includes('+')}
	<span
		class={cn(
			'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium',
			flavorChipClass(entry),
		)}
	>
		{#if isMix}
			<IconArrowsSplit2 class="size-3.5" aria-hidden="true" />
		{/if}
		{formatFlavorLabel(entry)}
	</span>
{/snippet}

{#snippet orderCard(order: BazaarOrder)}
	{@const groups = groupFlavors(order.foodFlavors, order.foodQty)}
	<li
		class={cn(
			'elevation-1 relative overflow-hidden rounded-2xl p-4',
			order.done
				? 'border-emerald-400 bg-success-soft/60 [--ledge-color:rgb(16_185_129/0.35)] dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:[--ledge-color:rgb(0_0_0/0.4)]'
				: 'bg-card border-border',
		)}
	>
		<span
			class="border-border absolute inset-y-0 left-0 border-r-2 border-dashed"
			aria-hidden="true"
		></span>
		<div class="flex flex-wrap items-start justify-between gap-2 pl-2">
			<div class="min-w-0">
				<h3 class="font-display truncate text-lg font-semibold">
					{order.buyerName}
				</h3>
				<p
					class="text-muted-foreground flex items-center gap-1 text-sm font-medium"
				>
					<IconUsers class="size-4 shrink-0" aria-hidden="true" />
					<span class="truncate">
						Penjual: {order.sellerName}{#if order.location}
							· {order.location}
						{/if}
					</span>
				</p>
			</div>
			<div class="text-right">
				<strong class="font-display block text-lg font-semibold tabular-nums">
					{formatRupiah(order.price)}
				</strong>
				{#if order.done}
					<span
						class="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-medium text-white"
					>
						<IconCheck class="size-3.5" aria-hidden="true" /> Selesai
					</span>
				{/if}
			</div>
		</div>

		<dl class="mt-3 grid grid-cols-2 gap-2 pl-2 text-sm">
			<div>
				<dt class="text-muted-foreground text-xs font-medium">Pangsit Sitt</dt>
				<dd class="font-semibold tabular-nums">{order.foodQty} porsi</dd>
			</div>
			<div>
				<dt class="text-muted-foreground text-xs font-medium">
					Es Lemon Tea Mager
				</dt>
				<dd class="font-semibold tabular-nums">{order.drinkQty} cup</dd>
			</div>
		</dl>

		{#if groups.length > 0}
			<ul class="mt-2 flex flex-wrap gap-1.5 pl-2">
				{#each groups as group (group.entry)}
					<li class="flex items-center gap-1">
						{@render flavorChip(group.entry)}
						<span
							class="text-muted-foreground text-xs font-medium tabular-nums"
						>
							×{group.count}
						</span>
					</li>
				{/each}
			</ul>
		{/if}

		{#if order.notes}
			<p
				class="mt-2 ml-2 rounded-lg bg-black/5 px-2 py-1 text-sm font-medium whitespace-pre-wrap dark:bg-white/5"
			>
				{order.notes}
			</p>
		{/if}

		<p class="text-muted-foreground mt-2 pl-2 text-xs font-medium tabular-nums">
			Dibuat: {formatWibShortDate(order.createdAt)} ·
			{formatWibTime(order.createdAt)}
		</p>

		{#if canUpdate || canDelete}
			<div class="mt-3 flex flex-wrap gap-2 pl-2">
				{#if canUpdate}
					<Button
						type="button"
						variant={order.done ? 'outline' : 'default'}
						size="sm"
						disabled={busyId === order.id}
						onclick={() => toggleDone(order)}
						aria-label={`${order.done ? 'Batalkan selesai' : 'Tandai selesai'} pesanan ${order.buyerName}`}
					>
						<IconCheck />
						{order.done ? 'Batal selesai' : 'Pesanan selesai'}
					</Button>
				{/if}
				{#if canDelete}
					<Button
						type="button"
						variant="destructive"
						size="sm"
						disabled={busyId === order.id}
						onclick={() =>
							(pendingDelete = { id: order.id, customer: order.buyerName })}
						aria-label={`Hapus pesanan ${order.buyerName}`}
					>
						<IconTrash /> Hapus
					</Button>
				{/if}
			</div>
		{/if}
	</li>
{/snippet}

{#snippet ordersTable(items: BazaarOrder[])}
	<Table.Root>
		<Table.Header>
			<Table.Row
				class="bg-muted text-muted-foreground border-dashed text-left text-xs font-semibold hover:bg-muted"
			>
				{#each TABLE_COLUMNS as col (col.key)}
					{@const isSorted = sortKey === col.key}
					<Table.Head
						onclick={() => handleSort(col.key)}
						class="group/th cursor-pointer px-3 py-2 select-none whitespace-nowrap transition-colors hover:bg-black/5 dark:hover:bg-white/5"
						aria-sort={isSorted
							? sortDir === 'asc'
								? 'ascending'
								: 'descending'
							: 'none'}
					>
						<div class="flex items-center gap-1.5">
							<span>{col.label}</span>
							{#if isSorted}
								{#if sortDir === 'asc'}
									<IconArrowUp class="size-4 text-primary" />
								{:else}
									<IconArrowDown class="size-4 text-primary" />
								{/if}
							{:else}
								<IconArrowsSort
									class="size-3.5 opacity-30 transition-opacity group-hover/th:opacity-100"
								/>
							{/if}
						</div>
					</Table.Head>
				{/each}
				{#if canUpdate || canDelete}
					<Table.Head class="px-3 py-2 text-right">Aksi</Table.Head>
				{/if}
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#each items as order (order.id)}
				{@const groups = groupFlavors(order.foodFlavors, order.foodQty)}
				<Table.Row
					class={cn(
						'border-dashed',
						order.done
							? 'bg-success-soft/70 text-emerald-950 dark:bg-emerald-500/15 dark:text-emerald-100'
							: 'bg-card even:bg-muted/30',
					)}
				>
					<Table.Cell class="px-3 py-2 font-semibold whitespace-nowrap">
						<span class="flex items-center gap-1.5">
							{#if order.done}
								<IconCheck
									class="size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
								/>
							{/if}
							{order.buyerName}
						</span>
						{#if order.location}
							<p class="text-muted-foreground text-xs font-normal">
								{order.location}
							</p>
						{/if}
					</Table.Cell>
					<Table.Cell class="px-3 py-2 whitespace-nowrap">
						{order.sellerName}
					</Table.Cell>
					<Table.Cell class="px-3 py-2 tabular-nums whitespace-nowrap">
						{order.foodQty} porsi
					</Table.Cell>
					<Table.Cell class="px-3 py-2">
						{#if groups.length > 0}
							<div class="flex flex-wrap gap-1">
								{#each groups as group (group.entry)}
									<span class="inline-flex items-center gap-0.5">
										{@render flavorChip(group.entry)}
										{#if group.count > 1}
											<span
												class="text-muted-foreground text-xs font-medium tabular-nums"
											>
												×{group.count}
											</span>
										{/if}
									</span>
								{/each}
							</div>
						{:else}
							<span class="text-muted-foreground">—</span>
						{/if}
					</Table.Cell>
					<Table.Cell class="px-3 py-2 tabular-nums whitespace-nowrap">
						{order.drinkQty} cup
					</Table.Cell>
					<Table.Cell
						class="px-3 py-2 font-semibold tabular-nums whitespace-nowrap"
					>
						{formatRupiah(order.price)}
					</Table.Cell>
					<Table.Cell class="text-muted-foreground max-w-56 truncate px-3 py-2">
						{order.notes ?? '—'}
					</Table.Cell>
					<Table.Cell
						class="text-muted-foreground px-3 py-2 text-xs font-medium whitespace-nowrap tabular-nums"
					>
						{formatWibShortDate(order.createdAt)} ·
						{formatWibTime(order.createdAt)}
					</Table.Cell>
					{#if canUpdate || canDelete}
						<Table.Cell class="px-3 py-2">
							<span class="flex justify-end gap-1">
								{#if canUpdate}
									<Button
										type="button"
										variant={order.done ? 'outline' : 'default'}
										size="xs"
										disabled={busyId === order.id}
										onclick={() => toggleDone(order)}
										aria-label={`${order.done ? 'Batalkan selesai' : 'Tandai selesai'} pesanan ${order.buyerName}`}
									>
										<IconCheck />
										{order.done ? 'Batal' : 'Selesai'}
									</Button>
								{/if}
								{#if canDelete}
									<Button
										type="button"
										variant="destructive"
										size="icon-xs"
										disabled={busyId === order.id}
										aria-label={`Hapus pesanan ${order.buyerName}`}
										onclick={() =>
											(pendingDelete = {
												id: order.id,
												customer: order.buyerName,
											})}
									>
										<IconTrash />
									</Button>
								{/if}
							</span>
						</Table.Cell>
					{/if}
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>
{/snippet}

<svelte:head>
	<title>Pesanan Bazzar · XI RPL</title>
</svelte:head>

<div class="space-y-6">
	<PageHero
		pill="Kantin bazzar"
		title="Pesanan Bazzar"
		desc="Pangsit Sitt (Rp5.000/porsi) & Es Lemon Tea Mager (Rp5.000/cup)"
	>
		<XiRplMascot
			pose="cheer"
			size={150}
			class="hidden h-auto w-28 shrink-0 sm:block sm:w-36"
		/>
	</PageHero>

	{#if !canCreate && !canUpdate && !canDelete}
		<div
			role="status"
			class="border-warning/60 bg-warning-soft/70 text-warning-ink flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium"
		>
			<IconLock class="size-5 shrink-0" aria-hidden="true" />
			<span>
				Halaman bazzar hanya lihat. Hubungi pengurus kelas untuk menambah,
				mengubah, atau menghapus pesanan.
			</span>
		</div>
	{/if}

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{/if}

	<section class="space-y-4" aria-labelledby="bazzar-list-title">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<div>
				<h2 id="bazzar-list-title" class="font-display text-2xl font-semibold">
					Daftar pesanan
				</h2>
				<p
					class="text-muted-foreground flex items-center gap-1.5 text-sm font-medium"
				>
					<IconRefresh
						class={cn('size-4', loading && 'animate-spin')}
						aria-hidden="true"
					/>
					{#if syncedAt}
						Diperbarui {formatWibTime(syncedAt)} WIB · {orders.length} pesanan
					{:else}
						Memuat
					{/if}
				</p>
			</div>

			<div
				role="toolbar"
				aria-label="Filter dan tampilan daftar pesanan"
				class="flex flex-wrap items-center gap-2"
			>
				<!-- Search -->
				<div class="relative">
					<IconSearch
						class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
						aria-hidden="true"
					/>
					<Input
						type="search"
						bind:value={search}
						placeholder="Cari pembeli atau penjual"
						class="h-10 w-52 rounded-xl pl-9 pr-9"
						onchange={() => void load()}
					/>
					{#if search}
						<Button
							type="button"
							variant="ghost"
							size="icon-sm"
							onclick={() => {
								search = '';
								void load();
							}}
							class="absolute top-1/2 right-1 size-7 -translate-y-1/2 rounded-lg text-muted-foreground hover:text-foreground"
							aria-label="Hapus pencarian"
						>
							<IconX class="size-3.5" />
						</Button>
					{/if}
				</div>

				<!-- Status Filter -->
				<div class="border-border bg-card flex rounded-xl border p-1">
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<button
									{...props}
									type="button"
									aria-pressed={doneFilter === 'all'}
									aria-label="Semua status"
									onclick={() => {
										doneFilter = 'all';
										void load();
									}}
									class={cn(
										'rounded-lg px-2 py-1.5 text-xs font-medium transition-colors',
										doneFilter === 'all'
											? 'bg-primary text-primary-foreground'
											: 'text-muted-foreground hover:bg-muted',
									)}
								>
									Semua
								</button>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>Semua pesanan</Tooltip.Content>
					</Tooltip.Root>
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<button
									{...props}
									type="button"
									aria-pressed={doneFilter === 'pending'}
									aria-label="Pesanan proses"
									onclick={() => {
										doneFilter = 'pending';
										void load();
									}}
									class={cn(
										'flex items-center justify-center rounded-lg p-1.5 transition-colors',
										doneFilter === 'pending'
											? 'bg-primary text-primary-foreground'
											: 'text-muted-foreground hover:bg-muted',
									)}
								>
									<IconClock class="size-5" />
								</button>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>Proses</Tooltip.Content>
					</Tooltip.Root>
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<button
									{...props}
									type="button"
									aria-pressed={doneFilter === 'done'}
									aria-label="Pesanan selesai"
									onclick={() => {
										doneFilter = 'done';
										void load();
									}}
									class={cn(
										'flex items-center justify-center rounded-lg p-1.5 transition-colors',
										doneFilter === 'done'
											? 'bg-primary text-primary-foreground'
											: 'text-muted-foreground hover:bg-muted',
									)}
								>
									<IconCheck class="size-5" />
								</button>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>Selesai</Tooltip.Content>
					</Tooltip.Root>
				</div>

				<!-- [Sort] -->
				<div class="border-border bg-card flex rounded-xl border p-1">
					<DropdownMenu.Root>
						<Tooltip.Root>
							<Tooltip.Trigger>
								{#snippet child({ props: tooltipProps })}
									<DropdownMenu.Trigger>
										{#snippet child({ props: menuProps })}
											<button
												{...tooltipProps}
												{...menuProps}
												type="button"
												aria-label="Urutkan pesanan"
												class="flex items-center justify-center rounded-lg p-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
											>
												<IconArrowsSort class="size-5" />
											</button>
										{/snippet}
									</DropdownMenu.Trigger>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content
								side="bottom"
								sideOffset={6}
								class="flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-center font-medium shadow-md"
							>
								<span class="text-xs font-semibold">Urutkan</span>
								<span class="inline-flex items-center gap-1 text-xs opacity-90">
									<span>{SORT_LABELS[sortKey]}</span>
									{#if sortDir === 'asc'}
										<IconArrowUp class="size-3.5 shrink-0 text-primary" />
									{:else}
										<IconArrowDown class="size-3.5 shrink-0 text-primary" />
									{/if}
								</span>
							</Tooltip.Content>
						</Tooltip.Root>
						<DropdownMenu.Content align="end" class="w-56">
							<DropdownMenu.Label>Urutkan berdasarkan</DropdownMenu.Label>
							<DropdownMenu.RadioGroup
								bind:value={
									() => sortKey,
									(val) => {
		sortKey = val as SortKey;
	}
								}
							>
								{#each SORT_OPTIONS as opt (opt.key)}
									<DropdownMenu.RadioItem value={opt.key}>
										{opt.label}
									</DropdownMenu.RadioItem>
								{/each}
							</DropdownMenu.RadioGroup>
							<DropdownMenu.Separator />
							<DropdownMenu.Label>Arah urutan</DropdownMenu.Label>
							<DropdownMenu.RadioGroup
								bind:value={
									() => sortDir,
									(val) => {
		sortDir = val as SortDir;
	}
								}
							>
								<DropdownMenu.RadioItem value="asc">
									Menaik (A-Z, 0-9)
								</DropdownMenu.RadioItem>
								<DropdownMenu.RadioItem value="desc">
									Menurun (Z-A, 9-0)
								</DropdownMenu.RadioItem>
							</DropdownMenu.RadioGroup>
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				</div>

				<!-- [None|Students|Item] -->
				<div class="border-border bg-card flex rounded-xl border p-1">
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<button
									{...props}
									type="button"
									aria-pressed={groupBy === 'none'}
									aria-label="Tanpa grup"
									onclick={() => (groupBy = 'none')}
									class={cn(
										'flex items-center justify-center rounded-lg p-1.5 text-sm font-medium transition-colors',
										groupBy === 'none'
											? 'bg-primary text-primary-foreground'
											: 'text-muted-foreground hover:bg-muted',
									)}
								>
									<IconBan class="size-5" />
								</button>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content
							side="bottom"
							sideOffset={6}
							class="flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-center font-medium shadow-md"
						>
							<span class="text-xs font-semibold">Kelompokkan</span>
							<span class="text-xs opacity-80">Tidak ada</span>
						</Tooltip.Content>
					</Tooltip.Root>

					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<button
									{...props}
									type="button"
									aria-pressed={groupBy === 'sellers'}
									aria-label="Grup berdasarkan murid"
									onclick={() => (groupBy = 'sellers')}
									class={cn(
										'flex items-center justify-center rounded-lg p-1.5 text-sm font-medium transition-colors',
										groupBy === 'sellers'
											? 'bg-primary text-primary-foreground'
											: 'text-muted-foreground hover:bg-muted',
									)}
								>
									<IconUsers class="size-5" />
								</button>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content
							side="bottom"
							sideOffset={6}
							class="flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-center font-medium shadow-md"
						>
							<span class="text-xs font-semibold">Kelompokkan</span>
							<span class="text-xs opacity-80">Murid</span>
						</Tooltip.Content>
					</Tooltip.Root>

					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<button
									{...props}
									type="button"
									aria-pressed={groupBy === 'item'}
									aria-label="Grup berdasarkan item"
									onclick={() => (groupBy = 'item')}
									class={cn(
										'flex items-center justify-center rounded-lg p-1.5 text-sm font-medium transition-colors',
										groupBy === 'item'
											? 'bg-primary text-primary-foreground'
											: 'text-muted-foreground hover:bg-muted',
									)}
								>
									<IconBoxMultiple class="size-5" />
								</button>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content
							side="bottom"
							sideOffset={6}
							class="flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-center font-medium shadow-md"
						>
							<span class="text-xs font-semibold">Kelompokkan</span>
							<span class="text-xs opacity-80">Item</span>
						</Tooltip.Content>
					</Tooltip.Root>
				</div>

				<!-- [Grid|Table] -->
				<div class="border-border bg-card flex rounded-xl border p-1">
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<button
									{...props}
									type="button"
									aria-pressed={viewMode === 'list'}
									aria-label="Tampilan grid"
									onclick={() => (viewMode = 'list')}
									class={cn(
										'flex items-center justify-center rounded-lg p-1.5 text-sm font-medium transition-colors',
										viewMode === 'list'
											? 'bg-primary text-primary-foreground'
											: 'text-muted-foreground hover:bg-muted',
									)}
								>
									<IconLayoutList class="size-5" />
								</button>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content
							side="bottom"
							sideOffset={6}
							class="flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-center font-medium shadow-md"
						>
							<span class="text-xs font-semibold">Tampilkan</span>
							<span class="text-xs opacity-80">Grid</span>
						</Tooltip.Content>
					</Tooltip.Root>

					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<button
									{...props}
									type="button"
									aria-pressed={viewMode === 'table'}
									aria-label="Tampilan tabel"
									onclick={() => (viewMode = 'table')}
									class={cn(
										'flex items-center justify-center rounded-lg p-1.5 text-sm font-medium transition-colors',
										viewMode === 'table'
											? 'bg-primary text-primary-foreground'
											: 'text-muted-foreground hover:bg-muted',
									)}
								>
									<IconTable class="size-5" />
								</button>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content
							side="bottom"
							sideOffset={6}
							class="flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-center font-medium shadow-md"
						>
							<span class="text-xs font-semibold">Tampilkan</span>
							<span class="text-xs opacity-80">Tabel</span>
						</Tooltip.Content>
					</Tooltip.Root>
				</div>
			</div>
		</div>

		{#if loading && orders.length === 0}
			<div class="space-y-6" role="status" aria-label="Memuat pesanan bazzar">
				<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
					{#each [0, 1, 2, 3] as i (i)}
						<Skeleton class="h-20 rounded-2xl" />
					{/each}
				</div>
				<div class="space-y-4">
					<div class="flex items-center justify-between">
						<Skeleton class="h-8 w-44 rounded-xl" />
						<Skeleton class="h-9 w-20 rounded-xl" />
					</div>
					<div class="grid gap-3 md:grid-cols-2">
						{#each [0, 1, 2, 3] as i (i)}
							<Skeleton class="h-44 rounded-2xl" />
						{/each}
					</div>
				</div>
			</div>
		{:else}
			<section
				class="grid grid-cols-2 gap-3 sm:grid-cols-4"
				aria-label="Rekap pesanan"
			>
				<div
					class="elevation-1 border-brand/40 bg-brand-soft/70 text-brand-ink rounded-2xl p-3"
				>
					<p class="flex items-center gap-1.5 text-xs font-medium opacity-80">
						<IconUsers class="size-4" aria-hidden="true" /> Pesanan
					</p>
					<p class="font-display mt-1 text-2xl font-semibold tabular-nums">
						{summary?.totals.orders ?? orders.length}
					</p>
					<p class="text-xs font-medium opacity-70 tabular-nums">
						{summary?.totals.doneOrders ?? totals.doneCount} selesai
					</p>
				</div>

				<div
					class="elevation-1 rounded-2xl border-orange-300 bg-orange-100/80 p-3 text-orange-900 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-200"
				>
					<p class="flex items-center gap-1.5 text-xs font-medium opacity-80">
						<IconToolsKitchen2 class="size-4" aria-hidden="true" /> Pangsit Sitt
					</p>
					<p class="font-display mt-1 text-2xl font-semibold tabular-nums">
						{summary?.totals.foodQty ?? totals.foodCount}
					</p>
					<p class="text-xs font-medium opacity-70">porsi</p>
				</div>

				<div
					class="elevation-1 bg-success-soft/80 rounded-2xl border-emerald-300 p-3 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
				>
					<p class="flex items-center gap-1.5 text-xs font-medium opacity-80">
						<IconCoffee class="size-4" aria-hidden="true" /> Es Lemon Tea Mager
					</p>
					<p class="font-display mt-1 text-2xl font-semibold tabular-nums">
						{summary?.totals.drinkQty ?? totals.drinkCount}
					</p>
					<p class="text-xs font-medium opacity-70">cup</p>
				</div>

				<div
					class="elevation-1 border-warning/70 bg-warning-soft/80 text-warning-ink rounded-2xl p-3"
				>
					<p class="flex items-center gap-1.5 text-xs font-medium opacity-80">
						<IconWallet class="size-4" aria-hidden="true" /> Total penjualan
					</p>
					<p
						class="font-display mt-1 truncate text-2xl font-semibold tabular-nums"
					>
						{formatRupiah(summary?.totals.revenue ?? totals.totalPrice)}
					</p>
					<p class="text-xs font-medium opacity-70 tabular-nums">
						{(summary?.totals.foodQty ?? totals.foodCount) +
							(summary?.totals.drinkQty ?? totals.drinkCount)}
						item
					</p>
				</div>
			</section>

			{#if orders.length === 0}
				<div class="bg-card rounded-3xl border border-dashed p-8 text-center">
					<p class="font-display text-lg font-semibold">Belum ada pesanan</p>
					<p class="text-muted-foreground text-sm">
						Pesanan yang dicatat akan muncul di sini otomatis.
					</p>
				</div>
			{:else if activeGroups}
				<div class="space-y-4">
					{#each activeGroups as group (group.id)}
						<details
							open={group.orders.length > 0}
							class="elevation-1 group bg-card overflow-hidden rounded-2xl transition-colors"
						>
							<summary
								class="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-4 transition-colors select-none hover:bg-muted/40 [&::-webkit-details-marker]:hidden"
							>
								<div class="flex items-center gap-3">
									<span
										class="border-brand/30 bg-brand-soft/60 text-brand-ink grid size-9 shrink-0 place-items-center rounded-xl border"
									>
										{#if group.icon === 'food'}
											<IconToolsKitchen2 class="size-5" aria-hidden="true" />
										{:else if group.icon === 'drink'}
											<IconCoffee class="size-5" aria-hidden="true" />
										{:else}
											<IconUsers class="size-5" aria-hidden="true" />
										{/if}
									</span>
									<div>
										<h3 class="font-display text-base font-semibold">
											{group.title}
										</h3>
										{#if group.subtitle}
											<p class="text-muted-foreground text-xs font-medium">
												{group.subtitle}
											</p>
										{/if}
									</div>
								</div>
								<div class="flex flex-wrap items-center gap-2">
									<div
										class="flex flex-wrap items-center gap-1.5 text-xs font-medium tabular-nums"
									>
										<span class="rounded-lg border bg-muted/60 px-2 py-0.5">
											{group.summary.orderCount} pesanan
										</span>
										{#if group.summary.foodCount > 0}
											<span
												class="rounded-lg border border-orange-300 bg-orange-100/80 px-2 py-0.5 text-orange-950 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-200"
											>
												{group.summary.foodCount} porsi
											</span>
										{/if}
										{#if group.summary.drinkCount > 0}
											<span
												class="bg-success-soft/70 rounded-lg border border-emerald-300 px-2 py-0.5 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
											>
												{group.summary.drinkCount} cup
											</span>
										{/if}
										<span
											class="rounded-lg border border-primary/30 bg-primary/10 px-2 py-0.5 text-primary"
										>
											{formatRupiah(group.summary.totalPrice)}
										</span>
										{#if group.summary.doneCount > 0}
											<span
												class="rounded-lg bg-emerald-600 px-2 py-0.5 text-white"
											>
												{group.summary.doneCount} selesai
											</span>
										{/if}
									</div>
									<IconChevronDown
										class="size-5 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
										aria-hidden="true"
									/>
								</div>
							</summary>

							<div class="border-border border-t border-dashed p-4">
								{#if viewMode === 'list'}
									<ul class="grid gap-3 md:grid-cols-2">
										{#each group.orders as order (order.id)}
											{@render orderCard(order)}
										{/each}
									</ul>
								{:else}
									{@render ordersTable(group.orders)}
								{/if}
							</div>
						</details>
					{/each}
				</div>
			{:else if viewMode === 'list'}
				<ul class="grid gap-3 md:grid-cols-2">
					{#each sortedOrders as order (order.id)}
						{@render orderCard(order)}
					{/each}
				</ul>
			{:else}
				{@render ordersTable(sortedOrders)}
			{/if}
		{/if}
	</section>
</div>

<Dialog.Root bind:open={createOpen}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Catat pesanan baru</Dialog.Title>
			<Dialog.Description>
				Total harga dihitung otomatis oleh server berdasarkan jumlah item.
			</Dialog.Description>
		</Dialog.Header>

		<form class="flex flex-col gap-4" onsubmit={submitOrder}>
			<Field.FieldGroup>
				<Field.Field>
					<Field.FieldLabel for="bz-buyer">Nama pelanggan</Field.FieldLabel>
					<Input
						id="bz-buyer"
						bind:value={buyerName}
						placeholder="Siapa yang memesan?"
						required
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="bz-seller">Nama penjual</Field.FieldLabel>
					<Input
						id="bz-seller"
						bind:value={sellerName}
						placeholder="Siswa yang menerima pesanan"
						required
					/>
				</Field.Field>
				<div class="grid grid-cols-2 gap-3">
					<Field.Field>
						<Field.FieldLabel for="bz-food">Pangsit Sitt</Field.FieldLabel>
						<Input id="bz-food" type="number" min={0} bind:value={foodQty} />
					</Field.Field>
					<Field.Field>
						<Field.FieldLabel for="bz-drink">
							Es Lemon Tea Mager
						</Field.FieldLabel>
						<Input id="bz-drink" type="number" min={0} bind:value={drinkQty} />
					</Field.Field>
				</div>
				<Field.Field>
					<Field.FieldLabel for="bz-flavors">
						Varian rasa (pisahkan koma)
					</Field.FieldLabel>
					<Input
						id="bz-flavors"
						bind:value={flavorsText}
						placeholder="Pedas, Balado, Manis, Original"
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="bz-loc">
						Lokasi / Kelas (opsional)
					</Field.FieldLabel>
					<Input id="bz-loc" bind:value={location} />
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="bz-notes">Catatan (opsional)</Field.FieldLabel>
					<Textarea id="bz-notes" bind:value={notes} rows={2} />
				</Field.Field>
			</Field.FieldGroup>

			<Dialog.Footer>
				<Button
					type="button"
					variant="outline"
					disabled={saving}
					onclick={() => (createOpen = false)}
				>
					Batal
				</Button>
				<Button type="submit" disabled={saving}>
					{#if saving}
						<Spinner data-icon="inline-start" />
					{/if}
					Tambah pesanan
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>

<AlertDialog.Root
	open={pendingDelete !== null}
	onOpenChange={(open) => {
		if (!open) pendingDelete = null;
	}}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Hapus pesanan?</AlertDialog.Title>
			<AlertDialog.Description>
				Pesanan {pendingDelete?.customer} akan dihapus permanen. Tindakan ini
				tidak dapat dibatalkan.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={busyId !== null}>Batal</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={busyId !== null}
				onclick={() => {
					if (pendingDelete) {
						void deleteOrder(pendingDelete.id);
					}
					pendingDelete = null;
				}}
			>
				<IconTrash /> Hapus
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

{#if canCreate}
	<FloatingActionButton label="Tambah" onclick={() => (createOpen = true)} />
{/if}
