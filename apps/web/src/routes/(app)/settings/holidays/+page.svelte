<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconCalendarOff from '@tabler/icons-svelte-runes/icons/calendar-off';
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
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { formatWibShortDate } from '#lib/utils/format.js';

	type HolidayItem = Treaty.Data<typeof api.holidays.get>['data'][number];

	const currentYear = String(new Date().getFullYear());

	let year = $state(currentYear);
	let holidays = $state<HolidayItem[]>([]);
	let loading = $state(true);
	let syncing = $state(false);
	let error = $state<string | null>(null);
	let createOpen = $state(false);
	let newDate = $state('');
	let newName = $state('');
	let saving = $state(false);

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

	async function removeHoliday(id: string) {
		try {
			unwrapApi(await api.holidays({ id }).delete());
			toast.success('Hari libur dihapus.');
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menghapus hari libur.',
			);
		}
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Hari Libur · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Hari Libur"
		title="Kalender Hari Libur"
		desc="Kelola hari libur nasional dan sekolah agar check-in otomatis menyesuaikan mode Bangun Pagi."
	>
		<div class="flex flex-wrap gap-2">
			<Button
				variant="outline"
				size="sm"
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
		</div>
	</PageHero>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description>{error}</Alert.Description>
		</Alert.Root>
	{:else if loading && holidays.length === 0}
		<Skeleton class="h-64 w-full rounded-2xl" />
	{:else if holidays.length === 0}
		<Empty.Root class="rounded-2xl border-2 border-dashed border-border py-12">
			<Empty.Header>
				<Empty.Media variant="icon"><IconCalendarOff /></Empty.Media>
				<Empty.Title>Belum ada hari libur</Empty.Title>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div class="overflow-x-auto rounded-2xl border-2 border-border bg-card">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Tanggal</Table.Head>
						<Table.Head>Nama Libur</Table.Head>
						<Table.Head>Sumber</Table.Head>
						<Table.Head class="w-12"></Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each holidays as holiday (holiday.id)}
						<Table.Row>
							<Table.Cell class="font-semibold tabular-nums">
								{formatWibShortDate(holiday.date)}
							</Table.Cell>
							<Table.Cell>{holiday.name}</Table.Cell>
							<Table.Cell>
								<Badge
									variant={holiday.source === 'manual' ? 'warning' : 'outline'}
								>
									{holiday.source === 'manual' ? 'Manual' : 'Nasional'}
								</Badge>
							</Table.Cell>
							<Table.Cell>
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label="Hapus hari libur"
									onclick={() => removeHoliday(holiday.id)}
								>
									<IconTrash />
								</Button>
							</Table.Cell>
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
			<Dialog.Title>Tambah Hari Libur Manual</Dialog.Title>
		</Dialog.Header>
		<form class="flex flex-col gap-4" onsubmit={addHoliday}>
			<Field.FieldGroup>
				<Field.Field>
					<Field.FieldLabel for="hol-date">Tanggal</Field.FieldLabel>
					<DatePicker id="hol-date" bind:value={newDate} />
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="hol-name">Nama Hari Libur</Field.FieldLabel>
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

<FloatingActionButton label="Tambah" onclick={() => (createOpen = true)} />
