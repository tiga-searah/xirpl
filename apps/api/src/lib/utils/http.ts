/**
 * Extracts the client IP address from proxy headers or socket metadata.
 * @param headers Request header map.
 * @param serverIp Fallback socket address from Bun server.
 * @returns Client IP string or null when unavailable.
 */
export function resolveClientIp(
	headers: Record<string, string | undefined>,
	serverIp?: string | null,
) {
	const cfIp = headers['cf-connecting-ip']?.trim();
	if (cfIp) return cfIp;

	const realIp = headers['x-real-ip']?.trim();
	if (realIp) return realIp;

	const forwardedFirst = headers['x-forwarded-for']?.split(',')[0]?.trim();
	if (forwardedFirst) return forwardedFirst;

	return serverIp ?? null;
}

/**
 * Extracts a bearer token from an HTTP Authorization header.
 * @param authorization Raw Authorization header value.
 * @returns Token string or null when absent or malformed.
 */
export function extractBearerToken(authorization?: string) {
	if (!authorization) return null;

	const match = /^Bearer\s+(.+)$/i.exec(authorization.trim());
	return match?.[1]?.trim() || null;
}

/**
 * Restricts redirect targets to same-origin relative paths.
 * @param raw Candidate redirect path from query or state.
 * @returns Sanitized relative path, defaulting to `/`.
 */
export function sanitizeRedirectPath(raw?: string) {
	if (!raw?.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) {
		return '/';
	}

	return raw;
}

function resolveCookieDomain(): string | undefined {
	const explicit = process.env.COOKIE_DOMAIN?.trim();
	if (explicit) return explicit;

	if (process.env.PORTLESS_URL?.trim()) {
		try {
			const host = new URL(resolveWebUrl()).hostname;
			if (host && host !== 'localhost' && host !== '127.0.0.1') {
				return host.startsWith('.') ? host : `.${host}`;
			}
		} catch {
			return undefined;
		}
	}

	return undefined;
}

/**
 * Builds standard cookie attributes for auth and OAuth state cookies.
 * @param maxAge Cookie lifetime in seconds.
 * @returns Cookie options object compatible with Elysia cookies.
 */
export function cookieOptions(maxAge: number) {
	const domain = resolveCookieDomain();
	return {
		httpOnly: true,
		sameSite: 'lax' as const,
		path: '/',
		secure: process.env.NODE_ENV === 'production',
		maxAge,
		...(domain ? { domain } : {}),
	};
}

/**
 * Rewrites a URL's TLD, protocol, and port to match the active `PORTLESS_URL`
 * when running under portless (e.g. `*.localhost` -> `*.dev` or `*.local`).
 * Returns the original URL untouched outside portless.
 */
function applyPortlessTld(rawUrl: string): string {
	const portlessRaw = process.env.PORTLESS_URL?.trim();
	if (!portlessRaw) return rawUrl;

	try {
		const target = new URL(rawUrl);
		const portless = new URL(portlessRaw);
		const tld = portless.hostname.includes('.')
			? portless.hostname.slice(portless.hostname.lastIndexOf('.') + 1)
			: '';
		if (!tld) return rawUrl;

		if (target.hostname.includes('.')) {
			const base = target.hostname.slice(0, target.hostname.lastIndexOf('.'));
			target.hostname = `${base}.${tld}`;
		}
		target.protocol = portless.protocol;
		target.port = portless.port;
		return target.origin;
	} catch {
		return rawUrl;
	}
}

/**
 * Resolves the API public origin, preferring `PORTLESS_URL` when running under portless.
 */
export function resolveApiUrl(): string {
	const portlessRaw = process.env.PORTLESS_URL?.trim().replace(/\/$/, '');
	if (portlessRaw) return portlessRaw;
	return (
		process.env.API_URL?.trim().replace(/\/$/, '') || 'http://localhost:3000'
	);
}

/**
 * Resolves the web app public origin, adapting its TLD/protocol/port to `PORTLESS_URL`
 * when running under portless.
 */
export function resolveWebUrl(): string {
	const raw =
		process.env.WEB_URL?.trim().replace(/\/$/, '') || 'http://localhost:5173';
	return applyPortlessTld(raw);
}

/**
 * Resolves allowed CORS origins from `CORS_ORIGINS` (comma-separated) or `WEB_URL`.
 * Automatically adapts to `PORTLESS_URL` TLD when running under portless.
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
			return list.map((origin) => applyPortlessTld(origin));
		}
	}

	const webUrl = process.env.WEB_URL?.trim().replace(/\/$/, '');
	if (webUrl) {
		return [applyPortlessTld(webUrl)];
	}

	return process.env.NODE_ENV === 'production' ? [] : true;
}
