import { albums } from '#lib/constants/albums.ts';
import type { Album } from '#lib/types/albums.ts';

// The combined album keeps the same album/photo order as the main source.
// When video media is added, this collection becomes where it aggregates too.
export function buildAlbumCards(sourceAlbums: Album[] = albums): Album[] {
  const allPhotos = sourceAlbums.flatMap((album) => album.photos);
  if (!allPhotos.length) return [];

  const allAlbum: Album = {
    id: 0,
    title: 'Semua Foto',
    date: 'Semua momen',
    location: 'Semua album',
    cover: allPhotos[allPhotos.length - 1] ?? '',
    photos: allPhotos,
  };

  return [allAlbum, ...sourceAlbums];
}

export function findSourceAlbum(
  activeAlbum: Album,
  photo: string,
  sourceAlbums: Album[] = albums,
): Album | undefined {
  return activeAlbum.id === 0
    ? sourceAlbums.find((album) => album.photos.includes(photo))
    : activeAlbum;
}
