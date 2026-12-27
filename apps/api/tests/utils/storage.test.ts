import { describe, expect, test } from 'bun:test';
import {
	STORAGE_MAX_IMAGE_OR_DOC_BYTES,
	STORAGE_MAX_VIDEO_BYTES,
} from '../../src/lib/constants';
import {
	buildObjectKey,
	decodeObjectKey,
	extractPublicObjectKeyFromUrl,
	inferMediaTypeFromKey,
	isSafeObjectKey,
	isValidAlbumObjectKey,
	isValidJournalProofKey,
	isValidPrivateObjectKey,
	isValidPublicObjectKey,
	parseObjectKey,
	resolvePublicObjectUrl,
	validateUploadSpec,
} from '../../src/lib/utils/storage';

const OWNER_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_ID = '22222222-2222-4222-8222-222222222222';

describe('storage key helpers', () => {
	test('decodes valid and encoded keys and rejects malformed encoding', () => {
		expect(decodeObjectKey(`journal_proof/${OWNER_ID}/a.jpg`)).toBe(
			`journal_proof/${OWNER_ID}/a.jpg`,
		);
		expect(decodeObjectKey(`journal_proof%2F${OWNER_ID}%2Fa.jpg`)).toBe(
			`journal_proof/${OWNER_ID}/a.jpg`,
		);
		expect(decodeObjectKey('%E0%A4%A')).toBeNull();
	});

	test('validates safe object keys against traversal and invalid chars', () => {
		expect(isSafeObjectKey(`journal_proof/${OWNER_ID}/file.jpg`)).toBe(true);
		expect(isSafeObjectKey('')).toBe(false);
		expect(isSafeObjectKey(`/${OWNER_ID}/file.jpg`)).toBe(false);
		expect(isSafeObjectKey('journal_proof/../secret')).toBe(false);
		expect(isSafeObjectKey('journal_proof/./file.jpg')).toBe(false);
		expect(isSafeObjectKey(`journal_proof//${OWNER_ID}/file.jpg`)).toBe(false);
		expect(isSafeObjectKey('journal_proof\\file.jpg')).toBe(false);
		expect(isSafeObjectKey('journal_proof/file\0.jpg')).toBe(false);
	});

	test('parses structured keys and checks journal proof ownership', () => {
		expect(parseObjectKey(`journal_proof/${OWNER_ID}/proof.png`)).toEqual({
			purpose: 'journal_proof',
			ownerId: OWNER_ID,
			filename: 'proof.png',
		});
		expect(parseObjectKey('journal_proof/not-a-uuid/proof.png')).toBeNull();
		expect(parseObjectKey(`journal_proof/${OWNER_ID}`)).toBeNull();

		expect(
			isValidJournalProofKey(`journal_proof/${OWNER_ID}/proof.png`, OWNER_ID),
		).toBe(true);
		expect(
			isValidJournalProofKey(`journal_proof/${OTHER_ID}/proof.png`, OWNER_ID),
		).toBe(false);
		expect(
			isValidJournalProofKey('https://example.com/proof.png', OWNER_ID),
		).toBe(false);
		expect(
			isValidJournalProofKey(`journal_proof/${OWNER_ID}/../x.png`, OWNER_ID),
		).toBe(false);
		expect(isValidJournalProofKey(`journal_proof/${OWNER_ID}/`, OWNER_ID)).toBe(
			false,
		);
	});

	test('builds UUIDv7-based owner-scoped object keys', () => {
		const key = buildObjectKey('avatar', OWNER_ID, 'webp');
		expect(key).toMatch(
			new RegExp(
				`^avatar/${OWNER_ID}/[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\.webp$`,
			),
		);
	});

	test('validates public and private purpose namespaces', () => {
		expect(isValidPublicObjectKey(`avatar/${OWNER_ID}/a.webp`)).toBe(true);
		expect(isValidPublicObjectKey(`attachment/${OWNER_ID}/doc.pdf`)).toBe(true);
		expect(isValidPublicObjectKey(`journal_proof/${OWNER_ID}/a.jpg`)).toBe(
			false,
		);
		expect(isValidPrivateObjectKey(`journal_proof/${OWNER_ID}/a.jpg`)).toBe(
			true,
		);
		expect(isValidPrivateObjectKey(`avatar/${OWNER_ID}/a.webp`)).toBe(false);
	});

	test('extracts public object keys from configured URLs and ignores external ones', () => {
		const origPublicUrl = process.env.S3_PUBLIC_URL;
		const origEndpoint = process.env.S3_ENDPOINT;
		const origBucket = process.env.S3_PUBLIC_BUCKET;
		const key = `avatar/${OWNER_ID}/pic.webp`;

		try {
			process.env.S3_PUBLIC_URL = 'https://cdn.example.com/public/';
			process.env.S3_ENDPOINT = 'http://localhost:9000';
			process.env.S3_PUBLIC_BUCKET = 'public';

			expect(
				extractPublicObjectKeyFromUrl(`https://cdn.example.com/public/${key}`),
			).toBe(key);
			expect(
				extractPublicObjectKeyFromUrl(
					`https://cdn.example.com/public/${key}?v=1`,
				),
			).toBe(key);
			expect(
				extractPublicObjectKeyFromUrl(`http://localhost:9000/public/${key}`),
			).toBe(key);
			expect(
				extractPublicObjectKeyFromUrl(
					'https://lh3.googleusercontent.com/a/avatar',
				),
			).toBeNull();
			expect(
				extractPublicObjectKeyFromUrl(
					`https://cdn.example.com/public/journal_proof/${OWNER_ID}/x.jpg`,
				),
			).toBeNull();
			expect(extractPublicObjectKeyFromUrl(null)).toBeNull();
		} finally {
			if (origPublicUrl === undefined) delete process.env.S3_PUBLIC_URL;
			else process.env.S3_PUBLIC_URL = origPublicUrl;
			if (origEndpoint === undefined) delete process.env.S3_ENDPOINT;
			else process.env.S3_ENDPOINT = origEndpoint;
			if (origBucket === undefined) delete process.env.S3_PUBLIC_BUCKET;
			else process.env.S3_PUBLIC_BUCKET = origBucket;
		}
	});
});

