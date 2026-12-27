import {
	STORAGE_CONTENT_TYPE_EXT,
	STORAGE_MAX_IMAGE_OR_DOC_BYTES,
	STORAGE_MAX_VIDEO_BYTES,
	STORAGE_PRIVATE_PURPOSES,
	STORAGE_PUBLIC_PURPOSES,
} from '#lib/constants';
import { isUuid } from './crypto';

const MAX_OBJECT_KEY_LENGTH = 500;
const ALBUM_MEDIA_TYPE_BY_EXT: Record<string, 'image' | 'video'> = {
	jpg: 'image',
	jpeg: 'image',
	png: 'image',
	webp: 'image',
	gif: 'image',
	mp4: 'video',
	webm: 'video',
	mov: 'video',
};

/**
 * Safely decodes a percent-encoded object key parameter.
 * @param rawKey Raw wildcard route parameter.
 * @returns Decoded key string, or null when percent-encoding is malformed.
 */
export function decodeObjectKey(rawKey: string) {
	try {
		return decodeURIComponent(rawKey);
	} catch {
		return null;
	}
}

/**
 * Verifies that an object key contains no traversal segments, slashes, or control characters.
 * @param key Decoded S3 object key.
 * @returns True when the key is structurally safe.
 */
export function isSafeObjectKey(key: string) {
	if (
		key.length === 0 ||
		key.length > MAX_OBJECT_KEY_LENGTH ||
		key.startsWith('/') ||
		key.includes('\\') ||
		key.includes('\0')
	) {
		return false;
	}

	return key
		.split('/')
		.every(
			(segment) => segment.length > 0 && segment !== '.' && segment !== '..',
		);
}

/**
 * Parses a structured `<purpose>/<ownerId>/<filename>` object key.
 * @param key Decoded S3 object key.
 * @returns Parsed segments when valid, otherwise null.
 */
export function parseObjectKey(key: string) {
	if (!isSafeObjectKey(key)) {
		return null;
	}

	const parts = key.split('/');
	if (parts.length < 3) {
		return null;
	}

	const purpose = parts[0];
	const ownerId = parts[1];
	const filename = parts.slice(2).join('/');

	if (!purpose || !ownerId || !filename || !isUuid(ownerId)) {
		return null;
	}

	return {
		purpose,
		ownerId,
		filename,
	};
}

/**
 * Verifies that a journal proof key belongs to the given user under `journal_proof/<userId>/`.
 * @param key Candidate object key stored on a journal entry.
 * @param userId Expected owner UUID.
 * @returns True when safe and scoped to the user's journal proof prefix.
 */
export function isValidJournalProofKey(key: string, userId: string) {
	if (!isSafeObjectKey(key)) {
		return false;
	}

	const prefix = `journal_proof/${userId}/`;
	return key.startsWith(prefix) && key.length > prefix.length;
}

/**
 * Validates an upload's content type and optional size against purpose rules.
 * @param purpose Target storage purpose prefix.
 * @param contentType Client-declared MIME type.
 * @param sizeBytes Optional client-declared file size in bytes.
 * @returns Validation result with normalized MIME type and extension.
 */
export function validateUploadSpec(
	purpose: StoragePurpose,
	contentType: string,
	sizeBytes?: number,
) {
	const normalized = contentType.trim().toLowerCase();
	const extension =
		STORAGE_CONTENT_TYPE_EXT[
			normalized as keyof typeof STORAGE_CONTENT_TYPE_EXT
		];

	if (!extension) {
		return {
			ok: false as const,
			message: `Unsupported content type: ${normalized || 'empty'}.`,
		};
	}

	const isImage = normalized.startsWith('image/');
	const isVideo = normalized.startsWith('video/');
	const isPdf = normalized === 'application/pdf';

	if ((purpose === 'avatar' || purpose === 'banner') && !isImage) {
		return {
			ok: false as const,
			message: `${purpose} uploads only allow image files.`,
		};
	}

	if (
		(purpose === 'album' || purpose === 'journal_proof') &&
		!isImage &&
		!isVideo
	) {
		return {
			ok: false as const,
			message: `${purpose} uploads only allow image or video files.`,
		};
	}

	if (purpose === 'attachment' && !isImage && !isVideo && !isPdf) {
		return {
			ok: false as const,
			message: 'Attachment uploads only allow image, video, or PDF files.',
		};
	}

	const maxBytes = isVideo
		? STORAGE_MAX_VIDEO_BYTES
		: STORAGE_MAX_IMAGE_OR_DOC_BYTES;
	if (sizeBytes !== undefined && sizeBytes > maxBytes) {
		return {
			ok: false as const,
			message: `File size exceeds maximum limit of ${Math.round(maxBytes / (1024 * 1024))} MB.`,
		};
	}

	return {
		ok: true as const,
		contentType: normalized,
		extension,
	};
}

