import { Elysia } from 'elysia';

const SLOW_REQUEST_THRESHOLD_MS =
	Number(process.env.SLOW_REQUEST_THRESHOLD_MS) || 200;
const GZIP_MIN_BYTES = 1024;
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
 * Applies security response headers, slow-request logging, and optional gzip compression
 * for JSON/text responses over 1 KB when the client sends `Accept-Encoding: gzip`.
 */
export function hardening() {
	return new Elysia({ name: 'hardening' })
		.onRequest(({ request }) => {
			requestStarts.set(request, performance.now());
		})
		.onAfterHandle({ as: 'global' }, ({ request, responseValue, set }) => {
			for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
				if (!set.headers[key]) {
					set.headers[key] = value;
				}
			}

			if (
				set.headers['content-encoding'] ||
				responseValue instanceof Response ||
				responseValue instanceof ReadableStream ||
				responseValue instanceof Blob ||
				responseValue instanceof ArrayBuffer ||
				ArrayBuffer.isView(responseValue) ||
				responseValue === undefined ||
				responseValue === null
			) {
				return;
			}

			const acceptEncoding = request.headers.get('accept-encoding') ?? '';
			if (!acceptEncoding.includes('gzip')) {
				return;
			}

			const isJson = typeof responseValue === 'object';
			const text = isJson
				? JSON.stringify(responseValue)
				: typeof responseValue === 'string'
					? responseValue
					: null;
			if (!text || text.length < GZIP_MIN_BYTES) {
				return;
			}

			const encoded = new TextEncoder().encode(text);
			if (encoded.byteLength < GZIP_MIN_BYTES) {
				return;
			}

			const compressed = Bun.gzipSync(encoded);
			if (compressed.byteLength >= encoded.byteLength) {
				return;
			}

			const headers = new Headers();
			for (const [key, value] of Object.entries(set.headers)) {
				if (value !== undefined) {
					headers.set(key, String(value));
				}
			}
			headers.set(
				'content-type',
				isJson
					? 'application/json; charset=utf-8'
					: 'text/plain; charset=utf-8',
			);
			headers.set('content-encoding', 'gzip');
			headers.set('vary', 'Accept-Encoding');

			const status = typeof set.status === 'number' ? set.status : 200;
			return new Response(compressed, { status, headers });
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
