<script lang="ts">
	import IconChevronDown from '@tabler/icons-svelte-runes/icons/chevron-down';
	import IconCoffee from '@tabler/icons-svelte-runes/icons/coffee';
	import IconLock from '@tabler/icons-svelte-runes/icons/lock';
	import IconRefresh from '@tabler/icons-svelte-runes/icons/refresh';
	import IconToolsKitchen2 from '@tabler/icons-svelte-runes/icons/tools-kitchen-2';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconUsers from '@tabler/icons-svelte-runes/icons/users';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import FloatingActionButton from '#lib/components/shared/FloatingActionButton.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import BazaarOrderCard from '#lib/features/bazaar/BazaarOrderCard.svelte';
	import BazaarOrderDialog from '#lib/features/bazaar/BazaarOrderDialog.svelte';
	import BazaarOrdersTable from '#lib/features/bazaar/BazaarOrdersTable.svelte';
	import BazaarSummaryCards from '#lib/features/bazaar/BazaarSummaryCards.svelte';
	import BazaarToolbar from '#lib/features/bazaar/BazaarToolbar.svelte';
	import {
		type BazaarOrder,
		type BazaarSummary,
		buildItemGroups,
		buildSellerGroups,
		defaultSortDir,
		type GroupBy,
		type OrderGroup,
		type SortDir,
		type SortKey,
		sortOrderList,
		summarizeOrders,
	} from '#lib/features/bazaar/bazaar-utils.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { debounce } from '#lib/utils/debounce.js';
	import { formatRupiah, formatWibTime } from '#lib/utils/format.js';
	import { can } from '#lib/utils/permissions.js';

	const BAZAAR_READ_ONLY = true;

	const auth = getAuthContext();
	const gamification = getGamificationContext();

	let orders = $state<BazaarOrder[]>([]);
	let ordersLoading = $state(true);
	let summary = $state<BazaarSummary | null>(null);
	let summaryLoading = $state(true);
	let viewMode = $state<'list' | 'table'>('list');
	let groupBy = $state<GroupBy>('none');
	let sortKey = $state<SortKey>('createdAt');
	let sortDir = $state<SortDir>('desc');
	let search = $state('');
	let syncedAt = $state<Date | null>(null);
	let error = $state<string | null>(null);
	let createOpen = $state(false);
	let busyId = $state<string | null>(null);
	let pendingDelete = $state<{ id: string; customer: string } | null>(null);

	let canCreate = $derived(
		!BAZAAR_READ_ONLY &&
			can(
				auth.user?.role,
				auth.user?.effectivePermissions,
				'activities.create',
			),
	);
	let canUpdate = $derived(
		!BAZAAR_READ_ONLY &&
			can(
				auth.user?.role,
				auth.user?.effectivePermissions,
				'activities.update',
			),
	);
	let canDelete = $derived(
		!BAZAAR_READ_ONLY &&
			can(
				auth.user?.role,
				auth.user?.effectivePermissions,
				'activities.delete',
			),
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

	async function loadOrders() {
		ordersLoading = true;
		error = null;
		try {
			const res = await api.activities.bazaar.orders.get({
				query: {
					limit: 100,
					...(search.trim() ? { search: search.trim() } : {}),
				},
			});
			orders = unwrapApi(res).data as BazaarOrder[];
			syncedAt = new Date();
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Data bazar belum bisa dimuat.';
		} finally {
			ordersLoading = false;
		}
	}

	async function loadSummary() {
		summaryLoading = true;
		try {
			const res = await api.activities.bazaar.summary.get();
			summary = unwrapApi(res).data as BazaarSummary;
		} catch {
			// Summary falls back to locally computed totals.
		} finally {
			summaryLoading = false;
		}
	}

	function loadAll() {
		void loadOrders();
		void loadSummary();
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
			loadAll();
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
			loadAll();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Pesanan gagal dihapus.',
			);
		} finally {
			busyId = null;
		}
	}

	const debouncedLoadOrders = debounce(() => {
		void loadOrders();
	}, 500);

	onMount(() => {
		loadAll();
		return () => debouncedLoadOrders.cancel();
	});
</script>

<Seo
	title="Pesanan Bazzar"
	description="Catatan pesanan dan ringkasan penjualan bazar kelas XI RPL."
	noindex
/>

