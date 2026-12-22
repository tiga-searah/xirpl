<script lang="ts">
	import IconArrowLeft from '@tabler/icons-svelte-runes/icons/arrow-left';
	import IconPhoto from '@tabler/icons-svelte-runes/icons/photo';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconUpload from '@tabler/icons-svelte-runes/icons/upload';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import { uploadPublicFile } from '#lib/api/upload.js';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	interface AlbumMedia {
		id: string;
		type: 'image' | 'video';
		objectKey: string;
		url: string | null;
		caption: string | null;
		createdAt: string | Date;
	}

	interface AlbumDetail {
		id: string;
		title: string;
		description: string | null;
		coverUrl: string | null;
		mediaCount: number;
		media: AlbumMedia[];
	}

	const auth = getAuthContext();

	let album = $state<AlbumDetail | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let uploading = $state(false);
	let lightbox = $state<AlbumMedia | null>(null);
	let fileInput = $state<HTMLInputElement | null>(null);

	let albumId = $derived(page.params.id ?? '');
	let canUpload = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'albums.create'),
	);
	let canDelete = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'albums.delete'),
	);

	async function load(id: string) {
		if (!id) return;
		loading = true;
		error = null;
		try {
			const response = await api.albums({ id }).get({
				query: { page: 1, limit: 100 },
			});
			album = unwrapApi(response).data as AlbumDetail;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Album belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function handleFileChange(event: Event) {
		const target = event.currentTarget as HTMLInputElement;
		const file = target.files?.[0];
		target.value = '';
		if (!file || !album) return;
		uploading = true;
		try {
			const uploaded = await uploadPublicFile(file, 'album');
			const mediaType = file.type.startsWith('video/') ? 'video' : 'image';
			unwrapApi(
				await api.albums({ id: album.id }).media.post({
					objectKey: uploaded.objectKey,
					type: mediaType,
				}),
			);
			toast.success('Media diunggah ke album.');
			await load(album.id);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal mengunggah media.',
			);
		} finally {
			uploading = false;
		}
	}

	async function removeMedia(mediaId: string) {
		if (!album) return;
		try {
			unwrapApi(await api.albums({ id: album.id }).media({ mediaId }).delete());
			toast.success('Media dihapus.');
			await load(album.id);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menghapus media.',
			);
		}
	}

	async function deleteAlbum() {
		if (!album) return;
		try {
			unwrapApi(await api.albums({ id: album.id }).delete());
			toast.success('Album dihapus.');
			await goto('/albums');
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menghapus album.',
			);
		}
	}

	$effect(() => {
		void load(albumId);
	});
</script>

<svelte:head>
	<title>{album?.title ?? 'Detail Album'} · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-6">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<Button variant="ghost" size="sm" href="/albums">
			<IconArrowLeft data-icon="inline-start" />
			Kembali ke Album
		</Button>

		{#if album}
			<div class="flex items-center gap-2">
				{#if canUpload}
					<input
						bind:this={fileInput}
						type="file"
						accept="image/*,video/*"
						class="sr-only"
						onchange={handleFileChange}
					>
					<Button
						size="sm"
						disabled={uploading}
						onclick={() => fileInput?.click()}
					>
						{#if uploading}
							<Spinner data-icon="inline-start" />
						{:else}
							<IconUpload data-icon="inline-start" />
						{/if}
						Unggah Media
					</Button>
				{/if}
				{#if canDelete}
					<Button variant="destructive" size="sm" onclick={deleteAlbum}>
						<IconTrash data-icon="inline-start" />
						Hapus Album
					</Button>
				{/if}
			</div>
		{/if}
	</div>

	{#if loading && !album}
		<Skeleton class="h-64 w-full rounded-2xl" />
	{:else if error}
		<Alert.Root variant="destructive">
			<Alert.Description>{error}</Alert.Description>
		</Alert.Root>
	{:else if album}
		<div>
			<h1 class="font-display text-3xl font-bold text-foreground">
				{album.title}
			</h1>
			{#if album.description}
				<p class="text-muted-foreground mt-1 text-sm">{album.description}</p>
			{/if}
		</div>

		{#if album.media.length === 0}
			<Empty.Root
				class="rounded-2xl border-2 border-dashed border-border py-12"
			>
				<Empty.Header>
					<Empty.Media variant="icon"><IconPhoto /></Empty.Media>
					<Empty.Title>Album masih kosong</Empty.Title>
					<Empty.Description>
						Unggah foto atau video pertama untuk album ini.
					</Empty.Description>
				</Empty.Header>
			</Empty.Root>
		{:else}
			<div class="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
				{#each album.media as item (item.id)}
					<div
						class="group relative overflow-hidden rounded-2xl border-2 border-border bg-muted"
					>
						<button
							type="button"
							onclick={() => (lightbox = item)}
							class="block aspect-square w-full overflow-hidden"
						>
							{#if item.url && item.type === 'image'}
								<img
									src={item.url}
									alt={item.caption ?? album.title}
									class="size-full object-cover transition-transform duration-300 group-hover:scale-105"
								>
							{:else if item.url && item.type === 'video'}
								<video src={item.url} class="size-full object-cover" muted>
									<track kind="captions">
								</video>
							{:else}
								<div class="flex size-full items-center justify-center">
									<IconPhoto class="text-muted-foreground size-8" />
								</div>
							{/if}
						</button>
						{#if canDelete}
							<Button
								variant="destructive"
								size="icon-sm"
								aria-label="Hapus media"
								onclick={() => removeMedia(item.id)}
								class="absolute top-2 right-2 opacity-90"
							>
								<IconTrash />
							</Button>
						{/if}
					</div>
				{/each}
			</div>
		{/if}
	{/if}
</div>

<Dialog.Root
	open={lightbox !== null}
	onOpenChange={(isOpen) => {
		if (!isOpen) lightbox = null;
	}}
>
	<Dialog.Content class="max-w-3xl p-2">
		<Dialog.Title class="sr-only">Pratinjau Media</Dialog.Title>
		{#if lightbox?.url}
			{#if lightbox.type === 'image'}
				<img
					src={lightbox.url}
					alt={lightbox.caption ?? 'Media album'}
					class="max-h-[80svh] w-full rounded-xl object-contain"
				>
			{:else}
				<video
					src={lightbox.url}
					controls
					class="max-h-[80svh] w-full rounded-xl"
				>
					<track kind="captions">
				</video>
			{/if}
		{/if}
	</Dialog.Content>
</Dialog.Root>
