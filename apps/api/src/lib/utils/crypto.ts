import {
	createCipheriv,
	createDecipheriv,
	createHash,
	randomBytes,
	timingSafeEqual,
} from 'node:crypto';

const CIPHER_ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;
const KEY_BYTES = 32;
const UUID_PATTERN =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Decodes and validates the 32-byte AES-256-GCM encryption key from `TOKEN_ENCRYPTION_KEY`.
 * @returns Raw 32-byte encryption key buffer.
 */
function resolveEncryptionKey() {
	const raw = process.env.TOKEN_ENCRYPTION_KEY;
	if (!raw) {
		throw new Error('TOKEN_ENCRYPTION_KEY is not configured.');
	}

	const key = /^[0-9a-f]{64}$/i.test(raw)
		? Buffer.from(raw, 'hex')
		: Buffer.from(raw, 'base64');

	if (key.length !== KEY_BYTES) {
		throw new Error(
			'TOKEN_ENCRYPTION_KEY must decode to 32 bytes (64-char hex or base64).',
		);
	}

	return key;
}

/**
 * Generates a cryptographically secure 64-byte base64url opaque token.
 * @returns Random base64url token string.
 */
export function generateOpaqueToken() {
	return randomBytes(64).toString('base64url');
}

/**
 * Computes a deterministic HMAC-SHA256 hex digest for token storage.
 * @param token Raw token string to hash.
 * @returns Hex-encoded HMAC-SHA256 digest.
 */
export function hashToken(token: string) {
	const hashSecret = process.env.HASH_SECRET;
	if (!hashSecret) {
		throw new Error('HASH_SECRET is not configured.');
	}

	return new Bun.CryptoHasher('sha256', hashSecret).update(token).digest('hex');
}

/**
 * Encrypts sensitive plaintext at rest using AES-256-GCM.
 * @param plaintext Secret string to encrypt.
 * @returns Payload formatted as `iv.authTag.ciphertext` in base64url.
 */
export function encryptSecret(plaintext: string) {
	const iv = randomBytes(IV_BYTES);
	const cipher = createCipheriv(CIPHER_ALGORITHM, resolveEncryptionKey(), iv);
	const encrypted = Buffer.concat([
		cipher.update(plaintext, 'utf8'),
		cipher.final(),
	]);

	return `${iv.toString('base64url')}.${cipher.getAuthTag().toString('base64url')}.${encrypted.toString('base64url')}`;
}

/**
 * Decrypts a payload produced by `encryptSecret`.
 * @param payload Serialized `iv.authTag.ciphertext` string.
 * @returns Decrypted UTF-8 plaintext string.
 */
export function decryptSecret(payload: string) {
	const parts = payload.split('.');
	if (parts.length !== 3) {
		throw new Error('Invalid encrypted payload format.');
	}

	const [ivPart, tagPart, ciphertextPart] = parts as [string, string, string];
	const decipher = createDecipheriv(
		CIPHER_ALGORITHM,
		resolveEncryptionKey(),
		Buffer.from(ivPart, 'base64url'),
	);
	decipher.setAuthTag(Buffer.from(tagPart, 'base64url'));

	return Buffer.concat([
		decipher.update(Buffer.from(ciphertextPart, 'base64url')),
		decipher.final(),
	]).toString('utf8');
}

/**
 * Creates a PKCE S256 verifier and challenge pair.
 * @returns Object containing `codeVerifier` and `codeChallenge`.
 */
export function createPkcePair() {
	const codeVerifier = randomBytes(32).toString('base64url');
	const codeChallenge = createHash('sha256')
		.update(codeVerifier)
		.digest('base64url');

	return { codeVerifier, codeChallenge };
}

/**
 * Compares two UTF-8 strings in constant time.
 * @param left First string.
 * @param right Second string.
 * @returns True when both strings match identically.
 */
export function safeEqual(left: string, right: string) {
	const leftBuf = Buffer.from(left, 'utf8');
	const rightBuf = Buffer.from(right, 'utf8');

	return (
		leftBuf.length === rightBuf.length && timingSafeEqual(leftBuf, rightBuf)
	);
}

/**
 * Checks whether a string is a valid canonical UUID.
 * @param value Candidate string.
 * @returns True when `value` matches UUID format.
 */
export function isUuid(value: string) {
	return UUID_PATTERN.test(value);
}
