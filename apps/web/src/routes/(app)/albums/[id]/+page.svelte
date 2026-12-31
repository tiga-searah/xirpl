<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconArrowLeft from '@tabler/icons-svelte-runes/icons/arrow-left';
	import IconPhoto from '@tabler/icons-svelte-runes/icons/photo';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconUpload from '@tabler/icons-svelte-runes/icons/upload';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import { uploadPublicFile } from '#lib/api/upload.js';
	import Seo from '#lib/components/shared/Seo.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import AlbumConfirmDialogs from '#lib/features/albums/AlbumConfirmDialogs.svelte';
	import AlbumLightbox from '#lib/features/albums/AlbumLightbox.svelte';
	import AlbumMediaGrid from '#lib/features/albums/AlbumMediaGrid.svelte';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	type AlbumDetail = Treaty.Data<ReturnType<typeof api.albums>['get']>['data'];
	type AlbumMedia = AlbumDetail['media'][number];

	const auth = getAuthContext();

	let album = $state<AlbumDetail | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let uploading = $state(false);
	let uploadStage = $state<'idle' | 'compressing' | 'uploading'>('idle');
	let uploadProgress = $state(0);
	let fileInput = $state<HTMLInputElement | null>(null);
	let uploadIndex = $state(0);
	let uploadTotal = $state(0);

	let deleteAlbumOpen = $state(false);
	let deletingAlbum = $state(false);
	let pendingDeleteMedia = $state<AlbumMedia | null>(null);
	let deletingMedia = $state(false);
	let selectMode = $state(false);
	let selectedMediaIds = $state<string[]>([]);
	let bulkDeleteOpen = $state(false);
	let bulkDeleting = $state(false);
	let lightboxIndex = $state<number | null>(null);

	let albumId = $derived(page.params.id ?? '');
	let canUpload = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'albums.create'),
	);
	let canDelete = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'albums.delete'),
	);
	let mediaList = $derived(album?.media ?? []);
	let selectedIdSet = $derived(new Set(selectedMediaIds));
	let allSelected = $derived(
		mediaList.length > 0 && selectedMediaIds.length === mediaList.length,
	);
	let activeLightboxId = $derived(
		lightboxIndex !== null ? (mediaList[lightboxIndex]?.id ?? null) : null,
	);

	function handleBack() {
		if (typeof window !== 'undefined' && window.history.length > 1) {
			window.history.back();
		} else {
			void goto('/albums');
		}
	}

	function toggleSelectMode() {
		selectMode = !selectMode;
		selectedMediaIds = [];
	}

	function toggleSelectMedia(id: string) {
		selectedMediaIds = selectedIdSet.has(id)
			? selectedMediaIds.filter((item) => item !== id)
			: [...selectedMediaIds, id];
	}

	function toggleSelectAll() {
		selectedMediaIds = allSelected ? [] : mediaList.map((item) => item.id);
	}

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
		const files = Array.from(target.files ?? []);
		target.value = '';
		if (files.length === 0 || !album) return;

		uploading = true;
		uploadTotal = files.length;
		let succeeded = 0;
		let failed = 0;

		try {
			for (let i = 0; i < files.length; i++) {
				const file = files[i];
				if (!file) continue;
				uploadIndex = i + 1;
				uploadStage = 'compressing';
				uploadProgress = 0;
				try {
					const uploaded = await uploadPublicFile(file, 'album', {
						onStageChange: (nextStage) => {
							uploadStage = nextStage;
						},
						onCompressProgress: (pct) => {
							uploadProgress = pct;
						},
						onProgress: (pct) => {
							uploadProgress = pct;
						},
					});
					const mediaType = file.type.startsWith('video/') ? 'video' : 'image';
					unwrapApi(
						await api.albums({ id: album.id }).media.post({
							objectKey: uploaded.objectKey,
							type: mediaType,
						}),
					);
					succeeded += 1;
				} catch {
					failed += 1;
				}
			}

			if (succeeded > 0) await load(album.id);
			if (failed === 0) {
				toast.success(
					succeeded === 1
						? 'Media diunggah ke album.'
						: `${succeeded} media berhasil diunggah ke album.`,
				);
			} else if (succeeded > 0) {
				toast.warning(`${succeeded} media berhasil, ${failed} gagal diunggah.`);
			} else {
				toast.error('Gagal mengunggah media.');
			}
		} finally {
			uploading = false;
			uploadStage = 'idle';
			uploadProgress = 0;
			uploadIndex = 0;
			uploadTotal = 0;
		}
	}

	async function confirmBulkDelete() {
		if (!album || selectedMediaIds.length === 0) return;
		bulkDeleting = true;
		try {
			const res = unwrapApi(
				await api.albums({ id: album.id }).media.delete({
					mediaIds: selectedMediaIds,
				}),
			);
			toast.success(`${res.data.deletedCount} media dihapus dari album.`);
			bulkDeleteOpen = false;
			selectMode = false;
			selectedMediaIds = [];
			await load(album.id);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menghapus media.',
			);
		} finally {
			bulkDeleting = false;
		}
	}

	async function confirmRemoveMedia() {
		if (!album || !pendingDeleteMedia) return;
		const targetId = pendingDeleteMedia.id;
		const wasActiveInLightbox = activeLightboxId === targetId;
		deletingMedia = true;
		try {
			unwrapApi(
				await api
					.albums({ id: album.id })
					.media({ mediaId: targetId })
					.delete(),
			);
			toast.success('Media dihapus.');
			pendingDeleteMedia = null;
			if (wasActiveInLightbox) lightboxIndex = null;
			await load(album.id);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menghapus media.',
			);
		} finally {
			deletingMedia = false;
		}
	}

	async function confirmDeleteAlbum() {
		if (!album) return;
		deletingAlbum = true;
		try {
			unwrapApi(await api.albums({ id: album.id }).delete());
			toast.success('Album dihapus.');
			deleteAlbumOpen = false;
			await goto('/albums');
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menghapus album.',
			);
		} finally {
			deletingAlbum = false;
		}
	}

	$effect(() => {
		void load(albumId);
	});
