import { MAX_SAVED_ACCOUNTS } from '#lib/constants';
import { decryptSecret, encryptSecret } from '#lib/utils/crypto';

export interface SavedAccountEntry {
	sessionId: string;
	refreshToken: string;
}

/**
 * Parses and decrypts the `account_sessions` HttpOnly cookie payload.
 * Returns an empty array when absent, malformed, or encrypted with a different key.
 * @param raw Raw cookie string value.
 */
export function parseAccountVault(raw?: string | null): SavedAccountEntry[] {
	if (!raw) {
		return [];
	}

	try {
		const decrypted = decryptSecret(raw);
		const parsed: unknown = JSON.parse(decrypted);
		if (!Array.isArray(parsed)) {
			return [];
		}
		return parsed.filter(
			(item): item is SavedAccountEntry =>
				Boolean(item) &&
				typeof item === 'object' &&
				typeof (item as SavedAccountEntry).sessionId === 'string' &&
				typeof (item as SavedAccountEntry).refreshToken === 'string' &&
				(item as SavedAccountEntry).sessionId.length > 0 &&
				(item as SavedAccountEntry).refreshToken.length > 0,
		);
	} catch {
		return [];
	}
}

/**
 * Encrypts saved account session entries for storage in an HttpOnly cookie.
 * @param entries Valid saved account session entries.
 */
export function serializeAccountVault(entries: SavedAccountEntry[]): string {
	return encryptSecret(JSON.stringify(entries.slice(0, MAX_SAVED_ACCOUNTS)));
}

/**
 * Inserts or updates a session entry in the saved account list, moving it to the front
 * and capping the total count at `MAX_SAVED_ACCOUNTS`.
 * @param entries Existing saved account entries.
 * @param next Entry to insert or update.
 */
export function upsertAccountVault(
	entries: SavedAccountEntry[],
	next: SavedAccountEntry,
): SavedAccountEntry[] {
	const filtered = entries.filter(
		(entry) => entry.sessionId !== next.sessionId,
	);
	return [next, ...filtered].slice(0, MAX_SAVED_ACCOUNTS);
}

/**
 * Removes a session entry from the saved account list by session ID.
 * @param entries Existing saved account entries.
 * @param sessionId Target session UUID to remove.
 */
export function removeAccountVault(
	entries: SavedAccountEntry[],
	sessionId: string,
): SavedAccountEntry[] {
	return entries.filter((entry) => entry.sessionId !== sessionId);
}
