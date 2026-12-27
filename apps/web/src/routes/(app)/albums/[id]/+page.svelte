<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconArrowLeft from '@tabler/icons-svelte-runes/icons/arrow-left';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconChevronLeft from '@tabler/icons-svelte-runes/icons/chevron-left';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import IconPhoto from '@tabler/icons-svelte-runes/icons/photo';
	import IconPlayerPlay from '@tabler/icons-svelte-runes/icons/player-play';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconUpload from '@tabler/icons-svelte-runes/icons/upload';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import { fade } from 'svelte/transition';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import { uploadPublicFile } from '#lib/api/upload.js';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { can } from '#lib/utils/permissions.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	type AlbumDetail = Treaty.Data<ReturnType<typeof api.albums>['get']>['data'];

	function handleBack() {
		if (typeof window !== 'undefined' && window.history.length > 1) {
			window.history.back();
		} else {
			void goto('/albums');
		}
	}
	type AlbumMedia = AlbumDetail['media'][number];

	const MIN_ZOOM = 1;
	const MAX_ZOOM = 4;

	const auth = getAuthContext();

	let album = $state<AlbumDetail | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let uploading = $state(false);
	let uploadStage = $state<'idle' | 'compressing' | 'uploading'>('idle');
	let uploadProgress = $state(0);
	let fileInput = $state<HTMLInputElement | null>(null);

	// Delete confirmation states
	let deleteAlbumOpen = $state(false);
	let deletingAlbum = $state(false);
	let pendingDeleteMedia = $state<AlbumMedia | null>(null);
	let deletingMedia = $state(false);
	let uploadIndex = $state(0);
	let uploadTotal = $state(0);
	let selectMode = $state(false);
	let selectedMediaIds = $state<string[]>([]);
	let bulkDeleteOpen = $state(false);
	let bulkDeleting = $state(false);

	// Lightbox & zoom/pan states
	let lightboxIndex = $state<number | null>(null);
	let zoom = $state(1);
	let position = $state({ x: 0, y: 0 });
	let isDragging = $state(false);
	let dragStart = $state({ x: 0, y: 0 });
	let pinchStartDistance = $state<number | null>(null);
	let pinchStartZoom = $state(1);
	let pinchStartMid = { x: 0, y: 0 };
	let pinchStartPos = { x: 0, y: 0 };
	let lastTapTime = 0;
	let lastTouchTime = 0;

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

	function toggleSelectMode() {
		selectMode = !selectMode;
		selectedMediaIds = [];
	}

	function toggleSelectMedia(id: string) {
		if (selectedIdSet.has(id)) {
			selectedMediaIds = selectedMediaIds.filter((item) => item !== id);
		} else {
			selectedMediaIds = [...selectedMediaIds, id];
		}
	}

	function toggleSelectAll() {
		if (allSelected) {
			selectedMediaIds = [];
		} else {
			selectedMediaIds = mediaList.map((item) => item.id);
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
	let lightbox = $derived(
		lightboxIndex !== null ? (mediaList[lightboxIndex] ?? null) : null,
	);
	let cursorStyle = $derived(
		zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default',
	);
	let imageTransform = $derived(
		`transform: translate3d(${position.x}px, ${position.y}px, 0) scale(${zoom}); transition: ${isDragging ? 'none' : 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)'};`,
	);

	function resetTransform() {
		zoom = 1;
		position = { x: 0, y: 0 };
		isDragging = false;
	}

	function openLightbox(index: number) {
		lightboxIndex = index;
		resetTransform();
	}

	function closeLightbox() {
		lightboxIndex = null;
		resetTransform();
	}

	function prevMedia() {
		if (mediaList.length === 0 || lightboxIndex === null) return;
		lightboxIndex = (lightboxIndex - 1 + mediaList.length) % mediaList.length;
		resetTransform();
	}

	function nextMedia() {
		if (mediaList.length === 0 || lightboxIndex === null) return;
		lightboxIndex = (lightboxIndex + 1) % mediaList.length;
		resetTransform();
	}

	function handleWheel(event: WheelEvent) {
		if (lightbox?.type !== 'image') return;
		event.preventDefault();
		const delta = event.deltaY < 0 ? 0.25 : -0.25;
		const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom + delta));
		zoom = nextZoom;
		if (nextZoom <= 1) {
			position = { x: 0, y: 0 };
			isDragging = false;
		}
	}

	function handleMouseDown(event: MouseEvent) {
		if (zoom <= 1 || lightbox?.type !== 'image') return;
		event.preventDefault();
		isDragging = true;
		dragStart = {
			x: event.clientX - position.x,
			y: event.clientY - position.y,
		};
	}

	function handleMouseMove(event: MouseEvent) {
		if (!isDragging || zoom <= 1) return;
		position = {
			x: event.clientX - dragStart.x,
			y: event.clientY - dragStart.y,
		};
	}

	function handleMouseUp() {
		isDragging = false;
	}

	function zoomToPoint(
		clientX: number,
		clientY: number,
		container: HTMLElement,
		targetZoom: number,
	) {
		const rect = container.getBoundingClientRect();
		const offsetX = clientX - (rect.left + rect.width / 2);
		const offsetY = clientY - (rect.top + rect.height / 2);
		isDragging = false;
		zoom = targetZoom;
		position = {
			x: -offsetX * (targetZoom - 1),
			y: -offsetY * (targetZoom - 1),
		};
	}

	function handleDoubleClick(event: MouseEvent) {
		if (lightbox?.type !== 'image') return;
		if (Date.now() - lastTouchTime < 500) return;
		if (zoom > 1) {
			resetTransform();
		} else {
			zoomToPoint(
				event.clientX,
				event.clientY,
				event.currentTarget as HTMLElement,
				2,
			);
		}
	}

	function getTouchDistance(touches: TouchList) {
		const a = touches[0];
		const b = touches[1];
		if (!a || !b) return 0;
		return Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
	}

	function getTouchMidpoint(touches: TouchList) {
		const a = touches[0];
		const b = touches[1];
		if (!a || !b) return { x: 0, y: 0 };
		return {
			x: (a.clientX + b.clientX) / 2,
			y: (a.clientY + b.clientY) / 2,
		};
	}

	function attachTouch(node: HTMLElement) {
		let tapMoved = false;

		const onTouchStart = (event: TouchEvent) => {
			if (lightbox?.type !== 'image') return;
			lastTouchTime = Date.now();
			if (event.touches.length === 2) {
				pinchStartDistance = getTouchDistance(event.touches);
				pinchStartZoom = zoom;
				pinchStartMid = getTouchMidpoint(event.touches);
				pinchStartPos = { ...position };
				tapMoved = true;
				isDragging = true;
			} else if (event.touches.length === 1) {
				const touch = event.touches[0];
				if (!touch) return;
				tapMoved = false;
				if (zoom > 1) {
					isDragging = true;
					dragStart = {
						x: touch.clientX - position.x,
						y: touch.clientY - position.y,
					};
				}
			}
		};

		const onTouchMove = (event: TouchEvent) => {
			if (lightbox?.type !== 'image') return;
			tapMoved = true;
			if (event.touches.length === 2 && pinchStartDistance) {
				event.preventDefault();
				const distance = getTouchDistance(event.touches);
				const mid = getTouchMidpoint(event.touches);
				const nextZoom = Math.min(
					MAX_ZOOM,
					Math.max(MIN_ZOOM, pinchStartZoom * (distance / pinchStartDistance)),
				);
				zoom = nextZoom;
				position =
					nextZoom <= 1
						? { x: 0, y: 0 }
						: {
								x: pinchStartPos.x + (mid.x - pinchStartMid.x),
								y: pinchStartPos.y + (mid.y - pinchStartMid.y),
							};
			} else if (event.touches.length === 1 && isDragging && zoom > 1) {
				event.preventDefault();
				const touch = event.touches[0];
				if (!touch) return;
				position = {
					x: touch.clientX - dragStart.x,
					y: touch.clientY - dragStart.y,
				};
			}
		};

		const onTouchEnd = (event: TouchEvent) => {
			lastTouchTime = Date.now();
			if (event.touches.length < 2) {
				pinchStartDistance = null;
			}
			if (event.touches.length === 1 && zoom > 1) {
				const touch = event.touches[0];
				if (touch) {
					isDragging = true;
					dragStart = {
						x: touch.clientX - position.x,
						y: touch.clientY - position.y,
					};
				}
				return;
			}
			if (event.touches.length === 0) {
				isDragging = false;
				const changed = event.changedTouches[0];
				if (!tapMoved && changed) {
					const now = Date.now();
					if (now - lastTapTime < 280) {
						lastTapTime = 0;
						if (zoom > 1) {
							resetTransform();
						} else {
							zoomToPoint(changed.clientX, changed.clientY, node, 2);
						}
					} else {
						lastTapTime = now;
					}
				}
			}
		};

		node.addEventListener('touchstart', onTouchStart, { passive: true });
		node.addEventListener('touchmove', onTouchMove, { passive: false });
		node.addEventListener('touchend', onTouchEnd);
		node.addEventListener('touchcancel', onTouchEnd);

		return () => {
			node.removeEventListener('touchstart', onTouchStart);
			node.removeEventListener('touchmove', onTouchMove);
			node.removeEventListener('touchend', onTouchEnd);
			node.removeEventListener('touchcancel', onTouchEnd);
		};
	}

	function attachPortal(node: HTMLElement) {
		document.body.appendChild(node);
		return () => {
			node.remove();
		};
	}

	function handleKeydown(event: KeyboardEvent) {
		if (lightboxIndex === null) return;
		if (deleteAlbumOpen || pendingDeleteMedia !== null) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			closeLightbox();
		} else if (event.key === 'ArrowLeft') {
			event.preventDefault();
			prevMedia();
		} else if (event.key === 'ArrowRight') {
			event.preventDefault();
			nextMedia();
		}
	}

	function attachWheel(node: HTMLElement) {
		node.addEventListener('wheel', handleWheel, { passive: false });
		return () => {
			node.removeEventListener('wheel', handleWheel);
		};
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

			if (succeeded > 0) {
				await load(album.id);
			}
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

	async function confirmRemoveMedia() {
		if (!album || !pendingDeleteMedia) return;
		const targetId = pendingDeleteMedia.id;
		const wasActiveInLightbox = lightbox?.id === targetId;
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
			if (wasActiveInLightbox) {
				closeLightbox();
			}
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

<svelte:window onkeydown={handleKeydown} />

<svelte:head>
	<title>{album?.title ?? 'Detail Album'} | XI RPL</title>
</svelte:head>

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
					<Button
						size="sm"
						disabled={uploading}
						onclick={() => fileInput?.click()}
					>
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
						size="sm"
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
			<div class="columns-2 gap-2.5 sm:columns-3 sm:gap-3 lg:columns-4">
				{#each album.media as item, index (item.id)}
					{const isSelected = $derived(selectedIdSet.has(item.id))}
					<div
						class={cn(
							'group relative mb-2.5 break-inside-avoid overflow-hidden rounded-lg sm:mb-3',
							selectMode && isSelected && 'ring-brand ring-2',
						)}
					>
						<button
							type="button"
							onclick={() =>
								selectMode ? toggleSelectMedia(item.id) : openLightbox(index)}
							aria-pressed={selectMode ? isSelected : undefined}
							aria-label={selectMode
								? `${isSelected ? 'Batal pilih' : 'Pilih'} media ${index + 1}`
								: `Buka album ${album.title}, media ${index + 1} dari ${album.media.length}`}
							class="photo-tile bg-muted/50 focus-visible:ring-ring block w-full overflow-hidden rounded-lg focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:outline-none"
						>
							{#if item.url && item.type === 'image'}
								<img
									src={item.url}
									alt={item.caption ?? `Foto ${index + 1} album ${album.title}`}
									loading={index < 6 ? 'eager' : 'lazy'}
									decoding="async"
									fetchpriority={index < 6 ? 'high' : undefined}
									class="h-auto w-full transition-transform duration-300 group-hover:scale-[1.03]"
								>
							{:else if item.url && item.type === 'video'}
								<div class="relative">
									<video
										src={item.url}
										class="h-auto w-full object-cover"
										muted
										preload="metadata"
									>
										<track kind="captions">
									</video>
									<span
										class="absolute inset-0 flex items-center justify-center bg-black/25"
										aria-hidden="true"
									>
										<span
											class="flex size-10 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-xs"
										>
											<IconPlayerPlay class="size-5 translate-x-px" />
										</span>
									</span>
								</div>
							{:else}
								<div
									class="flex aspect-square w-full items-center justify-center"
								>
									<IconPhoto class="text-muted-foreground size-8" />
								</div>
							{/if}
						</button>
						{#if selectMode}
							<span
								class={cn(
									'pointer-events-none absolute top-2 left-2 flex size-6 items-center justify-center rounded-md border-2 transition-colors',
									isSelected
										? 'border-brand bg-brand text-brand-fg'
										: 'border-white/90 bg-black/40 text-transparent',
								)}
								aria-hidden="true"
							>
								<IconCheck class="size-4" stroke={2.5} />
							</span>
						{:else if canDelete}
							<Button
								variant="destructive"
								size="icon-sm"
								aria-label="Hapus media"
								onclick={() => (pendingDeleteMedia = item)}
								class="absolute top-2 right-2 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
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

<!-- Lightbox with wheel zoom (1x-4x), drag-pan, double-click zoom, keyboard nav & thumbnail strip -->
{#if lightbox && album && lightboxIndex !== null}
	<div
		{@attach attachPortal}
		transition:fade={{ duration: 180 }}
		class="fixed inset-0 z-50 flex flex-col bg-black/80 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
		aria-label={album.title}
	>
		<!-- Header -->
		<div class="z-50 border-b border-white/15 bg-black/55">
			<div class="mx-auto max-w-480 px-4 py-3.5 sm:px-6 lg:px-8">
				<div class="flex items-center justify-between gap-3">
					<div class="min-w-0 text-white">
						<h2 class="truncate text-lg font-semibold sm:text-xl">
							{album.title}
						</h2>
						<p
							class="mt-0.5 text-xs font-medium text-white/75 tabular-nums sm:text-sm"
						>
							{lightboxIndex + 1} dari {mediaList.length} Media
							{#if zoom > 1}
								<span
									class="ml-2 rounded bg-white/15 px-1.5 py-0.5 text-xs text-white tabular-nums"
								>
									Zoom: {zoom.toFixed(1)}x
								</span>
							{/if}
						</p>
					</div>
					<div class="flex shrink-0 items-center gap-2">
						{#if canDelete}
							<button
								onclick={() => (pendingDeleteMedia = lightbox)}
								class="rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-red-500/80"
								type="button"
								aria-label="Hapus media ini"
							>
								<IconTrash class="size-5" />
							</button>
						{/if}
						<button
							onclick={closeLightbox}
							class="rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20 hover:text-red-400"
							type="button"
							aria-label="Tutup"
						>
							<IconX class="size-6" />
						</button>
					</div>
				</div>
			</div>
		</div>

		<!-- Main Media Display -->
		<div
			class="relative flex flex-1 items-center justify-center overflow-hidden p-4"
		>
			{#if mediaList.length > 1}
				<button
					onclick={(event) => {
						event.stopPropagation();
						prevMedia();
					}}
					class="absolute left-3 z-20 flex min-h-11 min-w-11 items-center justify-center rounded-full bg-black/40 p-2.5 text-white transition-colors hover:bg-black/65 sm:left-6 sm:p-3"
					type="button"
					aria-label="Media sebelumnya"
				>
					<IconChevronLeft class="size-7 sm:size-8" />
				</button>
			{/if}

			{#key lightbox.id}
				{#if lightbox.url && lightbox.type === 'image'}
					<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
					<div
						role="application"
						aria-label={`Area zoom dan geser foto ${album.title}`}
						{@attach attachWheel}
						{@attach attachTouch}
						onmousedown={handleMouseDown}
						onmousemove={handleMouseMove}
						onmouseup={handleMouseUp}
						onmouseleave={handleMouseUp}
						ondblclick={handleDoubleClick}
						class="modal-media relative h-full w-full touch-none"
						style={`cursor: ${cursorStyle}`}
					>
						<img
							src={lightbox.url}
							alt={lightbox.caption ?? `${album.title} - ${lightboxIndex + 1}`}
							class="absolute inset-0 size-full object-contain select-none will-change-transform"
							style={imageTransform}
							decoding="async"
							draggable="false"
						>
					</div>
				{:else if lightbox.url && lightbox.type === 'video'}
					<video
						src={lightbox.url}
						controls
						class="modal-media max-h-[75svh] max-w-full rounded-xl"
					>
						<track kind="captions">
					</video>
				{/if}
			{/key}

			{#if mediaList.length > 1}
				<button
					onclick={(event) => {
						event.stopPropagation();
						nextMedia();
					}}
					class="absolute right-3 z-20 flex min-h-11 min-w-11 items-center justify-center rounded-full bg-black/40 p-2.5 text-white transition-colors hover:bg-black/65 sm:right-6 sm:p-3"
					type="button"
					aria-label="Media berikutnya"
				>
					<IconChevronRight class="size-7 sm:size-8" />
				</button>
			{/if}
		</div>

		<!-- Thumbnail Strip -->
		{#if mediaList.length > 1}
			<div class="z-50 border-t border-white/15 bg-black/75 py-3">
				<div class="mx-auto max-w-7xl overflow-x-auto px-4">
					<div class="mx-auto flex w-fit gap-2.5">
						{#each mediaList as thumb, idx (thumb.id)}
							<button
								onclick={() => openLightbox(idx)}
								class={cn(
									'relative size-12 shrink-0 overflow-hidden rounded-lg border-2 transition-[border-color,opacity]',
									idx === lightboxIndex
										? 'border-brand opacity-100'
										: 'border-transparent opacity-45 hover:opacity-100',
								)}
								type="button"
								aria-label={`Lihat media ${idx + 1}`}
							>
								{#if thumb.url && thumb.type === 'image'}
									<img
										src={thumb.url}
										alt={`Thumbnail ${idx + 1}`}
										class="absolute inset-0 size-full object-cover"
										loading="lazy"
										decoding="async"
									>
								{:else if thumb.url && thumb.type === 'video'}
									<video
										src={thumb.url}
										class="absolute inset-0 size-full object-cover"
										muted
										preload="metadata"
									>
										<track kind="captions">
									</video>
									<span
										class="absolute inset-0 flex items-center justify-center bg-black/40 text-white"
										aria-hidden="true"
									>
										<IconPlayerPlay class="size-4" />
									</span>
								{:else}
									<div
										class="flex size-full items-center justify-center bg-white/10 text-white/70"
									>
										<IconPhoto class="size-4" />
									</div>
								{/if}
							</button>
						{/each}
					</div>
				</div>
			</div>
		{/if}
	</div>
{/if}

<!-- Confirm Delete Album -->
<AlertDialog.Root bind:open={deleteAlbumOpen}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Hapus album ini?</AlertDialog.Title>
			<AlertDialog.Description>
				Album <strong>{album?.title ?? ''}</strong> beserta seluruh
				{album?.media.length ?? 0} media di dalamnya akan dihapus permanen.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={deletingAlbum}>Batal</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={deletingAlbum}
				onclick={confirmDeleteAlbum}
			>
				{#if deletingAlbum}
					<Spinner data-icon="inline-start" />
				{/if}
				Hapus Album
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<!-- Confirm Delete Media -->
<AlertDialog.Root
	open={pendingDeleteMedia !== null}
	onOpenChange={(isOpen) => {
		if (!isOpen && !deletingMedia) pendingDeleteMedia = null;
	}}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Hapus media ini?</AlertDialog.Title>
			<AlertDialog.Description>
				{pendingDeleteMedia?.type === 'video' ? 'Video' : 'Foto'} ini akan
				dihapus permanen dari album {album?.title ?? ''}.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={deletingMedia}>Batal</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={deletingMedia}
				onclick={confirmRemoveMedia}
			>
				{#if deletingMedia}
					<Spinner data-icon="inline-start" />
				{/if}
				Hapus Media
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<!-- Confirm Bulk Delete Media -->
<AlertDialog.Root
	open={bulkDeleteOpen}
	onOpenChange={(isOpen) => {
		if (!isOpen && !bulkDeleting) bulkDeleteOpen = false;
	}}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>
				Hapus {selectedMediaIds.length} media terpilih?
			</AlertDialog.Title>
			<AlertDialog.Description>
				Media yang dipilih akan dihapus permanen dari album
				{album?.title ?? ''}.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={bulkDeleting}>Batal</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={bulkDeleting}
				onclick={confirmBulkDelete}
			>
				{#if bulkDeleting}
					<Spinner data-icon="inline-start" />
				{/if}
				Hapus ({selectedMediaIds.length})
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<style>
	@keyframes tile-fade {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes modal-media-enter {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.photo-tile {
		animation: tile-fade 0.3s ease-out both;
	}

	.modal-media {
		animation: modal-media-enter 0.25s cubic-bezier(0.22, 1, 0.36, 1) both;
	}
</style>
