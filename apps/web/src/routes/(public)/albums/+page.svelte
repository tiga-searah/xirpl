<script lang="ts">
import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
import { SITE_NAME } from '@xirpl/shared';
import type { Component } from 'svelte';
import { enhancedImage } from '#lib/assets/images.ts';
import PageHero from '#lib/components/shared/PageHero.svelte';
import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
import { type Album, albums } from '#lib/constants/albums.ts';
import {
  buildAlbumCards,
  findSourceAlbum,
} from '#lib/features/albums/album-collections.ts';
import type { AlbumModalProps } from '#lib/features/albums/AlbumModal.svelte';
import PhotoTile from '#lib/features/albums/PhotoTile.svelte';

const albumCards = buildAlbumCards(albums);

let activeAlbum = $state<Album | null>(null);
let selectedAlbum = $state<Album | null>(null);
let currentImageIndex = $state(0);
let zoom = $state(1);
let isDragging = $state(false);
let position = $state({ x: 0, y: 0 });
let dragStart = $state({ x: 0, y: 0 });
let initialPosition = $state({ x: 0, y: 0 });

let AlbumModalComp = $state<Component<AlbumModalProps> | null>(null);

async function openPhoto(album: Album, photoIndex = 0) {
  selectedAlbum = album;
  currentImageIndex = photoIndex;
  if (!AlbumModalComp) {
    const mod = await import('#lib/features/albums/AlbumModal.svelte');
    AlbumModalComp = mod.default;
  }
}

function closeAlbum() {
  selectedAlbum = null;
  currentImageIndex = 0;
  zoom = 1;
  position = { x: 0, y: 0 };
}

function nextImage() {
  if (!selectedAlbum) return;
  currentImageIndex =
    currentImageIndex === selectedAlbum.photos.length - 1
      ? 0
      : currentImageIndex + 1;
  zoom = 1;
  position = { x: 0, y: 0 };
}

function prevImage() {
  if (!selectedAlbum) return;
  currentImageIndex =
    currentImageIndex === 0
      ? selectedAlbum.photos.length - 1
      : currentImageIndex - 1;
  zoom = 1;
  position = { x: 0, y: 0 };
}

function handleWheel(e: WheelEvent) {
  if (!selectedAlbum) return;
  e.preventDefault();
  const delta = e.deltaY * -0.001;
  const newZoom = Math.min(Math.max(1, zoom + delta), 4);
  if (newZoom === 1) {
    position = { x: 0, y: 0 };
  }
  zoom = newZoom;
}

function handleMouseDown(e: MouseEvent) {
  if (zoom > 1) {
    isDragging = true;
    dragStart = { x: e.clientX, y: e.clientY };
    initialPosition = { ...position };
  }
}

function handleMouseMove(e: MouseEvent) {
  if (isDragging && zoom > 1) {
    position = {
      x: initialPosition.x + (e.clientX - dragStart.x),
      y: initialPosition.y + (e.clientY - dragStart.y),
    };
  }
}

function handleMouseUp() {
  isDragging = false;
}

function handleDoubleClick() {
  if (zoom > 1) {
    zoom = 1;
    position = { x: 0, y: 0 };
  } else {
    zoom = 2;
  }
}

function handleThumbnailClick(idx: number) {
  currentImageIndex = idx;
  zoom = 1;
  position = { x: 0, y: 0 };
}

function handleKeyDown(e: KeyboardEvent) {
  if (!selectedAlbum) return;
  if (e.key === 'Escape') closeAlbum();
  if (e.key === 'ArrowRight') nextImage();
  if (e.key === 'ArrowLeft') prevImage();
}

$effect(() => {
  if (selectedAlbum) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
  return () => {
    document.body.style.overflow = '';
  };
});
</script>

<svelte:window onkeydown={handleKeyDown} />

<svelte:head>
  <title>Album Foto | {SITE_NAME}</title>
  <meta name="description" content={`Photo album of ${SITE_NAME} of Skansaka`} />
</svelte:head>

<div
  class="bg-background text-foreground min-h-screen transition-colors duration-300"
