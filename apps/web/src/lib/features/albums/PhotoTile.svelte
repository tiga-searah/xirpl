<script lang="ts">
import { enhancedImage } from '#lib/assets/images.ts';
import type { Album } from '#lib/constants/albums.ts';
import { photoSizes } from '#lib/constants/photo-sizes.ts';

let {
  album,
  captionAlbum = undefined,
  photo,
  photoIndex,
  index,
  onClick,
}: {
  album: Album;
  /** Source album for tile metadata when showing the all-photos collection. */
  captionAlbum?: Album;
  photo: string;
  /** Photo position inside its album, used to open the modal on this photo. */
  photoIndex: number;
  /** Position in the collage, only used to set image loading priority. */
  index: number;
  onClick: (album: Album, photoIndex: number) => void;
} = $props();

// Fallback ratio for new photos not yet registered in photoSizes.
const FALLBACK: [number, number] = [4, 3];

const dimensions = $derived(photoSizes[photo] ?? FALLBACK);
const width = $derived(dimensions[0]);
const height = $derived(dimensions[1]);
const displayAlbum = $derived(captionAlbum ?? album);
</script>

<button
  type="button"
  onclick={() => onClick(album, photoIndex)}
  aria-label={`Buka album ${displayAlbum.title}, foto ${photoIndex + 1} dari ${album.photos.length}`}
  class="photo-tile group bg-secondary focus-visible:ring-ring relative block w-full break-inside-avoid overflow-hidden focus-visible:z-10 focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:outline-none"
>
  <!-- Original file width/height: tile height follows the photo's ratio, not forced into a box. -->
  <enhanced:img
    src={enhancedImage(photo)}
    alt={`Foto ${photoIndex + 1} album ${displayAlbum.title}`}
    {width}
    {height}
    class="h-auto w-full"
    loading={index < 6 ? 'eager' : 'lazy'}
    fetchpriority={index < 6 ? 'high' : undefined}
  />
</button>

<style>
@keyframes tile-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.photo-tile {
  animation: tile-fade 0.3s ease-out both;
}
</style>
