import { describe, expect, test } from 'vitest';
import {
	formatRupiah,
	formatWibDate,
	formatWibTime,
	getInitials,
	sanitizeNextPath,
} from '../../src/lib/utils/format';

describe('format utils', () => {
	test('formats IDR amounts without spaces', () => {
		expect(formatRupiah(5000)).toBe('Rp5.000');
		expect(formatRupiah(0)).toBe('Rp0');
	});

	test('formats timestamps in WIB (UTC+7)', () => {
		expect(formatWibDate('2026-12-21T20:00:00Z')).toBe('22 Des 2026');
		expect(formatWibTime('2026-12-21T23:45:00Z')).toBe('06:45 WIB');
	});

	test('rejects unsafe redirect paths', () => {
		expect(sanitizeNextPath('/journals?tab=month')).toBe('/journals?tab=month');
		expect(sanitizeNextPath('//evil.com')).toBe('/');
		expect(sanitizeNextPath('https://evil.com')).toBe('/');
		expect(sanitizeNextPath('/login?next=/foo')).toBe('/');
		expect(sanitizeNextPath('/foo\\bar')).toBe('/');
		expect(sanitizeNextPath(null)).toBe('/');
	});

	test('derives initials', () => {
		expect(getInitials('Arya Pratama')).toBe('AP');
		expect(getInitials('Budi')).toBe('BU');
		expect(getInitials('   ')).toBe('?');
	});
});
