<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconChevronLeft from '@tabler/icons-svelte-runes/icons/chevron-left';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import IconPhoto from '@tabler/icons-svelte-runes/icons/photo';
	import IconPlayerPlay from '@tabler/icons-svelte-runes/icons/player-play';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import { fade } from 'svelte/transition';
	import type { api } from '#lib/api/client.js';
	import { cn } from '#lib/utils/cn.js';

	type AlbumDetail = Treaty.Data<ReturnType<typeof api.albums>['get']>['data'];
	type AlbumMedia = AlbumDetail['media'][number];

	const MIN_ZOOM = 1;
	const MAX_ZOOM = 4;

	let {
		albumTitle,
		mediaList,
		index = $bindable<number | null>(null),
		canDelete,
		disabledKeys = false,
		onRequestDelete,
	}: {
		albumTitle: string;
		mediaList: AlbumMedia[];
		index: number | null;
		canDelete: boolean;
		disabledKeys?: boolean;
		onRequestDelete: (item: AlbumMedia) => void;
	} = $props();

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

	let lightbox = $derived(index !== null ? (mediaList[index] ?? null) : null);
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

	function closeLightbox() {
		index = null;
		resetTransform();
	}

	function selectMedia(nextIdx: number) {
		index = nextIdx;
		resetTransform();
	}

	function prevMedia() {
		if (mediaList.length === 0 || index === null) return;
		index = (index - 1 + mediaList.length) % mediaList.length;
		resetTransform();
	}

	function nextMedia() {
		if (mediaList.length === 0 || index === null) return;
		index = (index + 1) % mediaList.length;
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
		if (index === null || disabledKeys) return;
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
</script>

<svelte:window onkeydown={handleKeydown} />

{#if lightbox && index !== null}
	<div
		{@attach attachPortal}
		transition:fade={{ duration: 180 }}
		class="fixed inset-0 z-50 flex flex-col bg-black/80 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
		aria-label={albumTitle}
	>
		<div class="z-50 border-b border-white/15 bg-black/55">
			<div class="mx-auto max-w-480 px-4 py-3.5 sm:px-6 lg:px-8">
				<div class="flex items-center justify-between gap-3">
					<div class="min-w-0 text-white">
						<h2 class="truncate text-lg font-semibold sm:text-xl">
							{albumTitle}
						</h2>
						<p
							class="mt-0.5 text-xs font-medium text-white/75 tabular-nums sm:text-sm"
						>
							{index + 1} dari {mediaList.length} Media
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
								onclick={() => onRequestDelete(lightbox)}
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
						aria-label={`Area zoom dan geser foto ${albumTitle}`}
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
							alt={lightbox.caption ?? `${albumTitle} - ${index + 1}`}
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

		{#if mediaList.length > 1}
			<div class="z-50 border-t border-white/15 bg-black/75 py-3">
				<div class="mx-auto max-w-7xl overflow-x-auto px-4">
					<div class="mx-auto flex w-fit gap-2.5">
						{#each mediaList as thumb, idx (thumb.id)}
							<button
								onclick={() => selectMedia(idx)}
								class={cn(
									'relative size-12 shrink-0 overflow-hidden rounded-lg border-2 transition-[border-color,opacity]',
									idx === index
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

<style>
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

	.modal-media {
		animation: modal-media-enter 0.25s cubic-bezier(0.22, 1, 0.36, 1) both;
	}
</style>