<div class="space-y-6">
	<PageHero
		pill="Bazaar"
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
				{#if BAZAAR_READ_ONLY}
					Halaman pesanan bazzar dikunci (hanya lihat).
				{:else}
					Halaman bazzar hanya lihat. Hubungi pengurus kelas untuk menambah,
					mengubah, atau menghapus pesanan.
				{/if}
			</span>
		</div>
	{/if}

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={loadAll}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{/if}

	<section class="space-y-4" aria-labelledby="bazzar-list-title">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<div>
				<h2
					id="bazzar-list-title"
					class="font-display text-xl font-semibold tracking-tight md:text-2xl"
				>
					Daftar pesanan
				</h2>
				<p
					class="text-muted-foreground flex items-center gap-1.5 text-sm font-medium"
				>
					<IconRefresh
						class={cn('size-4', ordersLoading && 'animate-spin')}
						aria-hidden="true"
					/>
					{#if syncedAt}
						Diperbarui {formatWibTime(syncedAt)} · {orders.length} pesanan
					{:else}
						Memuat
					{/if}
				</p>
			</div>

			<BazaarToolbar
				bind:search
				bind:sortKey
				bind:sortDir
				bind:groupBy
				bind:viewMode
				{canCreate}
				onSearchInput={() => debouncedLoadOrders()}
				onSearchClear={() => {
					debouncedLoadOrders.cancel();
					search = '';
					void loadOrders();
				}}
				onCreate={() => (createOpen = true)}
			/>
		</div>

		<BazaarSummaryCards
			{summary}
			{totals}
			orderCount={orders.length}
			loading={summaryLoading}
		/>

		{#if ordersLoading && orders.length === 0}
			<div
				class="grid gap-3 md:grid-cols-2"
				role="status"
				aria-label="Memuat pesanan bazzar"
			>
				{#each [0, 1, 2, 3] as i (i)}
					<Skeleton class="h-44 rounded-2xl" />
				{/each}
			</div>
		{:else}
			{#key `${groupBy}-${viewMode}-${sortKey}-${sortDir}`}
				<div class="anim-enter">
					{#if orders.length === 0}
						<div
							class="bg-card rounded-3xl border border-dashed p-8 text-center"
						>
							<p class="font-display text-lg font-semibold">
								Belum ada pesanan
							</p>
							<p class="text-muted-foreground text-sm">
								Pesanan yang dicatat akan muncul di sini otomatis.
							</p>
						</div>
					{:else if activeGroups}
						<div class="space-y-4">
							{#each activeGroups as group (group.id)}
								<details
									open={group.orders.length > 0}
									class="border border-border group bg-card overflow-hidden rounded-2xl transition-colors"
								>
									<summary
										class="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-4 transition-colors select-none hover:bg-muted/40 [&::-webkit-details-marker]:hidden"
									>
										<div class="flex items-center gap-3">
											<span
												class="border-brand/30 bg-brand-soft/60 text-brand-ink grid size-9 shrink-0 place-items-center rounded-xl border"
											>
												{#if group.icon === 'food'}
													<IconToolsKitchen2
														class="size-5"
														aria-hidden="true"
													/>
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
														class="rounded-lg border border-streak/50 bg-warning-soft/80 px-2 py-0.5 text-warning-ink"
													>
														{group.summary.foodCount} porsi
													</span>
												{/if}
												{#if group.summary.drinkCount > 0}
													<span
														class="rounded-lg border border-success/50 bg-success-soft/80 px-2 py-0.5 text-success-ink"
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
														class="rounded-lg bg-success px-2 py-0.5 text-success-fg"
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

									<div class="border-border border-t p-4">
										{#if viewMode === 'list'}
											<ul class="grid gap-3 md:grid-cols-2">
												{#each group.orders as order (order.id)}
													<BazaarOrderCard
														{order}
														{canUpdate}
														{canDelete}
														busy={busyId === order.id}
														onToggleDone={(item) => void toggleDone(item)}
														onRequestDelete={(target) =>
															(pendingDelete = target)}
													/>
												{/each}
											</ul>
										{:else}
											<BazaarOrdersTable
												items={group.orders}
												{sortKey}
												{sortDir}
												{canUpdate}
												{canDelete}
												{busyId}
												onSort={handleSort}
												onToggleDone={(item) => void toggleDone(item)}
												onRequestDelete={(target) => (pendingDelete = target)}
											/>
										{/if}
									</div>
								</details>
							{/each}
						</div>
					{:else if viewMode === 'list'}
						<ul class="grid gap-3 md:grid-cols-2">
							{#each sortedOrders as order (order.id)}
								<BazaarOrderCard
									{order}
									{canUpdate}
									{canDelete}
									busy={busyId === order.id}
									onToggleDone={(item) => void toggleDone(item)}
									onRequestDelete={(target) => (pendingDelete = target)}
								/>
							{/each}
						</ul>
					{:else}
						<BazaarOrdersTable
							items={sortedOrders}
							{sortKey}
							{sortDir}
							{canUpdate}
							{canDelete}
							{busyId}
							onSort={handleSort}
							onToggleDone={(item) => void toggleDone(item)}
							onRequestDelete={(target) => (pendingDelete = target)}
						/>
					{/if}
				</div>
			{/key}
		{/if}
	</section>
</div>

<BazaarOrderDialog bind:open={createOpen} onCreated={loadAll} />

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
