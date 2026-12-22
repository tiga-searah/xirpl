import { describe, expect, test } from 'bun:test';
import {
	computeBazaarOrderPrice,
	normalizeBazaarFlavors,
} from '../../src/lib/utils/activities';

describe('normalizeBazaarFlavors', () => {
	test('collapses duplicates, handles mixed picks, and normalizes original/unknowns', () => {
		expect(normalizeBazaarFlavors(undefined)).toEqual([]);
		expect(normalizeBazaarFlavors([])).toEqual([]);
		expect(
			normalizeBazaarFlavors([
				'Pedas+Manis+pedas',
				'pedas+original',
				'unknown',
				' balado + manis ',
			]),
		).toEqual(['pedas+manis', 'original', 'original', 'balado+manis']);
	});
});

describe('computeBazaarOrderPrice', () => {
	test('multiplies combined item count by unit price', () => {
		expect(computeBazaarOrderPrice(2, 1)).toBe(15_000);
		expect(computeBazaarOrderPrice(0, 3)).toBe(15_000);
		expect(computeBazaarOrderPrice(0, 0)).toBe(0);
	});
});
