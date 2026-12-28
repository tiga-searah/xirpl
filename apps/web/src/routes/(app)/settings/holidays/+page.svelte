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
	import DatePicker from '#lib/components/shared/DatePicker.svelte';
	import FloatingActionButton from '#lib/components/shared/FloatingActionButton.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { formatWibShortDate } from '#lib/utils/format.js';
	import { can } from '#lib/utils/permissions.js';

	const auth = getAuthContext();
	const currentYear = String(new Date().getFullYear());

	let canCreate = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'holidays.create'),
	);
	let canDelete = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'holidays.delete'),
	);

	let year = $state(currentYear);
	let holidays = $state<HolidayItem[]>([]);
	let loading = $state(true);
	let syncing = $state(false);
	let error = $state<string | null>(null);
	let createOpen = $state(false);
	let newDate = $state('');
	let newName = $state('');
	let saving = $state(false);
	let deleteTarget = $state<HolidayItem | null>(null);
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
		saving = true;
		try {
			unwrapApi(
				await api.holidays.post({ date: newDate, name: newName.trim() }),
			);
			toast.success('Hari libur manual ditambahkan.');
			createOpen = false;
			newDate = '';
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
			unwrapApi(await api.holidays({ id: deleteTarget.id }).delete());
			toast.success(`Hari libur "${deleteTarget.name}" dihapus.`);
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

	type HolidayItem = Treaty.Data<typeof api.holidays.get>['data'][number];
</script>

<svelte:head>
	<title>Hari Libur | XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Holidays"
		title="Kalender Hari Libur"
		desc="Daftar hari libur nasional dan sekolah untuk penyesuaian mode absen"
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
				<span
					class="font-display min-w-14 text-center text-[13px] font-bold text-foreground tabular-nums"
				>
					{year}
				</span>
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
	{:else if holidays.length === 0}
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
				{#each holidays as holiday (holiday.id)}
					<Table.Row class="transition-colors hover:bg-muted/35">
						<Table.Cell class="font-semibold whitespace-nowrap tabular-nums">
							{formatWibShortDate(holiday.date)}
						</Table.Cell>
						<Table.Cell>{holiday.name}</Table.Cell>
						<Table.Cell>
							<span
								class={holiday.source === 'manual'
									? 'text-xs font-medium text-warning-ink'
									: 'text-xs font-medium text-muted-foreground'}
							>
								{holiday.source === 'manual' ? 'Manual' : 'Nasional'}
							</span>
						</Table.Cell>
						{#if canDelete}
							<Table.Cell>
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label="Hapus hari libur"
									onclick={() => (deleteTarget = holiday)}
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
					<Field.FieldLabel for="hol-date">
						Tanggal <span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<DatePicker id="hol-date" bind:value={newDate} />
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="hol-name">
						Nama Hari Libur
						<span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<Input id="hol-name" bind:value={newName} required />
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
			<AlertDialog.Title>Hapus hari libur?</AlertDialog.Title>
			<AlertDialog.Description>
				Hari libur "{deleteTarget?.name}" ({deleteTarget
					? formatWibShortDate(deleteTarget.date)
					: ''}) akan dihapus dari kalender.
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
