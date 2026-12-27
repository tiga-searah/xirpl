import { S3Client } from 'bun';
import {
	STORAGE_ORPHAN_GRACE_MS,
	STORAGE_PRESIGN_READ_TTL_SECONDS,
	STORAGE_PRESIGN_UPLOAD_TTL_SECONDS,
} from '../../lib/constants';
import { db } from '../../lib/db';
import { albumMedia, albums } from '../../lib/db/schema/albums';
import { assignments } from '../../lib/db/schema/assignments';
import { users } from '../../lib/db/schema/auth';
import {
	journalExerciseEntries,
	journalStudyEntries,
} from '../../lib/db/schema/journals';
import type { EffectiveUser, UserPermissionOverride } from '../../lib/types';
import { AppError } from '../../lib/utils/errors';
import { evaluatePermission } from '../../lib/utils/permissions';
import {
	buildObjectKey,
	decodeObjectKey,
	extractPublicObjectKeyFromUrl,
	isValidPrivateObjectKey,
	isValidPublicObjectKey,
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
	 * Deletes an object from the public or private bucket.
	 * Allowed for the object owner (`parsed.ownerId === user.id`) or callers with `storage.delete`.
	 * @param user Authenticated user record.
	 * @param permissions User permission overrides.
	 * @param bucket Target bucket (`public` or `private`).
	 * @param rawKey Raw or percent-encoded object key.
	 * @returns Deletion confirmation payload.
	 */
	async remove(
		user: EffectiveUser,
		permissions: UserPermissionOverride[],
		bucket: 'public' | 'private',
		rawKey: string,
	) {
		const key = decodeObjectKey(rawKey);
		const parsed = key ? parseObjectKey(key) : null;
		if (!key || !parsed) {
			throw new AppError('BAD_REQUEST', 'Invalid object key.');
		}

		if (
			parsed.ownerId !== user.id &&
			!evaluatePermission(user.role, permissions, 'storage.delete')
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
	 * Best-effort deletes public bucket objects after a DB write or delete commits.
	 * Never throws when object storage is unconfigured or a delete call fails.
	 * @param keys Candidate public-bucket object keys.
	 * @returns Counts of deleted and failed object deletions.
	 */
	async deletePublicObjectsBestEffort(keys: string[]) {
		return this.deleteObjectsBestEffort('public', keys);
	},

	/**
	 * Best-effort deletes private bucket objects after a DB write or delete commits.
	 * Never throws when object storage is unconfigured or a delete call fails.
	 * @param keys Candidate private-bucket object keys.
	 * @returns Counts of deleted and failed object deletions.
	 */
	async deletePrivateObjectsBestEffort(keys: string[]) {
		return this.deleteObjectsBestEffort('private', keys);
	},

	/**
	 * Best-effort deletes validated objects from the given bucket.
	 * Never throws when object storage is unconfigured or a delete call fails.
	 * @param bucket Target bucket (`public` or `private`).
	 * @param keys Candidate object keys.
	 * @returns Counts of deleted and failed object deletions.
	 */
	async deleteObjectsBestEffort(bucket: 'public' | 'private', keys: string[]) {
		const isValidKey =
			bucket === 'public' ? isValidPublicObjectKey : isValidPrivateObjectKey;
		const uniqueKeys = [...new Set(keys)].filter((key) => isValidKey(key));
		if (uniqueKeys.length === 0 || !this.isConfigured()) {
			return { deletedObjects: 0, failedObjects: 0 };
		}

		const { client } = this.getClient(bucket);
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
				console.error(
					`Best-effort ${bucket} object delete failed:`,
					result.reason,
				);
			}
		}

		return { deletedObjects, failedObjects };
	},

	/**
	 * Lists all objects in the given RustFS bucket using continuation token pagination.
	 * @param bucket Target bucket (`public` or `private`).
	 * @returns Array of object metadata containing key and lastModified.
	 */
	async listBucketObjects(bucket: 'public' | 'private') {
		const { client } = this.getClient(bucket);
		const objects: { key: string; lastModified?: string }[] = [];
		let continuationToken: string | undefined;

		do {
			const page = await client.list({
				maxKeys: 1000,
				continuationToken,
			});
			for (const entry of page.contents ?? []) {
				objects.push({
					key: entry.key,
					lastModified: entry.lastModified,
				});
			}
			continuationToken = page.isTruncated
				? page.nextContinuationToken
				: undefined;
		} while (continuationToken);

		return objects;
	},

	/**
	 * Collects all public and private object keys currently referenced by the database.
	 * @returns Sets of referenced keys per bucket.
	 */
	async collectReferencedObjectKeys() {
		const [
			albumRows,
			mediaRows,
			userRows,
			assignmentRows,
			exerciseRows,
			studyRows,
		] = await Promise.all([
			db.select({ coverKey: albums.coverKey }).from(albums),
			db.select({ objectKey: albumMedia.objectKey }).from(albumMedia),
			db
				.select({ avatarUrl: users.avatarUrl, bannerUrl: users.bannerUrl })
				.from(users),
			db.select({ attachments: assignments.attachments }).from(assignments),
			db
				.select({ proofUrl: journalExerciseEntries.proofUrl })
				.from(journalExerciseEntries),
			db
				.select({
					startProofUrl: journalStudyEntries.startProofUrl,
					finishProofUrl: journalStudyEntries.finishProofUrl,
				})
				.from(journalStudyEntries),
		]);

		const publicKeys = new Set<string>();
		const privateKeys = new Set<string>();

		for (const row of albumRows) {
			if (row.coverKey && isValidPublicObjectKey(row.coverKey)) {
				publicKeys.add(row.coverKey);
			}
		}
		for (const row of mediaRows) {
			if (isValidPublicObjectKey(row.objectKey)) {
				publicKeys.add(row.objectKey);
			}
		}
		for (const row of userRows) {
			const avatarKey = extractPublicObjectKeyFromUrl(row.avatarUrl);
			if (avatarKey) publicKeys.add(avatarKey);
			const bannerKey = extractPublicObjectKeyFromUrl(row.bannerUrl);
			if (bannerKey) publicKeys.add(bannerKey);
		}
		for (const row of assignmentRows) {
			for (const attachment of row.attachments ?? []) {
				const key = extractPublicObjectKeyFromUrl(attachment.url);
				if (key) publicKeys.add(key);
			}
		}
		for (const row of exerciseRows) {
			if (row.proofUrl && isValidPrivateObjectKey(row.proofUrl)) {
				privateKeys.add(row.proofUrl);
			}
		}
		for (const row of studyRows) {
			if (row.startProofUrl && isValidPrivateObjectKey(row.startProofUrl)) {
				privateKeys.add(row.startProofUrl);
			}
			if (row.finishProofUrl && isValidPrivateObjectKey(row.finishProofUrl)) {
				privateKeys.add(row.finishProofUrl);
			}
		}

		return { publicKeys, privateKeys };
	},

	/**
	 * Sweeps unreferenced public and private storage objects older than the grace window.
	 * Skips silently when object storage environment variables are not configured.
	 * @param now Reference timestamp for age checks.
	 * @returns Summary counts of deleted and failed objects.
	 */
	async sweepOrphans(now = new Date()) {
		if (!this.isConfigured()) {
			return {
				skipped: true as const,
				publicDeleted: 0,
				privateDeleted: 0,
				failedObjects: 0,
			};
		}

		const cutoffMs = now.getTime() - STORAGE_ORPHAN_GRACE_MS;
		const [{ publicKeys, privateKeys }, publicObjects, privateObjects] =
			await Promise.all([
				this.collectReferencedObjectKeys(),
				this.listBucketObjects('public'),
				this.listBucketObjects('private'),
			]);

		const isExpiredOrphan = (
			obj: { key: string; lastModified?: string },
			referenced: Set<string>,
			isValidKey: (key: string) => boolean,
		) => {
			if (!isValidKey(obj.key) || referenced.has(obj.key)) {
				return false;
			}
			if (!obj.lastModified) {
				return false;
			}
			const modifiedMs = Date.parse(obj.lastModified);
			return !Number.isNaN(modifiedMs) && modifiedMs < cutoffMs;
		};

		const publicOrphans = publicObjects
			.filter((obj) => isExpiredOrphan(obj, publicKeys, isValidPublicObjectKey))
			.map((obj) => obj.key);
		const privateOrphans = privateObjects
			.filter((obj) =>
				isExpiredOrphan(obj, privateKeys, isValidPrivateObjectKey),
			)
			.map((obj) => obj.key);

		const [publicResult, privateResult] = await Promise.all([
			this.deleteObjectsBestEffort('public', publicOrphans),
			this.deleteObjectsBestEffort('private', privateOrphans),
		]);

		const totalDeleted =
			publicResult.deletedObjects + privateResult.deletedObjects;
		const failedObjects =
			publicResult.failedObjects + privateResult.failedObjects;
		if (totalDeleted > 0 || failedObjects > 0) {
			console.info(
				`[storage-sweep] deleted public=${publicResult.deletedObjects} private=${privateResult.deletedObjects} failed=${failedObjects}`,
			);
		}

		return {
			skipped: false as const,
			publicDeleted: publicResult.deletedObjects,
			privateDeleted: privateResult.deletedObjects,
			failedObjects,
		};
	},

	/**
	 * Checks whether required RustFS environment variables are present.
	 * @returns True when endpoint and credentials are configured.
	 */
	isConfigured() {
		return Boolean(
			process.env.S3_ENDPOINT?.trim() &&
				process.env.S3_ACCESS_KEY_ID &&
				process.env.S3_SECRET_ACCESS_KEY,
		);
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
