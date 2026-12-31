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

const EMAIL_FAVICON_URL = 'https://xirpl.tigasearah.my.id/favicon.ico';
const DISPLAY_FONT =
	"'Fredoka', 'Nunito', ui-rounded, 'DM Sans', ui-sans-serif, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const BODY_FONT =
	"'DM Sans', ui-sans-serif, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

/**
 * Wraps email content in the cardless XI RPL warm-cream layout matching the web design tokens.
 */
function wrapEmailLayout(options: {
	pill: string;
	pillKind: 'info' | 'error';
	title: string;
	bodyHtml: string;
	cta?: { label: string; url: string };
	footerNote?: string;
	lang?: 'id' | 'en';
}) {
	const safePill = escapeHtml(options.pill);
	const safeTitle = escapeHtml(options.title);
	const pillBg = options.pillKind === 'error' ? '#feecec' : '#e8f4ff';
	const pillColor = options.pillKind === 'error' ? '#b91c1c' : '#0b5aa5';
	const pillClass =
		options.pillKind === 'error' ? 'email-pill-error' : 'email-pill-info';

	const ctaBlock = options.cta
		? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-top:24px">
				<tr>
					<td class="email-cta" style="border-radius:12px;background:#1e88e5;border-bottom:3px solid #1268b8">
						<a class="email-cta-link" href="${escapeHtml(options.cta.url)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 22px;font-family:${BODY_FONT};font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:12px">
							${escapeHtml(options.cta.label)}
						</a>
					</td>
				</tr>
			</table>`
		: '';
	const footerNote = options.footerNote
		? `<p class="email-muted" style="margin:0 0 6px 0;font-family:${BODY_FONT};font-size:12px;line-height:1.5;color:#5b7086">${escapeHtml(options.footerNote)}</p>`
		: '';

	return `<!doctype html>
<html lang="${options.lang ?? 'id'}">
<head>
	<meta charset="utf-8" />
	<meta name="viewport" content="width=device-width,initial-scale=1" />
	<meta name="color-scheme" content="light dark" />
	<meta name="supported-color-schemes" content="light dark" />
	<title>${safeTitle}</title>
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
	<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Fredoka:wght@500;600;700&display=swap" rel="stylesheet" />
	<style>
		@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Fredoka:wght@500;600;700&display=swap');
		:root {
			color-scheme: light dark;
			supported-color-schemes: light dark;
		}
		@media (prefers-color-scheme: dark) {
			.email-bg { background: #0f141b !important; }
			.email-text { color: #edf2f7 !important; }
			.email-muted { color: #9ba8b8 !important; }
			.email-divider { border-top-color: #2b384a !important; }
			.email-code {
				background: #1e2733 !important;
				border-color: #2b384a !important;
				color: #edf2f7 !important;
			}
			.email-pill-info {
				background: #182a3d !important;
				color: #bfdbfe !important;
			}
			.email-pill-error {
				background: #2f1414 !important;
				color: #f87171 !important;
			}
			.email-cta {
				background: #3fa9f5 !important;
				border-bottom-color: #1565c0 !important;
			}
			.email-cta-link { color: #07192b !important; }
		}
	</style>
</head>
<body class="email-bg email-text" style="margin:0;padding:0;background:#fffdf7;font-family:${BODY_FONT};color:#0a2540;-webkit-font-smoothing:antialiased">
	<table class="email-bg" role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#fffdf7">
		<tr>
			<td align="center" style="padding:36px 24px 44px 24px">
				<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px">
					<tr>
						<td align="center" style="padding-bottom:28px">
							<table role="presentation" cellspacing="0" cellpadding="0" border="0">
								<tr>
									<td style="vertical-align:middle">
										<img src="${EMAIL_FAVICON_URL}" width="28" height="28" alt="XI RPL" style="display:block;border-radius:8px;border:0" />
									</td>
									<td class="email-text" style="padding-left:10px;vertical-align:middle;font-family:${DISPLAY_FONT};font-size:20px;font-weight:600;color:#0a2540;letter-spacing:-0.01em">
										XI RPL
									</td>
								</tr>
							</table>
						</td>
					</tr>
					<tr>
						<td align="center" style="padding:0;text-align:center">
							<h1 class="email-text" style="margin:0 0 12px 0;font-family:${DISPLAY_FONT};font-size:24px;line-height:1.25;font-weight:600;color:#0a2540;letter-spacing:-0.01em;text-align:center">${safeTitle}</h1>
							<div class="${pillClass}" style="display:inline-block;padding:4px 12px;border-radius:999px;background:${pillBg};color:${pillColor};font-family:${BODY_FONT};font-size:12px;font-weight:700;letter-spacing:0.01em">${safePill}</div>
						</td>
					</tr>
					<tr>
						<td style="padding:0">
							<hr class="email-divider" style="margin:24px 0;border:0;border-top:1px solid #e6ddcb" />
							<div class="email-text" style="font-family:${BODY_FONT};font-size:15px;line-height:1.65;color:#0a2540">${options.bodyHtml}</div>
							${ctaBlock}
						</td>
					</tr>
					<tr>
						<td class="email-divider" style="padding-top:32px;border-top:1px solid #e6ddcb;margin-top:32px;text-align:center">
							${footerNote}
							<p class="email-muted" style="margin:0;font-family:${BODY_FONT};font-size:12px;color:#5b7086">© 2026 TigaSearah · XI RPL · SMK N 1 Kandeman</p>
						</td>
					</tr>
				</table>
			</td>
		</tr>
	</table>
</body>
</html>`;
}

/**
 * Builds an escaped HTML email body for a published class announcement (Indonesian).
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
	const safeContent = escapeHtml(content).replace(/\r?\n/g, '<br />');
	return wrapEmailLayout({
		lang: 'id',
		pill: 'Pengumuman',
		pillKind: 'info',
		title,
		bodyHtml: `<p class="email-text" style="margin:0;color:#0a2540">${safeContent}</p>`,
		cta: announcementUrl
			? { label: 'Buka di XI RPL', url: announcementUrl }
			: undefined,
		footerNote:
			'Kamu menerima email ini karena notifikasi email pengumuman aktif di Pengaturan.',
	});
}

function renderEmailMetaRows(rows: Array<{ label: string; value: string }>) {
	return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
		${rows
			.map(
				(row) => `<tr>
					<td class="email-muted" style="padding:5px 14px 5px 0;font-family:${BODY_FONT};font-size:13px;font-weight:600;color:#5b7086;vertical-align:top;white-space:nowrap;width:110px">${escapeHtml(row.label)}</td>
					<td class="email-text" style="padding:5px 0;font-family:${BODY_FONT};font-size:13px;color:#0a2540;word-break:break-word">${escapeHtml(row.value)}</td>
				</tr>`,
			)
			.join('')}
	</table>`;
}

/**
 * Builds a cardless English diagnostic email sent to admins when a user reports an error.
 */
export function buildErrorReportEmailHtml(options: {
	reportId: string;
	title: string;
	contextRows: Array<{ label: string; value: string }>;
	errorRows: Array<{ label: string; value: string }>;
	detailsText: string;
}) {
	return wrapEmailLayout({
		lang: 'en',
		pill: `Error #${options.reportId}`,
		pillKind: 'error',
		title: options.title,
		bodyHtml: `
			${renderEmailMetaRows(options.contextRows)}
			<hr class="email-divider" style="margin:20px 0;border:0;border-top:1px solid #e6ddcb" />
			${renderEmailMetaRows(options.errorRows)}
			<pre class="email-code" style="margin:18px 0 0 0;padding:16px;border-radius:12px;border:1px solid #e6ddcb;background:#f5f0e3;color:#0a2540;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12px;line-height:1.55;overflow-x:auto;white-space:pre-wrap;word-break:break-word">${escapeHtml(options.detailsText)}</pre>
		`,
		footerNote: 'Sent automatically from the Report issue button.',
	});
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
