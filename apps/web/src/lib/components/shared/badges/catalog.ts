import { CATALOG_HABITS_ARTWORK } from './catalog-habits.js';
import { CATALOG_SOCIAL_ARTWORK } from './catalog-social.js';
import { CATALOG_TIME_ARTWORK } from './catalog-time.js';
import { SOCIAL_BADGE_ARTWORK } from './social.js';
import type { BadgeArtwork, BadgeEmblemPalette } from './types.js';

export type CatalogBadgeCategory = 'deadlines' | 'habits' | 'social' | 'misc';

export const CATALOG_BADGE_ARTWORK: Record<string, BadgeArtwork> = {
	...CATALOG_TIME_ARTWORK,
	...CATALOG_HABITS_ARTWORK,
	...CATALOG_SOCIAL_ARTWORK,
};

export const CATALOG_BADGE_CATEGORIES: Record<string, CatalogBadgeCategory> = {
	'detik-detik-terakhir': 'deadlines',
	'clutch-player': 'deadlines',
	'jalur-langit': 'deadlines',
	'burung-hantu': 'habits',
	'kalong-rpl': 'habits',
	'early-bird': 'habits',
	'no-skip-day': 'habits',
	pemalas: 'habits',
	'atlet-rebahan': 'habits',
	'pelari-kalcer': 'habits',
	'jos-gandos': 'social',
	'wong-jago': 'social',
	'sultan-kelas': 'social',
	'bendahara-paling-sabar': 'social',
	'anti-ketinggalan': 'social',
	'pejuang-bazar': 'misc',
	collector: 'misc',
};

export const CATALOG_CATEGORY_PALETTES = {
	deadlines: {
		primary: '#f97316',
		secondary: '#dc2626',
		light: '#fff7ed',
		dark: '#450a0a',
		accent: '#fde047',
	},
	habits: {
		primary: '#818cf8',
		secondary: '#4f46e5',
		light: '#eef2ff',
		dark: '#1e1b4b',
		accent: '#67e8f9',
	},
	social: {
		primary: '#34d399',
		secondary: '#0d9488',
		light: '#ecfdf5',
		dark: '#042f2e',
		accent: '#fde68a',
	},
	misc: {
		primary: '#38bdf8',
		secondary: '#0284c7',
		light: '#f0f9ff',
		dark: '#082f49',
		accent: '#fde047',
	},
	locked: {
		primary: '#7c8b9e',
		secondary: '#475569',
		light: '#cbd5e1',
		dark: '#1e293b',
		accent: '#94a3b8',
	},
} as const satisfies Record<
	CatalogBadgeCategory | 'locked',
	BadgeEmblemPalette
>;

/**
 * Resolves the silhouette category for a catalog badge using an explicit
 * category when provided or falling back to its known slug mapping.
 * @param slug Catalog badge slug.
 * @param category Optional explicit category from the API.
 */
export function resolveCatalogCategory(
	slug: string | null | undefined,
	category?: string | null,
): CatalogBadgeCategory {
	switch (category?.toLowerCase()) {
		case 'deadlines':
			return 'deadlines';
		case 'habits':
			return 'habits';
		case 'social':
			return 'social';
		case 'misc':
			return 'misc';
		default:
			if (slug && slug in CATALOG_BADGE_CATEGORIES) {
				return CATALOG_BADGE_CATEGORIES[slug];
			}
			return 'misc';
	}
}

/**
 * Returns the SVG emblem artwork definition for a catalog badge slug, falling
 * back to the default rosette emblem when the slug is unknown.
 * @param slug Catalog badge slug.
 */
export function getCatalogArtwork(slug: string | null | undefined) {
	if (slug && slug in CATALOG_BADGE_ARTWORK) {
		return CATALOG_BADGE_ARTWORK[slug];
	}
	return SOCIAL_BADGE_ARTWORK.default;
}
