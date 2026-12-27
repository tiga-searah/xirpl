import { jwt } from '@elysia/jwt';
import { Elysia, t } from 'elysia';
import {
	ACCESS_TOKEN_COOKIE,
	RATE_LIMIT_WINDOW_MS,
	REFRESH_TOKEN_COOKIE,
} from '../lib/constants';
import { extractBearerToken, resolveClientIp } from '../lib/utils/http';

interface RateLimitBucket {
	count: number;
	resetAtMs: number;
}

export interface RateLimitRule {
	name: string;
	limit: number;
	windowMs: number;
}

/**
 * Creates a lightweight in-memory fixed-window rate limiter with lazy pruning.
 * Timer-free so tests stay clean and deterministic.
 */
export function createRateLimiter(maxBuckets = 10_000) {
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
} satisfies Record<string, RateLimitRule>;

function shouldSkipPath(pathname: string) {
	return (
		pathname === '/api/docs' ||
		pathname.startsWith('/api/docs/') ||
		SKIP_PATHS.includes(pathname)
	);
}

/**
 * Classifies an incoming request into a route-specific rate-limit rule.
 * Keys authenticated traffic by verified JWT `sub` so students sharing school Wi-Fi NAT
 * do not throttle each other; unauthenticated routes use generous IP backstops.
 */
export function resolveRateLimitChecks(input: {
	method: string;
	pathname: string;
	userId: string | null;
	ip: string;
	loginIdentifier?: string | null;
	refreshTokenHash?: string | null;
}) {
	const { method, pathname, userId, ip, loginIdentifier, refreshTokenHash } =
		input;

	if (method === 'POST' && pathname === '/api/auth/login') {
		const checks: { key: string; rule: RateLimitRule }[] = [
			{
				key: `${RULES.loginIpBackstop.name}:ip:${ip}`,
				rule: RULES.loginIpBackstop,
			},
		];
		if (loginIdentifier) {
			checks.push({
				key: `${RULES.loginAccount.name}:acct:${ip}:${loginIdentifier}`,
				rule: RULES.loginAccount,
			});
		}
		return checks;
	}

	if (
		(method === 'POST' && pathname === '/api/auth/refresh') ||
		(method === 'GET' && pathname.startsWith('/api/auth/google'))
	) {
		const subject = refreshTokenHash
			? `rt:${refreshTokenHash}`
			: userId
				? `user:${userId}`
				: `ip:${ip}`;
		return [
			{
				key: `${RULES.authToken.name}:${subject}`,
				rule: RULES.authToken,
			},
		];
	}

	if (
		method === 'POST' &&
		(pathname === '/api/storage/public/presign' ||
			pathname === '/api/storage/private/presign')
	) {
		const subject = userId ? `user:${userId}` : `ip:${ip}`;
		return [
			{
				key: `${RULES.presign.name}:${subject}`,
				rule: RULES.presign,
			},
		];
	}

	if (
		method === 'POST' &&
		(pathname === '/api/holidays/fetch' ||
			(pathname.startsWith('/api/assignments/') && pathname.endsWith('/sync')))
	) {
		const subject = userId ? `user:${userId}` : `ip:${ip}`;
		return [
			{
				key: `${RULES.externalSync.name}:${subject}`,
				rule: RULES.externalSync,
			},
		];
	}

	if (userId) {
		return [
			{
				key: `${RULES.globalUser.name}:user:${userId}`,
				rule: RULES.globalUser,
			},
		];
	}

	return [
		{
			key: `${RULES.globalIp.name}:ip:${ip}`,
			rule: RULES.globalIp,
		},
	];
}

function hashTokenPrefix(token: string) {
	return new Bun.CryptoHasher('sha256')
		.update(token)
		.digest('hex')
		.slice(0, 16);
}

/**
 * Registers user-aware in-memory rate limiting tailored for shared school Wi-Fi NAT.
 * Uses verified JWT `sub` when present; otherwise falls back to generous IP backstops.
 */
export function rateLimit() {
	const limiter = createRateLimiter();
	const jwtSecret = process.env.JWT_SECRET ?? 'dev-rate-limit-fallback';

	return new Elysia({ name: 'rate-limit' })
		.use(
			jwt({
				secret: jwtSecret,
				schema: t.Object({
					sub: t.String(),
					sid: t.String(),
				}),
			}),
		)
		.onBeforeHandle({ as: 'global' }, async (context) => {
			if (process.env.RATE_LIMIT_DISABLED === 'true') {
				return;
			}

			const url = new URL(context.request.url);
			const pathname = url.pathname;
			if (shouldSkipPath(pathname)) {
				return;
			}

			const ip =
				resolveClientIp(
					context.headers,
					context.server?.requestIP(context.request)?.address,
				) ?? 'unknown';

			const cookieToken = context.cookie[ACCESS_TOKEN_COOKIE]?.value;
			const rawAccessToken =
				extractBearerToken(context.headers.authorization) ??
				(typeof cookieToken === 'string' ? cookieToken : null);

			let userId: string | null = null;
			if (rawAccessToken) {
				const payload = await context.jwt.verify(rawAccessToken);
				if (payload && typeof payload.sub === 'string') {
					userId = payload.sub;
				}
			}

			let loginIdentifier: string | null = null;
			if (
				context.request.method === 'POST' &&
				pathname === '/api/auth/login' &&
				context.body &&
				typeof context.body === 'object'
			) {
				const body = context.body as Record<string, unknown>;
				const candidate =
					typeof body.identifier === 'string'
						? body.identifier
						: typeof body.email === 'string'
							? body.email
							: typeof body.username === 'string'
								? body.username
								: null;
				loginIdentifier = candidate?.trim().toLowerCase() || null;
			}

			const rawRefreshCookie = context.cookie[REFRESH_TOKEN_COOKIE]?.value;
			const refreshTokenHash =
				typeof rawRefreshCookie === 'string' && rawRefreshCookie.length > 0
					? hashTokenPrefix(rawRefreshCookie)
					: null;

			const checks = resolveRateLimitChecks({
				method: context.request.method,
				pathname,
				userId,
				ip,
				loginIdentifier,
				refreshTokenHash,
			});

			let mostRestrictive: ReturnType<typeof limiter.consume> | null = null;
			for (const check of checks) {
				const result = limiter.consume(
					check.key,
					check.rule.limit,
					check.rule.windowMs,
				);
				if (
					mostRestrictive === null ||
					result.remaining < mostRestrictive.remaining
				) {
					mostRestrictive = result;
				}
				if (!result.allowed) {
					const retryAfterSec = Math.max(
						1,
						Math.ceil((result.resetAtMs - Date.now()) / 1000),
					);
					context.set.status = 429;
					context.set.headers['retry-after'] = String(retryAfterSec);
					context.set.headers['x-ratelimit-limit'] = String(result.limit);
					context.set.headers['x-ratelimit-remaining'] = '0';
					context.set.headers['x-ratelimit-reset'] = String(
						Math.ceil(result.resetAtMs / 1000),
					);
					return {
						success: false as const,
						error: {
							code: 'TOO_MANY_REQUESTS',
							message: 'Too many requests. Please try again later.',
						},
					};
				}
			}

			if (mostRestrictive) {
				context.set.headers['x-ratelimit-limit'] = String(
					mostRestrictive.limit,
				);
				context.set.headers['x-ratelimit-remaining'] = String(
					mostRestrictive.remaining,
				);
				context.set.headers['x-ratelimit-reset'] = String(
					Math.ceil(mostRestrictive.resetAtMs / 1000),
				);
			}
		});
}
