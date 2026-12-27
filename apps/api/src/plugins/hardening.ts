import { Elysia } from 'elysia';

const SLOW_REQUEST_THRESHOLD_MS =
	Number(process.env.SLOW_REQUEST_THRESHOLD_MS) || 200;
const SECURITY_HEADERS = {
	'x-content-type-options': 'nosniff',
	'x-frame-options': 'DENY',
	'referrer-policy': 'strict-origin-when-cross-origin',
} as const;

const requestStarts = new WeakMap<Request, number>();

/**
 * Resolves allowed CORS origins from `CORS_ORIGINS` (comma-separated) or `WEB_URL`.
 * Returns `true` (reflect origin) in non-production when no explicit origins are configured.
 */
export function resolveCorsOrigin(): string[] | true {
	const raw = process.env.CORS_ORIGINS?.trim();
	if (raw) {
		const list = raw
			.split(',')
			.map((origin) => origin.trim().replace(/\/$/, ''))
			.filter(Boolean);
		if (list.length > 0) {
			return list;
		}
	}

	const webUrl = process.env.WEB_URL?.trim().replace(/\/$/, '');
	if (webUrl) {
		return [webUrl];
	}

	return process.env.NODE_ENV === 'production' ? [] : true;
}

/**
 * Applies security response headers and slow-request logging.
 * Response compression is left to the reverse proxy (e.g. Coolify/Traefik).
 */
export function hardening() {
	return new Elysia({ name: 'hardening' })
		.onRequest(({ request }) => {
			requestStarts.set(request, performance.now());
		})
		.onAfterHandle({ as: 'global' }, ({ set }) => {
			for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
				if (!set.headers[key]) {
					set.headers[key] = value;
				}
			}
		})
		.onAfterResponse({ as: 'global' }, ({ request, set }) => {
			const startedAt = requestStarts.get(request);
			if (startedAt === undefined) {
				return;
			}
			requestStarts.delete(request);

			const elapsedMs = performance.now() - startedAt;
			if (elapsedMs >= SLOW_REQUEST_THRESHOLD_MS) {
				const url = new URL(request.url);
				const status = typeof set.status === 'number' ? set.status : 200;
				console.warn(
					`[slow] ${request.method} ${url.pathname} ${status} ${elapsedMs.toFixed(1)}ms`,
				);
			}
		});
}