</script>

<Seo
	title={album?.title ?? 'Detail Album'}
	description={album?.description?.trim() ||
		'Dokumentasi foto dan video kegiatan kelas XI RPL SMK N 1 Kandeman.'}
	image={album?.coverUrl ?? undefined}
/>

<div class="flex flex-col gap-6">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<Button
			variant="ghost"
			size="icon"
			onclick={handleBack}
			aria-label="Kembali"
			title="Kembali"
			class="group/back size-10 shrink-0 rounded-xl hover:bg-transparent active:bg-transparent dark:hover:bg-transparent [&_svg:not([class*=size-])]:size-6"
		>
			<IconArrowLeft
				stroke={2.25}
				class="transition-transform duration-200 ease-out group-hover/back:-translate-x-1"
			/>
		</Button>

		{#if album}
			<div class="flex items-center gap-2">
				{#if canUpload}
					<input
						bind:this={fileInput}
						type="file"
						accept="image/*,video/*"
						multiple
						class="sr-only"
						onchange={handleFileChange}
					>
					<Button disabled={uploading} onclick={() => fileInput?.click()}>
						{#if uploading}
							<Spinner data-icon="inline-start" />
							{uploadTotal > 1
								? `${uploadIndex}/${uploadTotal} · `
								: ''}{uploadStage === 'compressing'
								? `Mengompres ${uploadProgress}%`
								: `Mengunggah ${uploadProgress}%`}
						{:else}
							<IconUpload data-icon="inline-start" />
							Unggah
						{/if}
					</Button>
				{/if}
				{#if canDelete}
					<Button
						variant="destructive"
						onclick={() => (deleteAlbumOpen = true)}
					>
						<IconTrash data-icon="inline-start" />
						Hapus
					</Button>
				{/if}
			</div>
		{/if}
	</div>

	{#if uploading}
		<div class="flex items-center gap-3">
			<span class="text-xs font-medium text-muted-foreground">
				{uploadTotal > 1
					? `(${uploadIndex}/${uploadTotal}) `
					: ''}{uploadStage === 'compressing'
					? 'Mengompres gambar...'
					: 'Mengunggah media...'}
			</span>
			<Progress value={uploadProgress} max={100} class="h-2 flex-1" />
			<span class="text-xs font-medium text-muted-foreground tabular-nums">
				{uploadProgress}%
			</span>
		</div>
	{/if}

	{#if loading && !album}
		<Skeleton class="h-64 w-full rounded-2xl" />
	{:else if error}
		<Alert.Root variant="destructive">
			<Alert.Description>{error}</Alert.Description>
		</Alert.Root>
	{:else if album}
		<div
			class="flex flex-wrap items-end justify-between gap-3 border-b border-dashed border-border pb-4"
		>
			<div>
				<h1 class="font-display text-3xl font-semibold text-foreground">
					{album.title}
				</h1>
				{#if album.description}
					<p class="text-muted-foreground mt-1 text-sm">{album.description}</p>
				{/if}
			</div>
			<span class="text-muted-foreground text-sm font-medium tabular-nums">
				{album.media.length} media
			</span>
		</div>

		{#if canDelete && album.media.length > 0}
			<div class="flex flex-wrap items-center justify-between gap-2">
				{#if selectMode}
					<div class="flex flex-wrap items-center gap-2">
						<Button variant="outline" size="sm" onclick={toggleSelectAll}>
							{allSelected ? 'Batal pilih semua' : 'Pilih semua'}
						</Button>
						<Button
							variant="destructive"
							size="sm"
							disabled={selectedMediaIds.length === 0}
							onclick={() => (bulkDeleteOpen = true)}
						>
							<IconTrash data-icon="inline-start" />
							Hapus ({selectedMediaIds.length})
						</Button>
					</div>
					<Button variant="ghost" size="sm" onclick={toggleSelectMode}>
						Selesai
					</Button>
				{:else}
					<Button variant="outline" size="sm" onclick={toggleSelectMode}>
						Pilih
					</Button>
				{/if}
			</div>
		{/if}

		{#if album.media.length === 0}
			<Empty.Root class="rounded-xl border border-dashed border-border py-12">
				<Empty.Header>
					<Empty.Media variant="icon"><IconPhoto /></Empty.Media>
					<Empty.Title>Album masih kosong</Empty.Title>
					<Empty.Description>
						Unggah foto atau video pertama untuk album ini.
					</Empty.Description>
				</Empty.Header>
			</Empty.Root>
		{:else}
			<AlbumMediaGrid
				albumTitle={album.title}
				{mediaList}
				{selectMode}
				{selectedIdSet}
				{canDelete}
				onOpenLightbox={(idx) => (lightboxIndex = idx)}
				onToggleSelect={toggleSelectMedia}
				onRequestDelete={(item) => (pendingDeleteMedia = item)}
			/>
		{/if}
	{/if}
</div>

{#if album}
	<AlbumLightbox
		albumTitle={album.title}
		{mediaList}
		bind:index={lightboxIndex}
		{canDelete}
		disabledKeys={deleteAlbumOpen || pendingDeleteMedia !== null}
		onRequestDelete={(item) => (pendingDeleteMedia = item)}
	/>

	<AlbumConfirmDialogs
		albumTitle={album.title}
		mediaCount={album.media.length}
		bind:deleteAlbumOpen
		{deletingAlbum}
		bind:pendingDeleteMedia
		{deletingMedia}
		bind:bulkDeleteOpen
		{bulkDeleting}
		selectedCount={selectedMediaIds.length}
		onConfirmDeleteAlbum={() => void confirmDeleteAlbum()}
		onConfirmDeleteMedia={() => void confirmRemoveMedia()}
		onConfirmBulkDelete={() => void confirmBulkDelete()}
	/>
{/if}
