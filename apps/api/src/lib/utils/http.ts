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

/**
 * Builds standard cookie attributes for auth and OAuth state cookies.
 * @param maxAge Cookie lifetime in seconds.
 * @returns Cookie options object compatible with Elysia cookies.
 */
export function cookieOptions(maxAge: number) {
	return {
		httpOnly: true,
		sameSite: 'lax' as const,
		path: '/',
		secure: process.env.NODE_ENV === 'production',
		maxAge,
	};
}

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
