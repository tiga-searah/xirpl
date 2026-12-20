import { describe, expect, test } from 'bun:test';
import {
	STORAGE_MAX_IMAGE_OR_DOC_BYTES,
	STORAGE_MAX_VIDEO_BYTES,
} from '../constants';
import {
	buildObjectKey,
	decodeObjectKey,
	isSafeObjectKey,
	isValidJournalProofKey,
	parseObjectKey,
	validateUploadSpec,
} from './storage';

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

	test('builds UUID-based owner-scoped object keys', () => {
		const key = buildObjectKey('avatar', OWNER_ID, 'webp');
		expect(key).toMatch(
			new RegExp(
				`^avatar/${OWNER_ID}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.webp$`,
			),
		);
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
