import type { Picture } from '@sveltejs/enhanced-img';

const modules = import.meta.glob<string>(
  './images/**/*.{avif,gif,heif,jpeg,jpg,png,tiff,webp,svg}',
  {
    eager: true,
    query: '?url',
    import: 'default',
  },
);

const byPublicPath = new Map<string, Picture>(
  Object.entries(modules).map(([key, url]) => [
    key.replace(/^\.\/images/, '/images'),
    {
      sources: {},
      img: {
        src: url,
        w: undefined as unknown as number,
        h: undefined as unknown as number,
      },
    },
  ]),
);

/** Dev-only resolver returning raw asset URLs without Sharp/imagetools transforms. */
export function enhancedImage(path: string): Picture {
  const pic = byPublicPath.get(path);
  if (!pic) {
    throw new Error(`Missing enhanced image asset for path: ${path}`);
  }
  return pic;
}