describe('validateUploadSpec', () => {
	test('enforces purpose MIME allowlists', () => {
		expect(validateUploadSpec('avatar', 'IMAGE/WEBP')).toEqual({
			ok: true,
			contentType: 'image/webp',
			extension: 'webp',
		});
		expect(validateUploadSpec('avatar', 'video/mp4').ok).toBe(false);
		expect(validateUploadSpec('banner', 'application/pdf').ok).toBe(false);
		expect(validateUploadSpec('album', 'video/mp4').ok).toBe(true);
		expect(validateUploadSpec('journal_proof', 'application/pdf').ok).toBe(
			false,
		);
		expect(validateUploadSpec('attachment', 'application/pdf').ok).toBe(true);
		expect(
			validateUploadSpec('attachment', 'application/x-msdownload').ok,
		).toBe(false);
	});

	test('enforces image/doc and video size caps', () => {
		expect(
			validateUploadSpec('avatar', 'image/png', STORAGE_MAX_IMAGE_OR_DOC_BYTES)
				.ok,
		).toBe(true);
		expect(
			validateUploadSpec(
				'avatar',
				'image/png',
				STORAGE_MAX_IMAGE_OR_DOC_BYTES + 1,
			).ok,
		).toBe(false);
		expect(
			validateUploadSpec('album', 'video/mp4', STORAGE_MAX_VIDEO_BYTES).ok,
		).toBe(true);
		expect(
			validateUploadSpec('album', 'video/mp4', STORAGE_MAX_VIDEO_BYTES + 1).ok,
		).toBe(false);
	});
});

describe('album storage helpers', () => {
	test('validates album object keys and rejects wrong purposes or traversal', () => {
		expect(isValidAlbumObjectKey(`album/${OWNER_ID}/photo.jpg`)).toBe(true);
		expect(isValidAlbumObjectKey(`album/${OTHER_ID}/clip.mp4`)).toBe(true);
		expect(isValidAlbumObjectKey(`journal_proof/${OWNER_ID}/photo.jpg`)).toBe(
			false,
		);
		expect(isValidAlbumObjectKey('album/not-a-uuid/photo.jpg')).toBe(false);
		expect(isValidAlbumObjectKey(`album/${OWNER_ID}/../secret.jpg`)).toBe(
			false,
		);
		expect(isValidAlbumObjectKey(`album/${OWNER_ID}/`)).toBe(false);
	});

	test('infers media type from file extension', () => {
		expect(inferMediaTypeFromKey(`album/${OWNER_ID}/a.JPG`)).toBe('image');
		expect(inferMediaTypeFromKey(`album/${OWNER_ID}/a.webp`)).toBe('image');
		expect(inferMediaTypeFromKey(`album/${OWNER_ID}/a.mp4`)).toBe('video');
		expect(inferMediaTypeFromKey(`album/${OWNER_ID}/a.MOV`)).toBe('video');
		expect(inferMediaTypeFromKey(`album/${OWNER_ID}/doc.pdf`)).toBeNull();
		expect(inferMediaTypeFromKey(`album/${OWNER_ID}/noext`)).toBeNull();
	});

	test('resolves public object URLs with env override, endpoint fallback, or null', () => {
		const origPublicUrl = process.env.S3_PUBLIC_URL;
		const origEndpoint = process.env.S3_ENDPOINT;
		const origBucket = process.env.S3_PUBLIC_BUCKET;
		const key = `album/${OWNER_ID}/pic.png`;

		try {
			process.env.S3_PUBLIC_URL = 'https://cdn.example.com/public/';
			process.env.S3_ENDPOINT = 'http://localhost:9000';
			expect(resolvePublicObjectUrl(key)).toBe(
				`https://cdn.example.com/public/${key}`,
			);

			delete process.env.S3_PUBLIC_URL;
			process.env.S3_PUBLIC_BUCKET = 'media';
			expect(resolvePublicObjectUrl(key)).toBe(
				`http://localhost:9000/media/${key}`,
			);

			delete process.env.S3_ENDPOINT;
			delete process.env.S3_PUBLIC_BUCKET;
			expect(resolvePublicObjectUrl(key)).toBeNull();
		} finally {
			if (origPublicUrl === undefined) delete process.env.S3_PUBLIC_URL;
			else process.env.S3_PUBLIC_URL = origPublicUrl;
			if (origEndpoint === undefined) delete process.env.S3_ENDPOINT;
			else process.env.S3_ENDPOINT = origEndpoint;
			if (origBucket === undefined) delete process.env.S3_PUBLIC_BUCKET;
			else process.env.S3_PUBLIC_BUCKET = origBucket;
		}
	});
});
