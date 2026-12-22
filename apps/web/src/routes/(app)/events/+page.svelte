<script lang="ts">
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconSparkles from '@tabler/icons-svelte-runes/icons/sparkles';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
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

	type TargetModule = 'all' | 'journal' | 'checkin' | 'assignment';

	interface EventItem {
		id: string;
		name: string;
		description: string | null;
		multiplier: number;
		targetModule: string;
		startsAt: string | Date;
		endsAt: string | Date;
		isActive: boolean;
	}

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

	async function removeEvent(id: string) {
		try {
			unwrapApi(await api.events({ id }).delete());
			toast.success('Event dihapus.');
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menghapus event.',
			);
		}
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Event XP · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Event"
		title="Event Bonus XP"
		desc="Jadwal multiplier XP khusus untuk jurnal, absen, dan tugas kelas."
	>
		{#if canCreate}
			<Button onclick={() => (createOpen = true)}>
				<IconPlus data-icon="inline-start" />
				Buat Event
			</Button>
		{/if}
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
	{:else if loading && events.length === 0}
		<div class="grid gap-4 md:grid-cols-2">
			<Skeleton class="h-36 w-full rounded-2xl" />
			<Skeleton class="h-36 w-full rounded-2xl" />
		</div>
	{:else if events.length === 0}
		<Empty.Root class="rounded-2xl border-2 border-dashed border-border py-12">
			<Empty.Header>
				<Empty.Media variant="icon"><IconSparkles /></Empty.Media>
				<Empty.Title>Belum ada event XP</Empty.Title>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div class="grid gap-4 md:grid-cols-2">
			{#each events as item (item.id)}
				<Card.Root>
					<Card.Header>
						<div class="flex items-center justify-between gap-2">
							<div class="flex flex-wrap items-center gap-2">
								<Badge variant={item.isActive ? 'success' : 'secondary'}>
									{item.isActive ? 'Aktif' : 'Selesai / Terjadwal'}
								</Badge>
								<Badge variant="warning" class="tabular-nums">
									{item.multiplier}x XP
								</Badge>
								<Badge variant="outline">
									{MODULE_LABELS[item.targetModule as TargetModule] ??
										item.targetModule}
								</Badge>
							</div>
							{#if canDelete}
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label="Hapus event"
									onclick={() => removeEvent(item.id)}
								>
									<IconTrash />
								</Button>
							{/if}
						</div>
						<Card.Title class="font-display mt-2 text-xl"
							>{item.name}</Card.Title
						>
						{#if item.description}
							<Card.Description>{item.description}</Card.Description>
						{/if}
					</Card.Header>
					<Card.Footer class="text-muted-foreground text-xs tabular-nums">
						{formatWibShortDate(item.startsAt)} {formatWibTime(item.startsAt)} –
						{formatWibShortDate(item.endsAt)} {formatWibTime(item.endsAt)} WIB
					</Card.Footer>
				</Card.Root>
			{/each}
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
					<Field.FieldLabel for="ev-name">Nama Event</Field.FieldLabel>
					<Input id="ev-name" bind:value={name} required />
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="ev-desc"
						>Deskripsi (opsional)</Field.FieldLabel
					>
					<Textarea id="ev-desc" bind:value={description} rows={2} />
				</Field.Field>
				<div class="grid grid-cols-2 gap-3">
					<Field.Field>
						<Field.FieldLabel for="ev-mult">Multiplier XP</Field.FieldLabel>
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
					<Input
						id="ev-start"
						type="datetime-local"
						bind:value={startsAt}
						required
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="ev-end">Selesai (WIB)</Field.FieldLabel>
					<Input
						id="ev-end"
						type="datetime-local"
						bind:value={endsAt}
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
					Buat Event
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
