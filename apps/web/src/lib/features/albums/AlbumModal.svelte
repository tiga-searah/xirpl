<script lang="ts">
import ChevronLeft from '@lucide/svelte/icons/chevron-left';
import ChevronRight from '@lucide/svelte/icons/chevron-right';
import X from '@lucide/svelte/icons/x';
import { fade } from 'svelte/transition';
import { enhancedImage } from '#lib/assets/images.ts';
import type { Album } from '#lib/constants/albums.ts';
import { cn } from '#lib/utils.ts';

export interface AlbumModalProps {
  selectedAlbum: Album | null;
  currentImageIndex: number;
  zoom: number;
  position: { x: number; y: number };
  isDragging: boolean;
  onClose: () => void;
  onNext: () => void;
  onPrev: () => void;
  onThumbnailClick: (index: number) => void;
  onWheel: (e: WheelEvent) => void;
  onMouseDown: (e: MouseEvent) => void;
  onMouseMove: (e: MouseEvent) => void;
  onMouseUp: () => void;
  onDoubleClick: () => void;
}

let {
  selectedAlbum,
  currentImageIndex,
  zoom,
  position,
  isDragging,
  onClose,
  onNext,
  onPrev,
  onThumbnailClick,
  onWheel,
  onMouseDown,
  onMouseMove,
  onMouseUp,
  onDoubleClick,
}: AlbumModalProps = $props();

const cursorStyle = $derived(
  zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default',
);

const imageTransform = $derived(
  `transform: scale(${zoom}) translate(${position.x / zoom}px, ${position.y / zoom}px); transition: ${isDragging ? 'none' : 'transform 0.2s ease-out'};`,
);

function nonPassiveWheel(node: HTMLElement, handler: (e: WheelEvent) => void) {
  let currentHandler = handler;
  const listener = (e: WheelEvent) => currentHandler(e);
  node.addEventListener('wheel', listener, { passive: false });
  return {
    update(next: (e: WheelEvent) => void) {
      currentHandler = next;
    },
    destroy() {
      node.removeEventListener('wheel', listener);
    },
  };
}
</script>

{#if selectedAlbum}
  <div
    transition:fade={{ duration: 200 }}
    class="fixed inset-0 z-50 flex flex-col bg-black/65"
    role="dialog"
    aria-modal="true"
    aria-label={selectedAlbum.title}
  >
    <!-- Header -->
    <div
      class="z-50 border-b border-white/15 bg-black/50 shadow-[inset_0_-1px_0_rgba(255,255,255,0.08)]"
    >
      <div class="mx-auto max-w-[1920px] px-4 py-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between">
          <div class="text-white">
            <h2 class="text-xl font-bold">{selectedAlbum.title}</h2>
            <p class="mt-0.5 text-sm font-medium text-white/70">
              {currentImageIndex + 1} dari {selectedAlbum.photos.length} Foto
              {#if zoom > 1}
                <span
                  class="ml-2 rounded bg-indigo-500/20 px-1.5 py-0.5 text-xs text-indigo-300"
                >
                  Zoom: {zoom.toFixed(1)}x
                </span>
              {/if}
            </p>
          </div>
          <button
            onclick={onClose}
            class="rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20 hover:text-red-400"
            type="button"
            aria-label="Tutup"
          >
            <X class="h-6 w-6" />
          </button>
        </div>
      </div>
    </div>

    <!-- Main Image Display -->
    <div
      class="relative flex flex-1 items-center justify-center overflow-hidden p-4"
    >
      <!-- Previous Button -->
      <button
        onclick={(e) => {
          e.stopPropagation();
          onPrev();
        }}
        class="absolute left-4 z-20 rounded-full p-3 text-white transition-colors hover:bg-black/40 sm:left-8"
        type="button"
        aria-label="Foto sebelumnya"
      >
        <ChevronLeft class="h-8 w-8" />
      </button>

      <!-- Image Container -->
      {#key currentImageIndex}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          use:nonPassiveWheel={onWheel}
          onmousedown={onMouseDown}
          onmousemove={onMouseMove}
          onmouseup={onMouseUp}
          onmouseleave={onMouseUp}
          ondblclick={onDoubleClick}
          class="modal-image relative h-full w-full"
          style="cursor: {cursorStyle}"
        >
          <enhanced:img
            src={enhancedImage(selectedAlbum.photos[currentImageIndex])}
            alt={`${selectedAlbum.title} - ${currentImageIndex + 1}`}
            class="absolute inset-0 size-full object-contain select-none"
            style={imageTransform}
            draggable="false"
          />
        </div>
      {/key}

      <!-- Next Button -->
      <button
        onclick={(e) => {
          e.stopPropagation();
          onNext();
        }}
        class="absolute right-4 z-20 rounded-full p-3 text-white transition-colors hover:bg-black/40 sm:right-8"
        type="button"
        aria-label="Foto berikutnya"
      >
        <ChevronRight class="h-8 w-8" />
      </button>
    </div>

    <!-- Thumbnail Strip -->
    <div
      class="z-50 border-t border-white/15 bg-black/75 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
    >
      <div class="scrollbar-minimal mx-auto max-w-7xl overflow-x-auto px-4">
        <div class="flex min-w-max justify-center gap-3 sm:justify-start">
          {#each selectedAlbum.photos as photo, idx (photo)}
            <button
              onclick={() => onThumbnailClick(idx)}
              class={cn(
                'relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 transition-all',
                idx === currentImageIndex
                  ? 'border-indigo-500 opacity-100'
                  : 'border-transparent opacity-40 hover:opacity-100',
              )}
              type="button"
              aria-label={`Lihat foto ${idx + 1}`}
            >
              <enhanced:img
                src={enhancedImage(photo)}
                alt={`Thumbnail ${idx + 1}`}
                class="absolute inset-0 size-full object-cover"
                loading="lazy"
              />
            </button>
          {/each}
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
@keyframes modal-image-enter {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.modal-image {
  animation: modal-image-enter 0.3s ease-out both;
}
</style>
