import { Elysia } from 'elysia';
import { SECURITY_HEADERS } from '#lib/constants';

const slowRequestThresholdMs =
	Number(process.env.SLOW_REQUEST_THRESHOLD_MS) || 200;
const requestStarts = new WeakMap<Request, number>();

/**
 * Applies security response headers and slow-request logging.
 * Response compression is left to the reverse proxy (e.g. Coolify/Traefik).
 */
export function hardening() {
	return new Elysia({ name: 'hardening' })
		.onRequest(({ request }) => {
			requestStarts.set(request, performance.now());
		})
		.onAfterHandle('global', ({ set }) => {
			for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
				if (!set.headers[key]) {
					set.headers[key] = value;
				}
			}
		})
		.onAfterResponse('global', ({ request, set }) => {
			const startedAt = requestStarts.get(request);
			if (startedAt === undefined) {
				return;
			}
			requestStarts.delete(request);

			const elapsedMs = performance.now() - startedAt;
			if (elapsedMs >= slowRequestThresholdMs) {
				const url = new URL(request.url);
				const status = typeof set.status === 'number' ? set.status : 200;
				console.warn(
					`[slow] ${request.method} ${url.pathname} ${status} ${elapsedMs.toFixed(1)}ms`,
				);
			}
		});
}
