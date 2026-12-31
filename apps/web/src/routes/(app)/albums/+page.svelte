<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconPhoto from '@tabler/icons-svelte-runes/icons/photo';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import FloatingActionButton from '#lib/components/shared/FloatingActionButton.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { formatWibDate } from '#lib/utils/format.js';
	import { can } from '#lib/utils/permissions.js';

	type AlbumItem = Treaty.Data<typeof api.albums.get>['data'][number];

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
			albums = unwrapApi(response).data;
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

<Seo
	title="Album"
	description="Galeri foto dan video kegiatan kelas XI RPL SMK N 1 Kandeman."
/>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Album"
		title="Galeri Kelas"
		desc="Dokumentasi foto dan video kegiatan kelas XI RPL"
	>
		<XiRplMascot
			pose="cozy"
			tool="camera"
			showBubble={false}
			size={140}
			class="hidden h-auto w-28 shrink-0 sm:block sm:w-36"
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
	{:else if loading && albums.length === 0}
		<div class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
			<Skeleton class="aspect-4/5 w-full rounded-2xl" />
			<Skeleton class="aspect-4/5 w-full rounded-2xl" />
			<Skeleton class="aspect-4/5 w-full rounded-2xl" />
			<Skeleton class="aspect-4/5 w-full rounded-2xl" />
		</div>
	{:else if albums.length === 0}
		<div
			class="border-border bg-card flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed px-6 py-10 text-center"
		>
			<XiRplMascot pose="cozy" size={160} class="h-auto w-full max-w-40" />
			<p class="text-muted-foreground font-medium">
				Belum ada album. Momen pertama menunggu untuk diabadikan
			</p>
		</div>
	{:else}
		<div
			class="anim-stagger grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6"
		>
			{#each albums as album, index (album.id)}
				<a
					href={`/albums/${album.id}`}
					aria-label={`Buka album ${album.title}, ${album.mediaCount} media`}
					class="group border border-border bg-card focus-visible:ring-ring overflow-hidden rounded-2xl text-left outline-none transition-colors hover:border-brand/50 focus-visible:ring-2 focus-visible:ring-offset-2"
				>
					<div class="bg-secondary relative aspect-4/5 overflow-hidden">
						{#if album.coverUrl}
							<img
								src={album.coverUrl}
								alt={`Sampul album ${album.title}`}
								loading={index < 6 ? 'eager' : 'lazy'}
								decoding="async"
								fetchpriority={index < 6 ? 'high' : undefined}
								class="absolute inset-0 size-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
							>
						{:else}
							<div class="flex size-full items-center justify-center">
								<IconPhoto
									class="text-muted-foreground size-10"
									stroke={1.75}
								/>
							</div>
						{/if}
					</div>
					<div class="p-3 sm:p-4">
						<h2
							class="text-foreground truncate text-sm font-semibold sm:text-base dark:text-white"
						>
							{album.title}
						</h2>
						<p
							class="text-muted-foreground mt-1 text-xs font-medium tabular-nums"
						>
							{album.mediaCount} media
						</p>
						<p class="text-muted-foreground mt-1 truncate text-xs tabular-nums">
							{formatWibDate(album.createdAt)}
						</p>
					</div>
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
					<Field.FieldLabel for="album-title">
						Judul Album
						<span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<Input id="album-title" bind:value={title} required />
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="album-desc">Deskripsi</Field.FieldLabel>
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
