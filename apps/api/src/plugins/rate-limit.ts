import { jwt } from '@elysia/jwt';
import { Elysia, t } from 'elysia';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from '#lib/constants';
import { AppError } from '#lib/utils/errors';
import { extractBearerToken, resolveClientIp } from '#lib/utils/http';
import {
	buildRateLimiter,
	hashTokenPrefix,
	resolveRateLimitChecks,
	shouldSkipRateLimitPath,
} from '#lib/utils/rate-limit';

/**
 * Registers user-aware in-memory rate limiting tailored for shared school Wi-Fi NAT.
 * Uses verified JWT `sub` when present; otherwise falls back to generous IP backstops.
 */
export function rateLimit() {
	const limiter = buildRateLimiter();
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
		.onBeforeHandle('global', async (context) => {
			if (process.env.RATE_LIMIT_DISABLED === 'true') {
				return;
			}

			const url = new URL(context.request.url);
			const pathname = url.pathname;
			if (shouldSkipRateLimitPath(pathname)) {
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
					throw new AppError(
						'TOO_MANY_REQUESTS',
						'Too many requests. Please try again later.',
					);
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
