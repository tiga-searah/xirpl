import { RATE_LIMIT_WINDOW_MS } from '#lib/constants';

const SKIP_PATHS = ['/api/health', '/api/checkins/rfid'];

const RULES = {
	loginAccount: {
		name: 'login-account',
		limit: 10,
		windowMs: RATE_LIMIT_WINDOW_MS,
	},
	loginIpBackstop: {
		name: 'login-ip',
		limit: 120,
		windowMs: RATE_LIMIT_WINDOW_MS,
	},
	authToken: {
		name: 'auth-token',
		limit: 120,
		windowMs: RATE_LIMIT_WINDOW_MS,
	},
	presign: {
		name: 'storage-presign',
		limit: 30,
		windowMs: RATE_LIMIT_WINDOW_MS,
	},
	externalSync: {
		name: 'external-sync',
		limit: 10,
		windowMs: RATE_LIMIT_WINDOW_MS,
	},
	globalUser: {
		name: 'global-user',
		limit: 240,
		windowMs: RATE_LIMIT_WINDOW_MS,
	},
	globalIp: {
		name: 'global-ip',
		limit: 600,
		windowMs: RATE_LIMIT_WINDOW_MS,
	},
} as const satisfies Record<string, RateLimitRule>;

/**
 * Builds an in-memory fixed-window rate limiter with lazy pruning (timer-free).
 * @param maxBuckets Maximum number of active buckets before expired entries are pruned.
 */
export function buildRateLimiter(maxBuckets = 10_000) {
	const buckets = new Map<string, RateLimitBucket>();

	const pruneExpired = (nowMs: number) => {
		for (const [key, bucket] of buckets.entries()) {
			if (bucket.resetAtMs <= nowMs) {
				buckets.delete(key);
			}
		}
	};

	return {
		consume(key: string, limit: number, windowMs: number, nowMs = Date.now()) {
			if (buckets.size >= maxBuckets) {
				pruneExpired(nowMs);
			}

			const existing = buckets.get(key);
			if (!existing || existing.resetAtMs <= nowMs) {
				const resetAtMs = nowMs + windowMs;
				buckets.set(key, { count: 1, resetAtMs });
				return {
					allowed: true,
					limit,
					remaining: Math.max(0, limit - 1),
					resetAtMs,
				};
			}

			existing.count += 1;
			const remaining = Math.max(0, limit - existing.count);
			return {
				allowed: existing.count <= limit,
				limit,
				remaining,
				resetAtMs: existing.resetAtMs,
			};
		},

		clear() {
			buckets.clear();
		},

		get size() {
			return buckets.size;
		},
	};
}

/**
 * Checks whether a request pathname should bypass rate limiting.
 * @param pathname Normalized URL pathname.
 */
export function shouldSkipRateLimitPath(pathname: string) {
	return (
		pathname === '/api/docs' ||
		pathname.startsWith('/api/docs/') ||
		SKIP_PATHS.includes(pathname)
	);
}

/**
 * Classifies an incoming request into route-specific rate-limit checks.
 * Keys authenticated traffic by verified JWT `sub` so students sharing school Wi-Fi NAT
 * do not throttle each other; unauthenticated routes use generous IP backstops.
 * @param input Request routing and identity metadata.
 */
export function resolveRateLimitChecks(input: ResolveRateLimitInput) {
	if (input.method === 'POST' && input.pathname === '/api/auth/login') {
		const checks: { key: string; rule: RateLimitRule }[] = [
			{
				key: `${RULES.loginIpBackstop.name}:ip:${input.ip}`,
				rule: RULES.loginIpBackstop,
			},
		];
		if (input.loginIdentifier) {
			checks.push({
				key: `${RULES.loginAccount.name}:acct:${input.ip}:${input.loginIdentifier}`,
				rule: RULES.loginAccount,
			});
		}
		return checks;
	}

	if (
		(input.method === 'POST' && input.pathname === '/api/auth/refresh') ||
		(input.method === 'GET' && input.pathname.startsWith('/api/auth/google'))
	) {
		const subject = input.refreshTokenHash
			? `rt:${input.refreshTokenHash}`
			: input.userId
				? `user:${input.userId}`
				: `ip:${input.ip}`;
		return [
			{
				key: `${RULES.authToken.name}:${subject}`,
				rule: RULES.authToken,
			},
		];
	}

	if (
		input.method === 'POST' &&
		(input.pathname === '/api/storage/public/presign' ||
			input.pathname === '/api/storage/private/presign')
	) {
		const subject = input.userId ? `user:${input.userId}` : `ip:${input.ip}`;
		return [
			{
				key: `${RULES.presign.name}:${subject}`,
				rule: RULES.presign,
			},
		];
	}

	if (
		input.method === 'POST' &&
		(input.pathname === '/api/holidays/fetch' ||
			(input.pathname.startsWith('/api/assignments/') &&
				input.pathname.endsWith('/sync')))
	) {
		const subject = input.userId ? `user:${input.userId}` : `ip:${input.ip}`;
		return [
			{
				key: `${RULES.externalSync.name}:${subject}`,
				rule: RULES.externalSync,
			},
		];
	}

	if (input.userId) {
		return [
			{
				key: `${RULES.globalUser.name}:user:${input.userId}`,
				rule: RULES.globalUser,
			},
		];
	}

	return [
		{
			key: `${RULES.globalIp.name}:ip:${input.ip}`,
			rule: RULES.globalIp,
		},
	];
}

/**
 * Returns a short SHA-256 hex prefix for bucketing opaque refresh tokens safely.
 * @param token Raw opaque token string.
 */
export function hashTokenPrefix(token: string) {
	return new Bun.CryptoHasher('sha256')
		.update(token)
		.digest('hex')
		.slice(0, 16);
}

interface RateLimitBucket {
	count: number;
	resetAtMs: number;
}

export interface RateLimitRule {
	name: string;
	limit: number;
	windowMs: number;
}

interface ResolveRateLimitInput {
	method: string;
	pathname: string;
	userId: string | null;
	ip: string;
	loginIdentifier?: string | null;
	refreshTokenHash?: string | null;
}
