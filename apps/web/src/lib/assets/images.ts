const rawModules = import.meta.glob<string>('./images/nailong-*.webp', {
	eager: true,
	import: 'default',
});

const rawByPublicPath = new Map<string, string>(
	Object.entries(rawModules).map(([key, url]) => [
		key.replace(/^\.\/images/, '/images'),
		url,
	]),
);

/**
 * Resolves a static `/images/nailong-*.webp` path to its untouched asset URL
 * so animated WebP frames are preserved by Vite.
 */
export function animatedImage(path: string): string {
	const url = rawByPublicPath.get(path);
	if (!url) {
		throw new Error(`Missing animated image asset for path: ${path}`);
	}
	return url;
}

export const assetImage = animatedImage;
