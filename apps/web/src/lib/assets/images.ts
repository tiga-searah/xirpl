import type { Picture } from '@sveltejs/enhanced-img';

const modules = import.meta.glob<{ default: Picture }>(
  [
    './images/albums/**/*.{avif,gif,heif,jpeg,jpg,png,tiff,webp,svg}',
    './images/banner-*.{avif,gif,heif,jpeg,jpg,png,tiff,webp,svg}',
  ],
  {
    eager: true,
    query: { enhanced: true },
  },
);

const byPublicPath = new Map<string, Picture>(
  Object.entries(modules).map(([key, mod]) => [
    key.replace(/^\.\/images/, '/images'),
    mod.default,
  ]),
);

const rawModules = import.meta.glob<string>(
  [
    './images/*.{avif,gif,heif,jpeg,jpg,png,tiff,webp,svg}',
    '!./images/banner-*.{avif,gif,heif,jpeg,jpg,png,tiff,webp,svg}',
  ],
  {
    eager: true,
    import: 'default',
  },
);

const rawByPublicPath = new Map<string, string>(
  Object.entries(rawModules).map(([key, url]) => [
    key.replace(/^\.\/images/, '/images'),
    url,
  ]),
);

/** Resolve a static `/images/...` path to its `@sveltejs/enhanced-img` Picture object. */
export function enhancedImage(path: string): Picture {
  const pic = byPublicPath.get(path);
  if (!pic) {
    throw new Error(`Missing enhanced image asset for path: ${path}`);
  }
  return pic;
}

/** Resolve a static `/images/...` path to its untouched asset URL. */
export function assetImage(path: string): string {
  const url = rawByPublicPath.get(path);
  if (!url) {
    throw new Error(`Missing image asset for path: ${path}`);
  }
  return url;
}

/** Resolve an animated `/images/nailong-*.webp` path without stripping animation frames. */
export const animatedImage = assetImage;
