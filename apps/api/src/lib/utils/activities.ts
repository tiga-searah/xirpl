import { BAZAAR_MAX_FLAVOR_ITEMS, BAZAAR_UNIT_PRICE } from '#lib/constants';

const BAZAAR_FLAVOR_LOOKUP: Record<string, true> = {
	pedas: true,
	balado: true,
	manis: true,
	original: true,
};

/**
 * Normalizes per-item bazaar food flavor picks (`"pedas"`, `"original"`, or mixed `"pedas+manis"`).
 * Drops unknown tokens, collapses duplicates within each entry, and falls back to `"original"`.
 * @param flavors Optional array of raw flavor entries.
 * @returns Normalized flavor list capped at `BAZAAR_MAX_FLAVOR_ITEMS`.
 */
export function normalizeBazaarFlavors(flavors: string[] | undefined) {
	if (!flavors || flavors.length === 0) {
		return [];
	}

	return flavors
		.map((entry) => {
			const tokens = [
				...new Set(
					entry
						.toLowerCase()
						.split('+')
						.map((token) => token.trim()),
				),
			].filter((token) => BAZAAR_FLAVOR_LOOKUP[token] === true);

			if (tokens.length === 0 || tokens.includes('original')) {
				return 'original';
			}
			return tokens.join('+');
		})
		.slice(0, BAZAAR_MAX_FLAVOR_ITEMS);
}

/**
 * Computes total bazaar order price from food and drink quantities.
 * @param foodQty Food item quantity.
 * @param drinkQty Drink item quantity.
 * @returns Total price in IDR (`BAZAAR_UNIT_PRICE * (foodQty + drinkQty)`).
 */
export function computeBazaarOrderPrice(foodQty: number, drinkQty: number) {
	return BAZAAR_UNIT_PRICE * (foodQty + drinkQty);
}