/**
 * Generates a unique, owner-scoped object key for presigned uploads using UUIDv7.
 * @param purpose Logical upload purpose prefix.
 * @param userId Owner user UUID.
 * @param extension Allowlisted file extension without leading dot.
 * @returns Generated object key.
 */
export function buildObjectKey(
	purpose: StoragePurpose,
	userId: string,
	extension: string,
) {
	return `${purpose}/${userId}/${Bun.randomUUIDv7()}.${extension}`;
}

/**
 * Verifies that an object key is structurally safe and belongs to a public storage purpose.
 * @param key Candidate object key.
 * @returns True when the key matches a public namespace.
 */
export function isValidPublicObjectKey(key: string) {
	const parsed = parseObjectKey(key);
	return (
		parsed !== null &&
		(STORAGE_PUBLIC_PURPOSES as readonly string[]).includes(parsed.purpose)
	);
}

/**
 * Verifies that an object key is structurally safe and belongs to a private storage purpose.
 * @param key Candidate object key.
 * @returns True when the key matches a private namespace.
 */
export function isValidPrivateObjectKey(key: string) {
	const parsed = parseObjectKey(key);
	return (
		parsed !== null &&
		(STORAGE_PRIVATE_PURPOSES as readonly string[]).includes(parsed.purpose)
	);
}

/**
 * Extracts a public-bucket object key from a configured public storage URL.
 * Returns null for external URLs or unrecognized prefixes.
 * @param url Candidate stored URL (e.g. avatarUrl, bannerUrl, attachment URL).
 * @returns Valid public object key, or null.
 */
export function extractPublicObjectKeyFromUrl(
	url: string | null | undefined,
): string | null {
	const trimmed = url?.trim();
	if (!trimmed) {
		return null;
	}

	const withoutQuery = trimmed.split(/[?#]/, 1)[0] ?? '';
	const candidateBases: string[] = [];

	const explicitBase = process.env.S3_PUBLIC_URL?.trim().replace(/\/$/, '');
	if (explicitBase) {
		candidateBases.push(explicitBase);
	}

	const endpoint = process.env.S3_ENDPOINT?.trim().replace(/\/$/, '');
	if (endpoint) {
		const bucketName = process.env.S3_PUBLIC_BUCKET?.trim() || 'public';
		candidateBases.push(`${endpoint}/${bucketName}`);
	}

	for (const base of candidateBases) {
		const prefix = `${base}/`;
		if (!withoutQuery.startsWith(prefix)) {
			continue;
		}
		const decoded = decodeObjectKey(withoutQuery.slice(prefix.length));
		if (decoded && isValidPublicObjectKey(decoded)) {
			return decoded;
		}
	}

	return null;
}

/**
 * Verifies that an object key is structurally safe and lives under `album/<ownerUuid>/`.
 * @param key Candidate object key stored on an album or album media row.
 * @returns True when the key matches the album storage namespace.
 */
export function isValidAlbumObjectKey(key: string) {
	const parsed = parseObjectKey(key);
	return parsed !== null && parsed.purpose === 'album';
}

/**
 * Infers `'image'` or `'video'` from an object key's lowercase file extension.
 * @param key Object key or filename.
 * @returns Inferred media type, or null for unsupported extensions.
 */
export function inferMediaTypeFromKey(key: string): 'image' | 'video' | null {
	const lastDot = key.lastIndexOf('.');
	if (lastDot < 0 || lastDot === key.length - 1) {
		return null;
	}

	return ALBUM_MEDIA_TYPE_BY_EXT[key.slice(lastDot + 1).toLowerCase()] ?? null;
}

/**
 * Resolves a public-bucket object key to its full public HTTP URL using runtime S3 env vars.
 * @param objectKey Public-bucket object key.
 * @returns Full public URL, or null when neither `S3_PUBLIC_URL` nor `S3_ENDPOINT` is configured.
 */
export function resolvePublicObjectUrl(objectKey: string) {
	const explicitBase = process.env.S3_PUBLIC_URL?.trim().replace(/\/$/, '');
	if (explicitBase) {
		return `${explicitBase}/${objectKey}`;
	}

	const endpoint = process.env.S3_ENDPOINT?.trim().replace(/\/$/, '');
	if (!endpoint) {
		return null;
	}

	const bucketName = process.env.S3_PUBLIC_BUCKET?.trim() || 'public';
	return `${endpoint}/${bucketName}/${objectKey}`;
}

type StoragePurpose =
	| (typeof STORAGE_PUBLIC_PURPOSES)[number]
	| (typeof STORAGE_PRIVATE_PURPOSES)[number];
