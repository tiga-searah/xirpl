<script lang="ts">
	import IconCalendarEvent from '@tabler/icons-svelte-runes/icons/calendar-event';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import DatePicker from '#lib/components/shared/DatePicker.svelte';
	import MonthPicker from '#lib/components/shared/MonthPicker.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { formatRupiah, formatWibShortDate } from '#lib/utils/format.js';
	import { can } from '#lib/utils/permissions.js';
	import type { TreasuryDuesMatrix, TreasuryMatrixWeek } from './types.js';

	let {
		refreshKey = 0,
		onUpdated,
	}: { refreshKey?: number; onUpdated?: () => void } = $props();

	const auth = getAuthContext();
	const currentMonth = new Date(Date.now() + 7 * 60 * 60 * 1000)
		.toISOString()
		.slice(0, 7);

	let month = $state(currentMonth);
	let search = $state('');
	let matrix = $state<TreasuryDuesMatrix | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);

	let overrideWeek = $state<TreasuryMatrixWeek | null>(null);
	let overrideDate = $state('');
	let overrideReason = $state('');
	let savingOverride = $state(false);

	let canOverrideWeek = $derived(
		can(
			auth.user?.role,
			auth.user?.effectivePermissions,
			'treasury.settings.update',
		),
	);

	let renderedStudents = $derived.by(() => {
		const keyword = search.trim().toLowerCase();
		const list = matrix?.students ?? [];
		const weeks = matrix?.weeks ?? [];
		const filtered = keyword
			? list.filter(
					(item) =>
						item.user.displayName.toLowerCase().includes(keyword) ||
						item.user.username.toLowerCase().includes(keyword),
				)
			: list;
		return filtered.map((row) => ({
			...row,
			cells: weeks.map((week) => ({
				key: `${week.year}-${week.week}`,
				status: getDueStatus(row.dues, week.year, week.week),
			})),
		}));
	});

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.treasury.dues.get({ query: { month } });
			matrix = unwrapApi(response).data as TreasuryDuesMatrix;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Matriks kas belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	function openOverride(week: TreasuryMatrixWeek) {
		overrideWeek = week;
		overrideDate = week.kasDate;
		overrideReason = week.reason ?? '';
	}

	async function saveOverride(event: SubmitEvent) {
		event.preventDefault();
		if (!overrideWeek) return;
		savingOverride = true;
		try {
			unwrapApi(
				await api.treasury
					.weeks({ year: overrideWeek.year })({ week: overrideWeek.week })
					.put({
						kasDate: overrideDate,
						reason: overrideReason.trim() || null,
					}),
			);
			toast.success('Jadwal kas minggu ini diperbarui.');
			overrideWeek = null;
			await load();
			onUpdated?.();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Jadwal kas gagal diubah.',
			);
		} finally {
			savingOverride = false;
		}
	}

	async function resetOverride() {
		if (!overrideWeek) return;
		savingOverride = true;
		try {
			unwrapApi(
				await api.treasury
					.weeks({ year: overrideWeek.year })({ week: overrideWeek.week })
					.delete(),
			);
			toast.success('Jadwal kas dikembalikan ke default.');
			overrideWeek = null;
			await load();
			onUpdated?.();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal mereset jadwal kas.',
			);
		} finally {
			savingOverride = false;
		}
	}

	function getDueStatus(
		dues: TreasuryDuesMatrix['students'][number]['dues'],
		year: number,
		week: number,
	) {
		return (
			dues.find((item) => item.periodYear === year && item.periodWeek === week)
				?.status ?? 'unpaid'
		);
	}

	$effect(() => {
		void month;
		void refreshKey;
		void load();
	});
</script>

