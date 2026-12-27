import {
	LEADERBOARD_CACHE_TTL_MS,
	PUBLIC_DATA_CACHE_TTL_MS,
	SESSION_CACHE_TTL_MS,
} from './constants';
import type { EffectiveUser, UserPermissionOverride } from './types';

export const sessionCache = buildTtlCache<CachedSessionValue>(
	SESSION_CACHE_TTL_MS,
	1_000,
);
export const schedulesCache = buildTtlCache<unknown>(
	PUBLIC_DATA_CACHE_TTL_MS,
	100,
);
export const holidaysCache = buildTtlCache<unknown>(
	PUBLIC_DATA_CACHE_TTL_MS,
	100,
);
export const structureCache = buildTtlCache<unknown>(
	PUBLIC_DATA_CACHE_TTL_MS,
	10,
);
export const leaderboardCache = buildTtlCache<unknown>(
	LEADERBOARD_CACHE_TTL_MS,
	100,
);

/**
 * Lightweight bounded in-memory TTL cache for single-process deployments.
 * Entries expire lazily on read and evict oldest inserted keys when `maxEntries` is reached.
 * @param defaultTtlMs Default entry lifetime in milliseconds.
 * @param maxEntries Maximum number of cached entries before oldest eviction.
 */
export function buildTtlCache<V>(defaultTtlMs: number, maxEntries = 500) {
	const store = new Map<string, { value: V; expiresAtMs: number }>();

	return {
		get(key: string, nowMs = Date.now()): V | undefined {
			const entry = store.get(key);
			if (!entry) {
				return undefined;
			}
			if (entry.expiresAtMs <= nowMs) {
				store.delete(key);
				return undefined;
			}
			return entry.value;
		},

		set(key: string, value: V, ttlMs = defaultTtlMs, nowMs = Date.now()) {
			if (ttlMs <= 0) {
				store.delete(key);
				return;
			}
			if (store.has(key)) {
				store.delete(key);
			} else if (store.size >= maxEntries) {
				const oldestKey = store.keys().next().value;
				if (oldestKey !== undefined) {
					store.delete(oldestKey);
				}
			}
			store.set(key, { value, expiresAtMs: nowMs + ttlMs });
		},

		delete(key: string) {
			store.delete(key);
		},

		deleteWhere(predicate: (key: string, value: V) => boolean) {
			for (const [key, entry] of store.entries()) {
				if (predicate(key, entry.value)) {
					store.delete(key);
				}
			}
		},

		clear() {
			store.clear();
		},

		get size() {
			return store.size;
		},
	};
}

/**
 * Removes a single session entry from the in-memory session cache.
 * @param sessionId Session UUID.
 */
export function invalidateSessionCache(sessionId: string) {
	sessionCache.delete(sessionId);
}

/**
 * Removes every cached session belonging to the given user ID.
 * Call after role, permission, profile, or soft-delete changes.
 * @param userId Owner user UUID.
 */
export function invalidateUserSessionsCache(userId: string) {
	sessionCache.deleteWhere((_key, entry) => entry.user.id === userId);
}

export interface CachedSessionValue {
	session: {
		id: string;
		expiresAt: Date;
	};
	user: EffectiveUser;
	permissions: UserPermissionOverride[];
}
