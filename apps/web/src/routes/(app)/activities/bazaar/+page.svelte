<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconLayoutList from '@tabler/icons-svelte-runes/icons/layout-list';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import FloatingActionButton from '#lib/components/shared/FloatingActionButton.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';
	import { formatRupiah } from '#lib/utils/format.js';
	import { can } from '#lib/utils/permissions.js';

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
	}

	const auth = getAuthContext();
	const gamification = getGamificationContext();

	let orders = $state<BazaarOrder[]>([]);
	let summary = $state<BazaarSummary | null>(null);
	let search = $state('');
	let doneFilter = $state('all');
	let loading = $state(true);
	let error = $state<string | null>(null);
	let createOpen = $state(false);
	let saving = $state(false);
	let busyId = $state<string | null>(null);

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

<svelte:head>
	<title>Bazar · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Bazar"
		title="Bazar XI RPL"
		desc="Rekap pesanan makanan & minuman, status pengantaran, serta total omzet kelas."
	/>

	{#if summary}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
			<Card.Root>
				<Card.Header class="pb-1">
					<Card.Description>Total Omzet</Card.Description>
					<Card.Title
						class="font-display text-2xl text-success-ink tabular-nums"
					>
						{formatRupiah(summary.totals.revenue)}
					</Card.Title>
				</Card.Header>
			</Card.Root>
			<Card.Root>
				<Card.Header class="pb-1">
					<Card.Description>Pesanan Selesai</Card.Description>
					<Card.Title class="font-display text-2xl tabular-nums">
						{summary.totals.doneOrders} / {summary.totals.orders}
					</Card.Title>
				</Card.Header>
			</Card.Root>
			<Card.Root>
				<Card.Header class="pb-1">
					<Card.Description>Total Makanan</Card.Description>
					<Card.Title class="font-display text-2xl tabular-nums">
						{summary.totals.foodQty} pcs
					</Card.Title>
				</Card.Header>
			</Card.Root>
			<Card.Root>
				<Card.Header class="pb-1">
					<Card.Description>Total Minuman</Card.Description>
					<Card.Title class="font-display text-2xl tabular-nums">
						{summary.totals.drinkQty} pcs
					</Card.Title>
				</Card.Header>
			</Card.Root>
		</div>
	{/if}

	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-wrap items-center gap-2">
			<Input
				type="search"
				bind:value={search}
				placeholder="Cari pembeli / penjual..."
				class="w-56"
				onchange={() => void load()}
			/>
			<ToggleGroup.Root
				type="single"
				value={doneFilter}
				onValueChange={(value) => {
					if (!value) return;
					doneFilter = value;
					void load();
				}}
				variant="outline"
				size="sm"
				aria-label="Filter status pesanan"
			>
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<ToggleGroup.Item {...props} value="all" aria-label="Semua">
								<IconLayoutList stroke={2} />
							</ToggleGroup.Item>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>Semua</Tooltip.Content>
				</Tooltip.Root>
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<ToggleGroup.Item {...props} value="pending" aria-label="Proses">
								<IconClock stroke={2} />
							</ToggleGroup.Item>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>Proses</Tooltip.Content>
				</Tooltip.Root>
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<ToggleGroup.Item {...props} value="done" aria-label="Selesai">
								<IconCheck stroke={2} />
							</ToggleGroup.Item>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>Selesai</Tooltip.Content>
				</Tooltip.Root>
			</ToggleGroup.Root>
		</div>
	</div>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && orders.length === 0}
		<Skeleton class="h-64 w-full rounded-2xl" />
	{:else if orders.length === 0}
		<Empty.Root class="rounded-2xl border-2 border-dashed border-border py-10">
			<Empty.Header>
				<XiRplMascot pose="cozy" size={140} class="h-auto w-full max-w-36" />
				<Empty.Title>Belum ada pesanan</Empty.Title>
				<Empty.Description
					>Pesanan bazar akan tampil di sini.</Empty.Description
				>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div class="overflow-x-auto rounded-2xl border-2 border-border bg-card">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Pembeli</Table.Head>
						<Table.Head>Penjual</Table.Head>
						<Table.Head>Makan / Minum</Table.Head>
						<Table.Head>Harga</Table.Head>
						<Table.Head>Status</Table.Head>
						{#if canUpdate || canDelete}
							<Table.Head class="text-right">Aksi</Table.Head>
						{/if}
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each orders as order (order.id)}
						<Table.Row>
							<Table.Cell class="font-semibold">
								{order.buyerName}
								{#if order.location}
									<p class="text-muted-foreground text-xs font-normal">
										{order.location}
									</p>
								{/if}
							</Table.Cell>
							<Table.Cell>{order.sellerName}</Table.Cell>
							<Table.Cell class="text-sm tabular-nums">
								{order.foodQty} makan · {order.drinkQty} minum
							</Table.Cell>
							<Table.Cell class="font-bold tabular-nums">
								{formatRupiah(order.price)}
							</Table.Cell>
							<Table.Cell>
								<Badge variant={order.done ? 'success' : 'warning'}>
									{order.done ? 'Selesai' : 'Proses'}
								</Badge>
							</Table.Cell>
							{#if canUpdate || canDelete}
								<Table.Cell class="text-right">
									<div class="inline-flex items-center gap-1">
										{#if canUpdate}
											<Button
												variant="ghost"
												size="icon-sm"
												disabled={busyId === order.id}
												aria-label="Ubah status selesai"
												onclick={() => toggleDone(order)}
											>
												<IconCheck />
											</Button>
										{/if}
										{#if canDelete}
											<Button
												variant="ghost"
												size="icon-sm"
												disabled={busyId === order.id}
												aria-label="Hapus pesanan"
												onclick={() => deleteOrder(order.id)}
											>
												<IconTrash />
											</Button>
										{/if}
									</div>
								</Table.Cell>
							{/if}
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</div>
	{/if}
</div>

<Dialog.Root bind:open={createOpen}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Tambah Pesanan Bazar</Dialog.Title>
			<Dialog.Description>
				Total harga dihitung otomatis oleh server berdasarkan jumlah item.
			</Dialog.Description>
		</Dialog.Header>

		<form class="flex flex-col gap-4" onsubmit={submitOrder}>
			<Field.FieldGroup>
				<Field.Field>
					<Field.FieldLabel for="bz-buyer">Nama Pembeli</Field.FieldLabel>
					<Input id="bz-buyer" bind:value={buyerName} required />
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="bz-seller">Nama Penjual</Field.FieldLabel>
					<Input id="bz-seller" bind:value={sellerName} required />
				</Field.Field>
				<div class="grid grid-cols-2 gap-3">
					<Field.Field>
						<Field.FieldLabel for="bz-food">Makanan (qty)</Field.FieldLabel>
						<Input id="bz-food" type="number" min={0} bind:value={foodQty} />
					</Field.Field>
					<Field.Field>
						<Field.FieldLabel for="bz-drink">Minuman (qty)</Field.FieldLabel>
						<Input id="bz-drink" type="number" min={0} bind:value={drinkQty} />
					</Field.Field>
				</div>
				<Field.Field>
					<Field.FieldLabel for="bz-flavors">
						Varian Rasa (pisahkan koma)
					</Field.FieldLabel>
					<Input
						id="bz-flavors"
						bind:value={flavorsText}
						placeholder="Balado, Original"
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="bz-loc"
						>Lokasi / Kelas (opsional)</Field.FieldLabel
					>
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
					Simpan
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>

{#if canCreate}
	<FloatingActionButton label="Tambah" onclick={() => (createOpen = true)} />
{/if}
