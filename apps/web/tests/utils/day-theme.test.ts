import { describe, expect, test } from 'vitest';
import { resolveDayTheme } from '../../src/lib/utils/day-theme';

describe('resolveDayTheme', () => {
	test('maps Tuesday WIB to green', () => {
		// 2026-12-22 02:00 UTC = 2026-12-22 09:00 WIB (Tuesday)
		expect(resolveDayTheme(new Date('2026-12-22T02:00:00Z'))).toBe('green');
	});

	test('maps Friday WIB to yellow', () => {
		// 2026-12-24 18:00 UTC = 2026-12-25 01:00 WIB (Friday)
		expect(resolveDayTheme(new Date('2026-12-24T18:00:00Z'))).toBe('yellow');
	});

	test('maps November 25 WIB to yellow regardless of weekday', () => {
		// 2026-11-24 17:30 UTC = 2026-11-25 00:30 WIB (Wednesday)
		expect(resolveDayTheme(new Date('2026-11-24T17:30:00Z'))).toBe('yellow');
	});

	test('maps Monday/Wednesday/Thursday/weekend WIB to blue', () => {
		expect(resolveDayTheme(new Date('2026-12-21T02:00:00Z'))).toBe('blue');
		expect(resolveDayTheme(new Date('2026-12-26T02:00:00Z'))).toBe('blue');
	});
});
