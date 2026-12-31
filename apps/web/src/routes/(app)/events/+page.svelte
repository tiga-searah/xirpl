<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import EventIcon from '#lib/components/shared/EventIcon.svelte';
	import FloatingActionButton from '#lib/components/shared/FloatingActionButton.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import EventCreateDialog from '#lib/features/events/EventCreateDialog.svelte';
	import EventListItem from '#lib/features/events/EventListItem.svelte';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';

	type EventItem = Treaty.Data<typeof api.events.get>['data'][number];

	const auth = getAuthContext();

	let events = $state<EventItem[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let createOpen = $state(false);
	let deleteTarget = $state<EventItem | null>(null);
	let deleting = $state(false);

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

<Seo
	title="Event XP"
	description="Event bonus poin dan XP musiman kelas XI RPL."
	noindex
/>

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
			<Button onclick={() => (createOpen = true)}>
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
					<EventListItem
						{item}
						{canDelete}
						onRequestDelete={(target) => (deleteTarget = target)}
					/>
				{/each}
			</ul>
		</div>
	{/if}
</div>

<EventCreateDialog bind:open={createOpen} onCreated={() => void load()} />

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
