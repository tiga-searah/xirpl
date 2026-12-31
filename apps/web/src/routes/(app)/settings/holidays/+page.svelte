<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconCalendarOff from '@tabler/icons-svelte-runes/icons/calendar-off';
	import IconChevronLeft from '@tabler/icons-svelte-runes/icons/chevron-left';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconRefresh from '@tabler/icons-svelte-runes/icons/refresh';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import DateRangePicker from '#lib/components/shared/DateRangePicker.svelte';
	import FloatingActionButton from '#lib/components/shared/FloatingActionButton.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { formatWibShortDate } from '#lib/utils/format.js';
	import { can } from '#lib/utils/permissions.js';

	type HolidayItem = Treaty.Data<typeof api.holidays.get>['data'][number];

	interface HolidayGroup {
		key: string;
		ids: string[];
		startDate: string;
		endDate: string;
		name: string;
		source: 'api' | 'manual';
		dayCount: number;
	}

	function toDateKey(value: Date | string): string {
		if (typeof value === 'string') return value.slice(0, 10);
		return new Date(value.getTime() + 7 * 60 * 60 * 1000)
			.toISOString()
			.slice(0, 10);
	}

	function isNextDay(prevDate: string, nextDate: string): boolean {
		const prev = new Date(`${prevDate}T00:00:00Z`).getTime();
		const next = new Date(`${nextDate}T00:00:00Z`).getTime();
		return Math.round((next - prev) / 86_400_000) === 1;
	}

	function groupHolidays(items: HolidayItem[]): HolidayGroup[] {
		const groups: HolidayGroup[] = [];
		for (const item of items) {
			const dateKey = toDateKey(item.date as Date | string);
			if (item.source === 'manual') {
				const match = [...groups]
					.reverse()
					.find(
						(g) =>
							g.source === 'manual' &&
							g.name === item.name &&
							isNextDay(g.endDate, dateKey),
					);
				if (match) {
					match.endDate = dateKey;
					match.ids.push(item.id);
					match.dayCount += 1;
					continue;
				}
			}
			groups.push({
				key: item.id,
				ids: [item.id],
				startDate: dateKey,
				endDate: dateKey,
				name: item.name,
				source: item.source,
				dayCount: 1,
			});
		}
		return groups;
	}

	const auth = getAuthContext();
	const currentYear = String(new Date().getFullYear());

	let canCreate = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'holidays.create'),
	);
	let canDelete = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'holidays.delete'),
	);

	let year = $state(currentYear);
	let yearOptions = $derived.by(() => {
		const center = Number(currentYear);
		const selected = Number(year);
		const min = Math.min(center - 5, selected - 1);
		const max = Math.max(center + 5, selected + 1);
		return Array.from({ length: max - min + 1 }, (_, i) => String(min + i));
	});
	let holidays = $state<HolidayItem[]>([]);
	let groupedHolidays = $derived(groupHolidays(holidays));
	let loading = $state(true);
	let syncing = $state(false);
	let error = $state<string | null>(null);
	let createOpen = $state(false);
	let newStartDate = $state('');
	let newEndDate = $state('');
	let newName = $state('');
	let saving = $state(false);
	let deleteTarget = $state<HolidayGroup | null>(null);
	let deleting = $state(false);

	function changeYear(delta: number) {
		year = String(Number(year) + delta);
		void load();
	}

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.holidays.get({ query: { year } });
			holidays = unwrapApi(response).data;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Daftar hari libur belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function syncNational() {
		syncing = true;
		try {
			unwrapApi(await api.holidays.fetch.post({ year }));
			toast.success(`Hari libur nasional ${year} disinkronkan.`);
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Sinkronisasi gagal.',
			);
		} finally {
			syncing = false;
		}
	}

	async function addHoliday(event: SubmitEvent) {
		event.preventDefault();
		const startDate = newStartDate.trim();
		const endDate = newEndDate.trim();
		const name = newName.trim();
		if (!startDate || !name) return;
		if (endDate && endDate < startDate) {
			toast.error('Tanggal selesai tidak boleh sebelum tanggal mulai.');
			return;
		}
		saving = true;
		try {
			if (endDate && endDate > startDate) {
				const res = unwrapApi(
					await api.holidays.range.post({ startDate, endDate, name }),
				).data;
				toast.success(
					res.skipped > 0
						? `${res.created} hari libur ditambahkan (${res.skipped} dilewati).`
						: `${res.created} hari libur ditambahkan.`,
				);
			} else {
				unwrapApi(await api.holidays.post({ date: startDate, name }));
				toast.success('Hari libur manual ditambahkan.');
			}
			createOpen = false;
			newStartDate = '';
			newEndDate = '';
			newName = '';
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menambah hari libur.',
			);
		} finally {
			saving = false;
		}
	}

	async function confirmDeleteHoliday() {
		if (!deleteTarget) return;
		deleting = true;
		try {
			if (deleteTarget.ids.length > 1) {
				const res = unwrapApi(
					await api.holidays.range.delete({ ids: deleteTarget.ids }),
				).data;
				toast.success(
					`${res.deletedCount} hari libur "${deleteTarget.name}" dihapus.`,
				);
			} else {
				unwrapApi(await api.holidays({ id: deleteTarget.ids[0] }).delete());
				toast.success(`Hari libur "${deleteTarget.name}" dihapus.`);
			}
			deleteTarget = null;
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menghapus hari libur.',
			);
		} finally {
			deleting = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<Seo
	title="Hari Libur"
	description="Pengaturan hari libur kelas XI RPL untuk presensi dan kas."
	noindex
/>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Holidays"
		title="Kalender Hari Libur"
		desc="Daftar hari libur nasional dan sekolah untuk penyesuaian mode absen & kas"
	>
		{#snippet actions()}
			{#if canCreate}
				<Button
					variant="outline"
					size="icon"
					disabled={syncing}
					aria-label="Sinkron hari libur"
					title="Sinkron"
					onclick={syncNational}
				>
					{#if syncing}
						<Spinner />
					{:else}
						<IconRefresh />
					{/if}
				</Button>
			{/if}
		{/snippet}
		<div class="flex flex-wrap items-center gap-2">
			<fieldset
				class="elevation-2 flex h-8.5 items-center overflow-hidden rounded-lg border-2 border-border bg-card [--ledge-color:var(--ledge)]"
				aria-label="Pilih tahun"
			>
				<Button
					variant="ghost"
					size="icon-sm"
					class="h-full w-8 rounded-none border-0"
					aria-label="Tahun sebelumnya"
					disabled={loading}
					onclick={() => changeYear(-1)}
				>
					<IconChevronLeft class="size-4" />
				</Button>
				<Select.Root
					type="single"
					value={year}
					disabled={loading}
					onValueChange={(next) => {
						if (next && next !== year) {
							year = next;
							void load();
						}
					}}
				>
					<Select.Trigger
						aria-label="Pilih tahun"
						class="font-display h-full min-w-20 justify-center rounded-none border-0 bg-transparent px-2 text-[13px] font-bold text-foreground tabular-nums shadow-none!"
					>
						{year}
					</Select.Trigger>
					<Select.Content class="max-h-60">
						<Select.Group>
							{#each yearOptions as opt (opt)}
								<Select.Item value={opt} label={opt}>{opt}</Select.Item>
							{/each}
						</Select.Group>
					</Select.Content>
				</Select.Root>
				<Button
					variant="ghost"
					size="icon-sm"
					class="h-full w-8 rounded-none border-0"
					aria-label="Tahun berikutnya"
					disabled={loading}
					onclick={() => changeYear(1)}
				>
					<IconChevronRight class="size-4" />
				</Button>
			</fieldset>
			{#if canCreate}
				<Button
					variant="outline"
					class="hidden sm:inline-flex"
					disabled={syncing}
					onclick={syncNational}
				>
					{#if syncing}
						<Spinner data-icon="inline-start" />
					{:else}
						<IconRefresh data-icon="inline-start" />
					{/if}
					Sinkron
				</Button>
				<Button
					class="hidden md:inline-flex"
					onclick={() => (createOpen = true)}
				>
					<IconPlus data-icon="inline-start" stroke={1.75} />
					Tambah
				</Button>
			{/if}
		</div>
	</PageHero>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && holidays.length === 0}
		<Skeleton class="h-64 w-full rounded-2xl" />
	{:else if groupedHolidays.length === 0}
		<Empty.Root class="border-y border-dashed border-border py-12">
			<Empty.Header>
				<Empty.Media variant="icon"><IconCalendarOff /></Empty.Media>
				<Empty.Title>Belum ada hari libur {year}</Empty.Title>
				<Empty.Description>
					Tekan Sinkron untuk menarik libur nasional atau tambahkan secara
					manual.
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<Table.Root>
			<Table.Header>
				<Table.Row class="border-b border-border bg-muted/40 hover:bg-muted/40">
					<Table.Head>Tanggal</Table.Head>
					<Table.Head>Nama Libur</Table.Head>
					<Table.Head>Sumber</Table.Head>
					{#if canDelete}
						<Table.Head class="w-12"></Table.Head>
					{/if}
				</Table.Row>
			</Table.Header>
			<Table.Body class="divide-y divide-border/60">
				{#each groupedHolidays as group (group.key)}
					<Table.Row class="transition-colors hover:bg-muted/35">
						<Table.Cell class="font-semibold whitespace-nowrap tabular-nums">
							{#if group.dayCount > 1}
								<span>
									{formatWibShortDate(group.startDate)} –
									{formatWibShortDate(group.endDate)}
								</span>
								<span class="ml-1.5 text-xs font-medium text-muted-foreground">
									({group.dayCount} hari)
								</span>
							{:else}
								{formatWibShortDate(group.startDate)}
							{/if}
						</Table.Cell>
						<Table.Cell>{group.name}</Table.Cell>
						<Table.Cell>
							<span
								class={group.source === 'manual'
									? 'text-xs font-medium text-warning-ink'
									: 'text-xs font-medium text-muted-foreground'}
							>
								{group.source === 'manual' ? 'Manual' : 'Nasional'}
							</span>
						</Table.Cell>
						{#if canDelete}
							<Table.Cell>
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label={group.dayCount > 1
										? 'Hapus rentang hari libur'
										: 'Hapus hari libur'}
									onclick={() => (deleteTarget = group)}
								>
									<IconTrash />
								</Button>
							</Table.Cell>
						{/if}
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	{/if}
</div>

<Dialog.Root bind:open={createOpen}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Tambah Hari Libur Manual</Dialog.Title>
		</Dialog.Header>
		<form class="flex flex-col gap-4" onsubmit={addHoliday}>
			<Field.FieldGroup>
				<Field.Field>
					<Field.FieldLabel for="hol-date-range">
						Tanggal
						<span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<DateRangePicker
						id="hol-date-range"
						bind:startDate={newStartDate}
						bind:endDate={newEndDate}
						clearable
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="hol-name">
						Nama Hari Libur
						<span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<Input
						id="hol-name"
						bind:value={newName}
						placeholder="Liburan Akhir Semester"
						required
					/>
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

<AlertDialog.Root
	open={deleteTarget !== null}
	onOpenChange={(isOpen) => {
		if (!isOpen) deleteTarget = null;
	}}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>
				{deleteTarget && deleteTarget.dayCount > 1
					? `Hapus ${deleteTarget.dayCount} hari libur?`
					: 'Hapus hari libur?'}
			</AlertDialog.Title>
			<AlertDialog.Description>
				{#if deleteTarget && deleteTarget.dayCount > 1}
					Rentang hari libur "{deleteTarget.name}" ({formatWibShortDate(
						deleteTarget.startDate,
					)}
					– {formatWibShortDate(deleteTarget.endDate)}) akan dihapus dari
					kalender.
				{:else if deleteTarget}
					Hari libur "{deleteTarget.name}" ({formatWibShortDate(
						deleteTarget.startDate,
					)}) akan dihapus dari kalender.
				{/if}
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={deleting}>Batal</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={deleting}
				onclick={confirmDeleteHoliday}
			>
				{#if deleting}
					<Spinner data-icon="inline-start" />
				{/if}
				Hapus
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