<div class="flex flex-col gap-4">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-wrap items-center gap-2">
			<MonthPicker
				bind:value={month}
				ariaLabel="Pilih bulan kas"
				class="w-44"
			/>
			<Input
				type="search"
				bind:value={search}
				placeholder="Cari nama siswa..."
				class="w-56"
			/>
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
	{:else if loading && !matrix}
		<Skeleton class="h-72 w-full rounded-2xl" />
	{:else if matrix}
		<div class="overflow-x-auto rounded-2xl border-2 border-border bg-card">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head class="min-w-48">Siswa</Table.Head>
						{#each matrix.weeks as week (`${week.year}-${week.week}`)}
							<Table.Head class="text-center whitespace-nowrap">
								{#if canOverrideWeek}
									<button
										type="button"
										onclick={() => openOverride(week)}
										class="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-xs font-bold hover:bg-muted"
									>
										<IconCalendarEvent class="size-3.5" />
										M{week.week}
									</button>
								{:else}
									<span>M{week.week}</span>
								{/if}
								<p class="text-muted-foreground text-[11px] font-medium">
									{formatWibShortDate(week.kasDate)}
									{#if week.isOverride}
										· ubah
									{/if}
								</p>
							</Table.Head>
						{/each}
						<Table.Head class="text-right">Tunggakan</Table.Head>
						<Table.Head class="text-right">Saldo Lebih</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each renderedStudents as row (row.user.id)}
						<Table.Row>
							<Table.Cell>
								<a
									href={`/users/${row.user.username}`}
									class="flex items-center gap-2.5 font-semibold text-foreground hover:text-brand-ink"
								>
									<UserAvatar
										name={row.user.displayName}
										src={row.user.avatarUrl}
										size="sm"
									/>
									<span class="truncate">{row.user.displayName}</span>
								</a>
							</Table.Cell>
							{#each row.cells as cell (cell.key)}
								<Table.Cell class="text-center">
									{#if cell.status === 'paid'}
										<Badge variant="success">Lunas</Badge>
									{:else if cell.status === 'partial'}
										<Badge variant="warning">Cicil</Badge>
									{:else}
										<Badge variant="outline">Belum</Badge>
									{/if}
								</Table.Cell>
							{/each}
							<Table.Cell class="text-right font-semibold tabular-nums">
								{row.totalOwed > 0 ? formatRupiah(row.totalOwed) : '—'}
							</Table.Cell>
							<Table.Cell
								class="text-right font-semibold text-success-ink tabular-nums"
							>
								{row.creditBalance > 0 ? formatRupiah(row.creditBalance) : '—'}
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</div>
	{/if}
</div>

<Dialog.Root
	open={overrideWeek !== null}
	onOpenChange={(isOpen) => {
		if (!isOpen) overrideWeek = null;
	}}
>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>
				Ubah Tanggal Kas Minggu {overrideWeek?.week ?? ''}
			</Dialog.Title>
			<Dialog.Description>
				Geser tanggal penagihan minggu ini (boleh melewati hari Minggu jika
				diperlukan).
			</Dialog.Description>
		</Dialog.Header>

		<form class="flex flex-col gap-4" onsubmit={saveOverride}>
			<Field.FieldGroup>
				<Field.Field>
					<Field.FieldLabel for="override-date">Tanggal Kas</Field.FieldLabel>
					<DatePicker id="override-date" bind:value={overrideDate} />
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="override-reason"
						>Alasan (opsional)</Field.FieldLabel
					>
					<Textarea id="override-reason" bind:value={overrideReason} rows={2} />
				</Field.Field>
			</Field.FieldGroup>

			<Dialog.Footer class="flex flex-wrap justify-between gap-2">
				{#if overrideWeek?.isOverride}
					<Button
						type="button"
						variant="outline"
						disabled={savingOverride}
						onclick={resetOverride}
					>
						Reset Default
					</Button>
				{/if}
				<div class="flex gap-2">
					<Button
						type="button"
						variant="outline"
						disabled={savingOverride}
						onclick={() => (overrideWeek = null)}
					>
						Batal
					</Button>
					<Button type="submit" disabled={savingOverride}>
						{#if savingOverride}
							<Spinner data-icon="inline-start" />
						{/if}
						Simpan
					</Button>
				</div>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
