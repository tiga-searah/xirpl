import { describe, expect, test } from 'bun:test';
import { createTtlCache } from '../../src/lib/cache';
import {
	createRateLimiter,
	resolveRateLimitChecks,
} from '../../src/plugins/rate-limit';

describe('createTtlCache', () => {
	test('stores, expires, and evicts oldest entries when maxEntries is reached', () => {
		const cache = createTtlCache<string>(1_000, 2);

		cache.set('a', 'first', 1_000, 100);
		cache.set('b', 'second', 1_000, 100);
		expect(cache.get('a', 500)).toBe('first');
		expect(cache.get('a', 1_100)).toBeUndefined();

		cache.set('b', 'second-updated', 1_000, 1_100);
		cache.set('c', 'third', 1_000, 1_100);
		cache.set('d', 'fourth', 1_000, 1_100);
		expect(cache.size).toBe(2);
		expect(cache.get('b', 1_200)).toBeUndefined();
		expect(cache.get('c', 1_200)).toBe('third');
		expect(cache.get('d', 1_200)).toBe('fourth');
	});

	test('supports deleteWhere predicate invalidation', () => {
		const cache = createTtlCache<{ userId: string }>(1_000);
		cache.set('s1', { userId: 'u1' });
		cache.set('s2', { userId: 'u2' });
		cache.set('s3', { userId: 'u1' });

		cache.deleteWhere((_key, value) => value.userId === 'u1');
		expect(cache.get('s1')).toBeUndefined();
		expect(cache.get('s3')).toBeUndefined();
		expect(cache.get('s2')).toEqual({ userId: 'u2' });
	});
});

describe('rate limiting', () => {
	test('enforces fixed-window limits and resets after window expires', () => {
		const limiter = createRateLimiter();

		expect(limiter.consume('k', 2, 1_000, 0)).toEqual({
			allowed: true,
			limit: 2,
			remaining: 1,
			resetAtMs: 1_000,
		});
		expect(limiter.consume('k', 2, 1_000, 200)).toEqual({
			allowed: true,
			limit: 2,
			remaining: 0,
			resetAtMs: 1_000,
		});
		expect(limiter.consume('k', 2, 1_000, 400).allowed).toBe(false);
		expect(limiter.consume('k', 2, 1_000, 1_000).allowed).toBe(true);
	});

	test('keys authenticated requests by userId rather than shared school IP', () => {
		const studentA = resolveRateLimitChecks({
			method: 'GET',
			pathname: '/api/journals',
			userId: 'user-a',
			ip: '203.0.113.10',
		});
		const studentB = resolveRateLimitChecks({
			method: 'GET',
			pathname: '/api/journals',
			userId: 'user-b',
			ip: '203.0.113.10',
		});

		expect(studentA[0]?.key).not.toBe(studentB[0]?.key);
		expect(studentA[0]?.key).toContain('user:user-a');
		expect(studentB[0]?.key).toContain('user:user-b');
	});

	test('scopes login limits by account identifier plus generous IP backstop', () => {
		const checks = resolveRateLimitChecks({
			method: 'POST',
			pathname: '/api/auth/login',
			userId: null,
			ip: '203.0.113.10',
			loginIdentifier: 'akmal',
		});

		expect(checks).toHaveLength(2);
		expect(checks[0]?.rule.limit).toBeGreaterThanOrEqual(100);
		expect(checks[1]?.key).toContain('acct:203.0.113.10:akmal');
		expect(checks[1]?.rule.limit).toBe(10);
	});

	test('keys presign and sync routes per userId', () => {
		const presign = resolveRateLimitChecks({
			method: 'POST',
			pathname: '/api/storage/public/presign',
			userId: 'user-a',
			ip: '203.0.113.10',
		});
		const sync = resolveRateLimitChecks({
			method: 'POST',
			pathname: '/api/assignments/classroom/sync',
			userId: 'user-a',
			ip: '203.0.113.10',
		});

		expect(presign[0]?.key).toBe('storage-presign:user:user-a');
		expect(sync[0]?.key).toBe('external-sync:user:user-a');
	});
});
