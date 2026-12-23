<script lang="ts">
	import IconPhoto from '@tabler/icons-svelte-runes/icons/photo';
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
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';

	interface AlbumItem {
		id: string;
		title: string;
		description: string | null;
		coverUrl: string | null;
		mediaCount: number;
		createdAt: string | Date;
	}

	const auth = getAuthContext();

	let albums = $state<AlbumItem[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let createOpen = $state(false);
	let title = $state('');
	let description = $state('');
	let saving = $state(false);

	let canCreate = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'albums.create'),
	);

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.albums.get({ query: { page: 1, limit: 50 } });
			albums = unwrapApi(response).data as AlbumItem[];
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Album belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function handleCreate(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		try {
			unwrapApi(
				await api.albums.post({
					title: title.trim(),
					description: description.trim() || null,
				}),
			);
			toast.success('Album baru dibuat.');
			title = '';
			description = '';
			createOpen = false;
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal membuat album.',
			);
		} finally {
			saving = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Album · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Album"
		title="Galeri Kelas"
		desc="Dokumentasi foto dan video kegiatan kelas XI RPL."
	/>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && albums.length === 0}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			<Skeleton class="h-56 w-full rounded-2xl" />
			<Skeleton class="h-56 w-full rounded-2xl" />
			<Skeleton class="h-56 w-full rounded-2xl" />
		</div>
	{:else if albums.length === 0}
		<Empty.Root class="rounded-2xl border-2 border-dashed border-border py-12">
			<Empty.Header>
				<XiRplMascot pose="search" size={140} class="h-auto w-full max-w-36" />
				<Empty.Title>Belum ada album</Empty.Title>
				<Empty.Description
					>Dokumentasi kelas akan tampil di sini.</Empty.Description
				>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each albums as album (album.id)}
				<a href={`/albums/${album.id}`} class="group block">
					<Card.Root
						class="h-full overflow-hidden pt-0 transition-colors group-hover:border-brand"
					>
						<div
							class="bg-muted flex aspect-video items-center justify-center overflow-hidden"
						>
							{#if album.coverUrl}
								<img
									src={album.coverUrl}
									alt={album.title}
									class="size-full object-cover transition-transform duration-300 group-hover:scale-105"
								>
							{:else}
								<IconPhoto class="text-muted-foreground size-10" />
							{/if}
						</div>
						<Card.Header>
							<div class="flex items-center justify-between gap-2">
								<Card.Title class="font-display truncate text-lg">
									{album.title}
								</Card.Title>
								<Badge variant="secondary" class="shrink-0 tabular-nums">
									{album.mediaCount}
								</Badge>
							</div>
							{#if album.description}
								<Card.Description class="line-clamp-2">
									{album.description}
								</Card.Description>
							{/if}
						</Card.Header>
					</Card.Root>
				</a>
			{/each}
		</div>
	{/if}
</div>

<Dialog.Root bind:open={createOpen}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Buat Album Baru</Dialog.Title>
			<Dialog.Description>
				Kelompokkan foto dan video berdasarkan kegiatan kelas.
			</Dialog.Description>
		</Dialog.Header>

		<form class="flex flex-col gap-4" onsubmit={handleCreate}>
			<Field.FieldGroup>
				<Field.Field>
					<Field.FieldLabel for="album-title">Judul Album</Field.FieldLabel>
					<Input id="album-title" bind:value={title} required />
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="album-desc"
						>Deskripsi (opsional)</Field.FieldLabel
					>
					<Textarea id="album-desc" bind:value={description} rows={3} />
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
