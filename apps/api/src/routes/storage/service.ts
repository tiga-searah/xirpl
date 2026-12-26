import { S3Client } from 'bun';
import {
	STORAGE_PRESIGN_READ_TTL_SECONDS,
	STORAGE_PRESIGN_UPLOAD_TTL_SECONDS,
} from '../../lib/constants';
import type { EffectiveUser, UserPermissionOverride } from '../../lib/types';
import { AppError } from '../../lib/utils/errors';
import { evaluatePermission } from '../../lib/utils/permissions';
import {
	buildObjectKey,
	decodeObjectKey,
	isValidAlbumObjectKey,
	parseObjectKey,
	resolvePublicObjectUrl,
	validateUploadSpec,
} from '../../lib/utils/storage';
import type { PrivatePresignInput, PublicPresignInput } from './model';

export const Storage = {
	/**
	 * Generates a presigned PUT URL for the public RustFS bucket.
	 * Authenticated users may always upload avatars and banners; other purposes require `storage.public.upload`.
	 * @param user Authenticated user record.
	 * @param permissions User permission overrides.
	 * @param input Upload purpose, MIME type, and optional byte size.
	 * @returns Object key, presigned PUT URL, public asset URL, TTL, and content type.
	 */
	presignPublicUpload(
		user: EffectiveUser,
		permissions: UserPermissionOverride[],
		input: PublicPresignInput,
	) {
		if (
			input.purpose !== 'avatar' &&
			input.purpose !== 'banner' &&
			!evaluatePermission(user.role, permissions, 'storage.public.upload')
		) {
			throw new AppError(
				'FORBIDDEN',
				'You do not have permission to perform this action.',
			);
		}

		const spec = validateUploadSpec(
			input.purpose,
			input.contentType,
			input.sizeBytes,
		);
		if (!spec.ok) {
			throw new AppError('BAD_REQUEST', spec.message);
		}

		const { client, endpoint, bucketName } = this.getClient('public');
		const objectKey = buildObjectKey(input.purpose, user.id, spec.extension);
		const uploadUrl = client.presign(objectKey, {
			method: 'PUT',
			type: spec.contentType,
			expiresIn: STORAGE_PRESIGN_UPLOAD_TTL_SECONDS,
		});

		return {
			objectKey,
			uploadUrl,
			publicUrl:
				resolvePublicObjectUrl(objectKey) ??
				`${endpoint}/${bucketName}/${objectKey}`,
			expiresIn: STORAGE_PRESIGN_UPLOAD_TTL_SECONDS,
			method: 'PUT' as const,
			contentType: spec.contentType,
		};
	},

	/**
	 * Generates a presigned PUT URL for the private RustFS bucket (`journal_proof`).
	 * @param userId Owner user UUID.
	 * @param input Upload purpose, MIME type, and optional byte size.
	 * @returns Object key, presigned PUT URL, TTL, and content type.
	 */
	presignPrivateUpload(userId: string, input: PrivatePresignInput) {
		const spec = validateUploadSpec(
			input.purpose,
			input.contentType,
			input.sizeBytes,
		);
		if (!spec.ok) {
			throw new AppError('BAD_REQUEST', spec.message);
		}

		const { client } = this.getClient('private');
		const objectKey = buildObjectKey(input.purpose, userId, spec.extension);
		const uploadUrl = client.presign(objectKey, {
			method: 'PUT',
			type: spec.contentType,
			expiresIn: STORAGE_PRESIGN_UPLOAD_TTL_SECONDS,
		});

		return {
			objectKey,
			uploadUrl,
			expiresIn: STORAGE_PRESIGN_UPLOAD_TTL_SECONDS,
			method: 'PUT' as const,
			contentType: spec.contentType,
		};
	},

	/**
	 * Verifies ownership or `journals.others.view` access and returns a 5-minute presigned GET URL.
	 * @param user Authenticated user record.
	 * @param permissions User permission overrides.
	 * @param rawKey Raw or percent-encoded private object key.
	 * @returns Short-lived presigned GET URL.
	 */
	getPrivateReadUrl(
		user: EffectiveUser,
		permissions: UserPermissionOverride[],
		rawKey: string,
	) {
		const key = decodeObjectKey(rawKey);
		const parsed = key ? parseObjectKey(key) : null;
		if (!key || !parsed || parsed.purpose !== 'journal_proof') {
			throw new AppError('BAD_REQUEST', 'Invalid private object key.');
		}

		if (
			parsed.ownerId !== user.id &&
			!evaluatePermission(user.role, permissions, 'journals.others.view')
		) {
			throw new AppError(
				'FORBIDDEN',
				'You do not have permission to read this file.',
			);
		}

		const { client } = this.getClient('private');
		return client.presign(key, {
			method: 'GET',
			expiresIn: STORAGE_PRESIGN_READ_TTL_SECONDS,
		});
	},

	/**
	 * Deletes an object from the public or private bucket, enforcing ownership for private files.
	 * @param user Authenticated user record.
	 * @param bucket Target bucket (`public` or `private`).
	 * @param rawKey Raw or percent-encoded object key.
	 * @returns Deletion confirmation payload.
	 */
	async remove(
		user: EffectiveUser,
		bucket: 'public' | 'private',
		rawKey: string,
	) {
		const key = decodeObjectKey(rawKey);
		const parsed = key ? parseObjectKey(key) : null;
		if (!key || !parsed) {
			throw new AppError('BAD_REQUEST', 'Invalid object key.');
		}

		if (
			bucket === 'private' &&
			parsed.ownerId !== user.id &&
			user.role !== 'admin'
		) {
			throw new AppError(
				'FORBIDDEN',
				'You do not have permission to delete this file.',
			);
		}

		const { client } = this.getClient(bucket);
		await client.delete(key);

		return {
			bucket,
			objectKey: key,
			deleted: true as const,
		};
	},

	/**
	 * Best-effort deletes public album objects after a DB delete commits.
	 * Never throws when object storage is unconfigured or a delete call fails.
	 * @param keys Candidate public-bucket object keys.
	 * @returns Counts of deleted and failed object deletions.
	 */
	async deletePublicObjectsBestEffort(keys: string[]) {
		const uniqueKeys = [...new Set(keys)].filter((key) =>
			isValidAlbumObjectKey(key),
		);
		if (
			uniqueKeys.length === 0 ||
			!process.env.S3_ENDPOINT ||
			!process.env.S3_ACCESS_KEY_ID ||
			!process.env.S3_SECRET_ACCESS_KEY
		) {
			return { deletedObjects: 0, failedObjects: 0 };
		}

		const { client } = this.getClient('public');
		const results = await Promise.allSettled(
			uniqueKeys.map((key) => client.delete(key)),
		);

		let deletedObjects = 0;
		let failedObjects = 0;
		for (const result of results) {
			if (result.status === 'fulfilled') {
				deletedObjects += 1;
			} else {
				failedObjects += 1;
				console.error('Best-effort album object delete failed:', result.reason);
			}
		}

		return { deletedObjects, failedObjects };
	},

	/**
	 * Builds a Bun native S3Client for the requested RustFS bucket using runtime env vars.
	 * @param bucket Logical bucket selector (`public` or `private`).
	 * @returns Configured S3Client, normalized endpoint, and bucket name.
	 */
	getClient(bucket: 'public' | 'private') {
		const endpoint = process.env.S3_ENDPOINT?.replace(/\/$/, '');
		const accessKeyId = process.env.S3_ACCESS_KEY_ID;
		const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;

		if (!endpoint || !accessKeyId || !secretAccessKey) {
			throw new AppError(
				'INTERNAL_SERVER_ERROR',
				'Object storage is not configured.',
			);
		}

		const bucketName =
			bucket === 'public'
				? process.env.S3_PUBLIC_BUCKET || 'public'
				: process.env.S3_PRIVATE_BUCKET || 'private';

		return {
			endpoint,
			bucketName,
			client: new S3Client({
				endpoint,
				region: process.env.S3_REGION || 'us-east-1',
				accessKeyId,
				secretAccessKey,
				bucket: bucketName,
			}),
		};
	},
};
