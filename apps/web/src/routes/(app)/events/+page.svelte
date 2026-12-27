<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import DateTimePicker from '#lib/components/shared/DateTimePicker.svelte';
	import EventIcon from '#lib/components/shared/EventIcon.svelte';
	import FloatingActionButton from '#lib/components/shared/FloatingActionButton.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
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
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { formatWibShortDate, formatWibTime } from '#lib/utils/format.js';
	import { can } from '#lib/utils/permissions.js';

	type EventItem = Treaty.Data<typeof api.events.get>['data'][number];
	type TargetModule = 'all' | 'journal' | 'checkin' | 'assignment';

	const MODULE_LABELS: Record<TargetModule, string> = {
		all: 'Semua Modul',
		journal: 'Jurnal',
		checkin: 'Absen',
		assignment: 'Tugas',
	};

	const auth = getAuthContext();

	let events = $state<EventItem[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let createOpen = $state(false);
	let saving = $state(false);
	let deleteTarget = $state<EventItem | null>(null);
	let deleting = $state(false);

	let name = $state('');
	let description = $state('');
	let multiplier = $state('2');
	let targetModule = $state<TargetModule>('all');
	let startsAt = $state('');
	let endsAt = $state('');

	let canCreate = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'events.create'),
	);
	let canDelete = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'events.delete'),
	);

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.events.get({
				query: { includePast: 'true' },
			});
			events = unwrapApi(response).data as EventItem[];
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Daftar event belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function handleCreate(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		try {
			unwrapApi(
				await api.events.post({
					name: name.trim(),
					description: description.trim() || null,
					multiplier: Number(multiplier),
					targetModule,
					startsAt: new Date(`${startsAt}:00+07:00`),
					endsAt: new Date(`${endsAt}:00+07:00`),
				}),
			);
			toast.success('Event XP berhasil dibuat.');
			createOpen = false;
			name = '';
			description = '';
			multiplier = '2';
			targetModule = 'all';
			startsAt = '';
			endsAt = '';
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Event gagal dibuat.',
			);
		} finally {
			saving = false;
		}
	}

	async function confirmDeleteEvent() {
		if (!deleteTarget) return;
		deleting = true;
		try {
			unwrapApi(await api.events({ id: deleteTarget.id }).delete());
			toast.success(`Event "${deleteTarget.name}" dihapus.`);
			deleteTarget = null;
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menghapus event.',
			);
		} finally {
			deleting = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Event XP | XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Events"
		title="Event Bonus XP"
		desc="Jadwal bonus XP untuk jurnal, absen, dan tugas kelas"
	>
		<XiRplMascot
			pose="idea"
			tool="calendar"
			showBubble={false}
			size={136}
			class="hidden h-auto w-24 shrink-0 sm:block sm:w-32"
		/>
	</PageHero>

	{#if canCreate}
		<div class="hidden justify-end md:flex">
			<Button size="sm" onclick={() => (createOpen = true)}>
				<IconPlus data-icon="inline-start" stroke={1.75} />
				Tambah
			</Button>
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
	{:else if loading && events.length === 0}
		<div class="divide-y divide-border border-y border-border">
			<Skeleton class="h-24 w-full rounded-none" />
			<Skeleton class="h-24 w-full rounded-none" />
		</div>
	{:else if events.length === 0}
		<Empty.Root class="rounded-2xl border border-dashed border-border py-12">
			<Empty.Header>
				<Empty.Media variant="icon"><EventIcon /></Empty.Media>
				<Empty.Title>Belum ada event XP</Empty.Title>
				<Empty.Description>
					Event bonus XP yang dijadwalkan akan muncul di sini.
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div class="border-y border-border">
			<ul class="divide-y divide-border">
				{#each events as item (item.id)}
					<li
						class={item.isActive
							? 'flex flex-col gap-3 bg-success-soft/20 px-5 py-5 transition-colors hover:bg-success-soft/30 sm:flex-row sm:items-center sm:justify-between'
							: 'flex flex-col gap-3 px-5 py-5 transition-colors hover:bg-muted/35 sm:flex-row sm:items-center sm:justify-between'}
					>
						<div class="min-w-0 flex-1 space-y-1">
							<div class="flex flex-wrap items-center gap-x-2.5 gap-y-1">
								<h2 class="font-display text-lg font-semibold text-foreground">
									{item.name}
								</h2>
								<span
									class="inline-flex items-center gap-1.5 text-xs font-medium {item.isActive
										? 'text-success-ink'
										: 'text-muted-foreground'}"
								>
									<span
										class="size-1.5 rounded-full {item.isActive
											? 'bg-success'
											: 'bg-muted-foreground/50'}"
										aria-hidden="true"
									></span>
									{item.isActive ? 'Aktif' : 'Selesai / Terjadwal'}
								</span>
							</div>
							{#if item.description}
								<p class="text-muted-foreground max-w-2xl text-sm">
									{item.description}
								</p>
							{/if}
							<p class="text-muted-foreground text-xs font-medium tabular-nums">
								{MODULE_LABELS[item.targetModule as TargetModule] ??
									item.targetModule}
								· {formatWibShortDate(item.startsAt)}
								{formatWibTime(item.startsAt)} –
								{formatWibShortDate(item.endsAt)}
								{formatWibTime(item.endsAt)} WIB
							</p>
						</div>

						<div
							class="flex shrink-0 items-center justify-between gap-3 sm:justify-end"
						>
							<span
								class="font-display text-xl font-semibold text-xp-ink tabular-nums"
							>
								{item.multiplier}x XP
							</span>
							{#if canDelete}
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label="Hapus event"
									onclick={() => (deleteTarget = item)}
								>
									<IconTrash />
								</Button>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
</div>

<Dialog.Root bind:open={createOpen}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Buat Event XP Baru</Dialog.Title>
			<Dialog.Description>
				Tentukan pengali XP, modul target, dan rentang waktu WIB.
			</Dialog.Description>
		</Dialog.Header>
		<form class="flex flex-col gap-4" onsubmit={handleCreate}>
			<Field.FieldGroup>
				<Field.Field>
					<Field.FieldLabel for="ev-name">
						Nama Event
						<span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<Input id="ev-name" bind:value={name} required />
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="ev-desc"
						>Deskripsi (opsional)</Field.FieldLabel
					>
					<Textarea id="ev-desc" bind:value={description} rows={2} />
				</Field.Field>
				<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<Field.Field>
						<Field.FieldLabel for="ev-mult">
							Multiplier XP
							<span class="text-destructive" aria-hidden="true">*</span>
						</Field.FieldLabel>
						<Input
							id="ev-mult"
							type="number"
							min={0.1}
							max={10}
							step="0.1"
							bind:value={multiplier}
							required
						/>
					</Field.Field>
					<Field.Field>
						<Field.FieldLabel for="ev-mod">Modul</Field.FieldLabel>
						<Select.Root type="single" bind:value={targetModule}>
							<Select.Trigger id="ev-mod" class="w-full">
								{MODULE_LABELS[targetModule]}
							</Select.Trigger>
							<Select.Content>
								<Select.Group>
									{#each Object.entries(MODULE_LABELS) as [key, label] (key)}
										<Select.Item value={key}>{label}</Select.Item>
									{/each}
								</Select.Group>
							</Select.Content>
						</Select.Root>
					</Field.Field>
				</div>
				<Field.Field>
					<Field.FieldLabel for="ev-start">Mulai (WIB)</Field.FieldLabel>
					<DateTimePicker
						id="ev-start"
						bind:value={startsAt}
						clearable={false}
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="ev-end">Selesai (WIB)</Field.FieldLabel>
					<DateTimePicker id="ev-end" bind:value={endsAt} clearable={false} />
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
					Buat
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
			<AlertDialog.Title>Hapus event XP?</AlertDialog.Title>
			<AlertDialog.Description>
				Event "{deleteTarget?.name}" akan dihapus secara permanen dan tidak lagi
				memberikan bonus XP.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={deleting}>Batal</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={deleting}
				onclick={confirmDeleteEvent}
			>
				{#if deleting}
					<Spinner data-icon="inline-start" />
				{/if}
				Hapus
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