>
  <!-- Header -->
  <div class="hero-enter mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
    <PageHero
      pill="Album"
      title="Galeri Momen"
      desc="Kumpulan foto Kelas XI RPL SMKN 1 Kandeman, dari kegiatan kelas sampai momen seru bareng."
    >
      <XiRplMascot
        pose="cozy"
        size={150}
        class="hidden h-auto w-28 shrink-0 sm:block sm:w-36"
      />
    </PageHero>
  </div>

  <!-- Main Content -->
  <div class="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
    {#if activeAlbum}
      <button
        type="button"
        onclick={() => (activeAlbum = null)}
        class="text-muted-foreground hover:text-foreground focus-visible:ring-ring mb-5 inline-flex cursor-pointer items-center gap-2 rounded-lg text-sm font-bold transition-colors focus-visible:ring-2 focus-visible:outline-none"
      >
        <ArrowLeftIcon class="size-4" /> Semua album
      </button>
      <div class="mb-6">
        <h2
          class="text-foreground text-2xl font-bold md:text-3xl dark:text-white"
        >
          {activeAlbum.title}
        </h2>
        <p class="text-muted-foreground mt-1 text-sm">
          {activeAlbum.photos.length} foto · {activeAlbum.date}
        </p>
      </div>
      <div
        class="border-border bg-secondary duo-card columns-2 gap-0 overflow-hidden rounded-2xl sm:columns-3 lg:columns-4"
      >
        {#each activeAlbum.photos as photo, photoIndex (photo)}
          {@const sourceAlbum = findSourceAlbum(activeAlbum, photo)}
          <PhotoTile
            album={activeAlbum}
            captionAlbum={sourceAlbum}
            {photo}
            {photoIndex}
            index={photoIndex}
            onClick={openPhoto}
          />
        {/each}
      </div>
    {:else if albumCards.length}
      <div
        class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6"
      >
        {#each albumCards as album, index (album.id)}
          <button
            type="button"
            onclick={() => (activeAlbum = album)}
            aria-label={`Buka album ${album.title}, ${album.photos.length} foto`}
            class="album-card group focus-visible:ring-ring duo-card duo-press overflow-hidden rounded-2xl text-left focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            style="--delay: {Math.min(index, 8) * 50}ms"
          >
            <div class="bg-secondary relative aspect-4/5 overflow-hidden">
              {#if album.cover}
                <enhanced:img
                  src={enhancedImage(album.cover)}
                  alt={`Sampul album ${album.title}`}
                  class="absolute inset-0 size-full object-cover object-center"
                  loading={index < 4 ? 'eager' : 'lazy'}
                  fetchpriority={index < 4 ? 'high' : undefined}
                />
              {/if}
            </div>
            <div class="p-3 sm:p-4">
              <h3
                class="text-foreground text-sm font-extrabold tracking-wide uppercase sm:text-base dark:text-white"
              >
                {album.title}
              </h3>
              <p class="text-muted-foreground mt-1 text-xs font-bold">
                {album.photos.length} foto
              </p>
              <p class="text-muted-foreground mt-1 truncate text-xs">
                {album.date}
              </p>
            </div>
          </button>
        {/each}
      </div>
    {:else}
      <div
        class="border-border bg-card duo-card flex flex-col items-center gap-3 rounded-3xl px-6 py-8 text-center"
      >
        <XiRplMascot
          pose="cozy"
          size={160}
          class="h-auto w-full max-w-[160px]"
        />
        <p class="text-muted-foreground font-medium">
          Belum ada album. Momen pertama menunggu untuk diabadikan!
        </p>
      </div>
    {/if}

    <!-- Slideshow Modal - dynamically imported -->
    {#if AlbumModalComp}
      <AlbumModalComp
        {selectedAlbum}
        {currentImageIndex}
        {zoom}
        {position}
        {isDragging}
        onClose={closeAlbum}
        onNext={nextImage}
        onPrev={prevImage}
        onThumbnailClick={handleThumbnailClick}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onDoubleClick={handleDoubleClick}
      />
    {/if}
  </div>
</div>

<style>
@keyframes hero-enter {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes card-enter {
  from {
    opacity: 0;
    translate: 0 16px;
  }
  to {
    opacity: 1;
    translate: 0 0;
  }
}

.hero-enter {
  animation: hero-enter 0.8s cubic-bezier(0.16, 1, 0.3, 1) both;
}

.album-card {
  animation: card-enter 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
  animation-delay: var(--delay, 0ms);
}
</style>
