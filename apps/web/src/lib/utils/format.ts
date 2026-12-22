const WIB_TIMEZONE = 'Asia/Jakarta';

const rupiahFormatter = new Intl.NumberFormat('id-ID', {
	style: 'currency',
	currency: 'IDR',
	maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
	timeZone: WIB_TIMEZONE,
	day: 'numeric',
	month: 'short',
	year: 'numeric',
});

const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
	timeZone: WIB_TIMEZONE,
	day: 'numeric',
	month: 'short',
});

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
	timeZone: WIB_TIMEZONE,
	hour: '2-digit',
	minute: '2-digit',
	hour12: false,
});

/**
 * Formats an integer IDR amount as `Rp5.000`.
 * @param amount Amount in Indonesian Rupiah.
 * @returns Formatted currency string.
 */
export function formatRupiah(amount: number): string {
	return rupiahFormatter.format(amount).replace(/\s+/g, '');
}

/**
 * Formats a date or ISO string in WIB (`Asia/Jakarta`), e.g. `22 Dec 2026`.
 * @param value Date instance or ISO timestamp string.
 * @returns Formatted WIB date string.
 */
export function formatWibDate(value: Date | string): string {
	return dateFormatter.format(
		typeof value === 'string' ? new Date(value) : value,
	);
}

/**
 * Formats a short WIB date without year, e.g. `22 Dec`.
 * @param value Date instance or ISO timestamp string.
 * @returns Formatted short WIB date string.
 */
export function formatWibShortDate(value: Date | string): string {
	return shortDateFormatter.format(
		typeof value === 'string' ? new Date(value) : value,
	);
}

/**
 * Formats a 24-hour WIB clock time, e.g. `06:45 WIB`.
 * @param value Date instance or ISO timestamp string.
 * @returns Formatted WIB time string.
 */
export function formatWibTime(value: Date | string): string {
	return `${timeFormatter.format(typeof value === 'string' ? new Date(value) : value)} WIB`;
}

/**
 * Validates that a redirect target is a safe relative in-app path.
 * Rejects protocol-relative (`//evil.com`), external URLs, and auth loops.
 * @param raw Candidate redirect string from query params.
 * @param fallback Safe path returned when candidate is rejected.
 * @returns Sanitized relative path starting with `/`.
 */
export function sanitizeNextPath(
	raw: string | null | undefined,
	fallback = '/',
): string {
	if (!raw) return fallback;
	const trimmed = raw.trim();
	if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
		return fallback;
	}
	if (trimmed.includes('\\') || /[\r\n]/.test(trimmed)) {
		return fallback;
	}
	if (trimmed === '/login' || trimmed.startsWith('/login?')) {
		return fallback;
	}
	return trimmed;
}

/**
 * Extracts 1-2 uppercase initials from a user display name.
 * @param name Full display name.
 * @returns Uppercase initials fallback for avatars.
 */
export function getInitials(name: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return '?';
	if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
	return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
