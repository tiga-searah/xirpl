import { describe, expect, it } from 'bun:test';
import { albums } from '#lib/constants/albums.ts';
import {
  buildAlbumCards,
  findSourceAlbum,
} from '#lib/features/albums/album-collections.ts';

describe('albums collection helpers', () => {
  it('prepends the combined "Semua Foto" card with the latest photo as cover', () => {
    const cards = buildAlbumCards(albums);
    const totalPhotos = albums.reduce((sum, a) => sum + a.photos.length, 0);

    expect(cards).toHaveLength(albums.length + 1);
    expect(cards[0].id).toBe(0);
    expect(cards[0].title).toBe('Semua Foto');
    expect(cards[0].photos).toHaveLength(totalPhotos);
    expect(cards[0].cover as string | undefined).toBe(cards[0].photos.at(-1));
  });

  it('returns an empty list when no albums exist', () => {
    expect(buildAlbumCards([])).toEqual([]);
  });

  it('resolves the original source album when viewing "Semua Foto"', () => {
    const cards = buildAlbumCards(albums);
    const allCard = cards[0];
    const targetAlbum = albums[2];
    const targetPhoto = targetAlbum.photos[0];

    expect(findSourceAlbum(allCard, targetPhoto, albums)).toBe(targetAlbum);
    expect(findSourceAlbum(targetAlbum, targetPhoto, albums)).toBe(targetAlbum);
  });
});
