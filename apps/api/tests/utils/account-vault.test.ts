import { beforeAll, describe, expect, test } from 'bun:test';
import { MAX_SAVED_ACCOUNTS } from '#lib/constants';
import {
	parseAccountVault,
	removeAccountVault,
	serializeAccountVault,
	upsertAccountVault,
} from '#lib/utils/account-vault';

beforeAll(() => {
	process.env.TOKEN_ENCRYPTION_KEY = 'b'.repeat(64);
});

describe('account vault helpers', () => {
	test('round-trips encrypted account entries', () => {
		const entries = [
			{ sessionId: 's1', refreshToken: 'rt1' },
			{ sessionId: 's2', refreshToken: 'rt2' },
		];
		const encoded = serializeAccountVault(entries);
		expect(encoded).not.toContain('rt1');
		expect(parseAccountVault(encoded)).toEqual(entries);
	});

	test('returns empty array for missing or tampered payloads', () => {
		expect(parseAccountVault(undefined)).toEqual([]);
		expect(parseAccountVault('')).toEqual([]);
		expect(parseAccountVault('not-valid-encrypted-data')).toEqual([]);
	});

	test('upserts by sessionId, moves latest to front, and enforces max limit', () => {
		let entries = [{ sessionId: 's1', refreshToken: 'old' }];
		entries = upsertAccountVault(entries, {
			sessionId: 's2',
			refreshToken: 'rt2',
		});
		entries = upsertAccountVault(entries, {
			sessionId: 's1',
			refreshToken: 'new',
		});
		expect(entries).toEqual([
			{ sessionId: 's1', refreshToken: 'new' },
			{ sessionId: 's2', refreshToken: 'rt2' },
		]);

		for (let i = 3; i <= MAX_SAVED_ACCOUNTS + 3; i++) {
			entries = upsertAccountVault(entries, {
				sessionId: `s${i}`,
				refreshToken: `rt${i}`,
			});
		}
		expect(entries).toHaveLength(MAX_SAVED_ACCOUNTS);
		expect(entries[0]?.sessionId).toBe(`s${MAX_SAVED_ACCOUNTS + 3}`);
	});

	test('removes matching session entry', () => {
		const entries = [
			{ sessionId: 's1', refreshToken: 'rt1' },
			{ sessionId: 's2', refreshToken: 'rt2' },
		];
		expect(removeAccountVault(entries, 's1')).toEqual([
			{ sessionId: 's2', refreshToken: 'rt2' },
		]);
	});
});
