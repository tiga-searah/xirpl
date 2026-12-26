import { GROWTH_BADGE_ARTWORK } from './growth.js';
import { HABIT_BADGE_ARTWORK } from './habits.js';
import { SOCIAL_BADGE_ARTWORK } from './social.js';
import {
	type BadgeArtwork,
	type BadgeEmblemPalette,
	type BadgeShapeTier,
	type BadgeTier,
	resolveBadgeShapeTier,
	resolveBadgeTier,
	TIER_PALETTES,
} from './types.js';

export const BADGE_ARTWORK: Record<string, BadgeArtwork> = {
	...HABIT_BADGE_ARTWORK,
	...GROWTH_BADGE_ARTWORK,
	...SOCIAL_BADGE_ARTWORK,
};

/**
 * Returns the SVG emblem artwork definition for an achievement family,
 * falling back to the default rosette emblem when the family is unknown.
 * @param family Achievement family slug.
 */
export function getBadgeArtwork(family: string | null | undefined) {
	if (family && family in BADGE_ARTWORK) {
		return BADGE_ARTWORK[family];
	}
	return SOCIAL_BADGE_ARTWORK.default;
}

export {
	type BadgeArtwork,
	type BadgeEmblemPalette,
	type BadgeShapeTier,
	type BadgeTier,
	resolveBadgeShapeTier,
	resolveBadgeTier,
	TIER_PALETTES,
};
