import type { Picture } from '@sveltejs/enhanced-img';

const modules = import.meta.glob<{ default: Picture }>(
  './images/**/*.{avif,gif,heif,jpeg,jpg,png,tiff,webp,svg}',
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

/** Resolve a static `/images/...` path to its `@sveltejs/enhanced-img` Picture object. */
export function enhancedImage(path: string): Picture {
  const pic = byPublicPath.get(path);
  if (!pic) {
    throw new Error(`Missing enhanced image asset for path: ${path}`);
  }
  return pic;
}
