import { createSign } from 'node:crypto';
import { GOOGLE_OAUTH_TOKEN_URL } from '#lib/constants';

const HTML_ESCAPES = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&#39;',
} as const;

/**
 * Escapes HTML special characters to prevent markup injection in email bodies.
 * @param value Raw untrusted string.
 * @returns HTML-escaped string.
 */
export function escapeHtml(value: string) {
	return value.replace(
		/[&<>"']/g,
		(char) => HTML_ESCAPES[char as keyof typeof HTML_ESCAPES],
	);
}

/**
 * Splits an array into fixed-size chunks.
 * @param items Input array to split.
 * @param size Maximum chunk length (must be >= 1).
 * @returns Array of chunk slices.
 */
export function chunkItems<T>(items: T[], size: number) {
	if (size < 1) {
		throw new Error('Chunk size must be at least 1.');
	}

	const chunks: T[][] = [];
	for (let i = 0; i < items.length; i += size) {
		chunks.push(items.slice(i, i + size));
	}
	return chunks;
}

/**
 * Builds an escaped HTML email body for a published class announcement.
 * @param title Announcement headline.
 * @param content Announcement plain-text content.
 * @param announcementUrl Optional deep link to view the announcement on the web app.
 * @returns Safe HTML markup ready for email dispatch.
 */
export function buildAnnouncementEmailHtml(
	title: string,
	content: string,
	announcementUrl: string | null,
) {
	const safeTitle = escapeHtml(title);
	const safeContent = escapeHtml(content).replace(/\r?\n/g, '<br />');
	const cta = announcementUrl
		? `<p style="margin-top:20px"><a href="${escapeHtml(announcementUrl)}">Open in XI RPL</a></p>`
		: '';

	return `<!doctype html><html><body style="font-family:sans-serif;line-height:1.5;color:#111"><h2>${safeTitle}</h2><p>${safeContent}</p>${cta}</body></html>`;
}

/**
 * Signs a short-lived RS256 OAuth2 JWT assertion for Google service account token exchange.
 * @param clientEmail Service account client email (`iss`).
 * @param privateKeyPem PEM private key (supports env-escaped `\\n` sequences).
 * @param scope OAuth2 scope string.
 * @param nowSeconds Current Unix timestamp in seconds.
 * @returns Signed compact JWT string.
 */
export function signGoogleServiceAccountJwt(
	clientEmail: string,
	privateKeyPem: string,
	scope: string,
	nowSeconds = Math.floor(Date.now() / 1000),
) {
	const header = Buffer.from(
		JSON.stringify({ alg: 'RS256', typ: 'JWT' }),
	).toString('base64url');
	const payload = Buffer.from(
		JSON.stringify({
			iss: clientEmail,
			scope,
			aud: GOOGLE_OAUTH_TOKEN_URL,
			iat: nowSeconds,
			exp: nowSeconds + 3_600,
		}),
	).toString('base64url');

	const unsigned = `${header}.${payload}`;
	const signer = createSign('RSA-SHA256');
	signer.update(unsigned);
	signer.end();
	const signature = signer
		.sign(privateKeyPem.replace(/\\n/g, '\n'))
		.toString('base64url');

	return `${unsigned}.${signature}`;
}
