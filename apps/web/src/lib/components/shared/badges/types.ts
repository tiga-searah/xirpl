/**
 * Color tokens injected into each badge emblem renderer so a single piece of
 * artwork harmonizes across bronze, silver, gold, and locked tiers.
 */
export interface BadgeEmblemPalette {
	primary: string;
	secondary: string;
	light: string;
	dark: string;
	accent: string;
}

export type BadgeShapeTier = 'bronze' | 'silver' | 'gold';

export type BadgeTier = BadgeShapeTier | 'locked';

export interface BadgeArtwork {
	render(palette: BadgeEmblemPalette): string;
}

export const TIER_PALETTES = {
	bronze: {
		primary: '#d97724',
		secondary: '#9a3e0d',
		light: '#ffedd5',
		dark: '#2e1003',
		accent: '#fbbf24',
	},
	silver: {
		primary: '#94a3b8',
		secondary: '#475569',
		light: '#ffffff',
		dark: '#0f172a',
		accent: '#7dd3fc',
	},
	gold: {
		primary: '#f59e0b',
		secondary: '#b45309',
		light: '#fefce8',
		dark: '#3b1502',
		accent: '#fde047',
	},
	locked: {
		primary: '#7c8b9e',
		secondary: '#475569',
		light: '#cbd5e1',
		dark: '#1e293b',
		accent: '#94a3b8',
	},
} as const satisfies Record<BadgeTier, BadgeEmblemPalette>;

/**
 * Resolves an API tier string into its base silhouette tier so locked badges
 * retain the unmistakable outline of their rank.
 * @param tier Raw tier value from the achievement record.
 */
export function resolveBadgeShapeTier(
	tier: string | null | undefined,
): BadgeShapeTier {
	switch (tier?.toLowerCase()) {
		case 'bronze':
			return 'bronze';
		case 'gold':
			return 'gold';
		default:
			return 'silver';
	}
}

/**
 * Normalizes an API tier string and locked state into a canonical BadgeTier.
 * @param tier Raw tier value from the achievement record.
 * @param locked Whether the badge is still locked for the viewer.
 */
export function resolveBadgeTier(
	tier: string | null | undefined,
	locked = false,
): BadgeTier {
	if (locked) return 'locked';
	return resolveBadgeShapeTier(tier);
}
