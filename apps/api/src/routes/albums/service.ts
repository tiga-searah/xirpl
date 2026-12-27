import { and, count, eq, inArray } from 'drizzle-orm';
import { Storage } from '#/routes/storage/service';
import { db } from '#lib/db/index';
import { albumMedia, albums } from '#lib/db/schema/albums';
import { AppError } from '#lib/utils/errors';
import {
	inferMediaTypeFromKey,
	isValidAlbumObjectKey,
	resolvePublicObjectUrl,
} from '#lib/utils/storage';
import type {
	AddAlbumMediaInput,
	AlbumDetailQuery,
	CreateAlbumInput,
	ListAlbumsQuery,
	UpdateAlbumInput,
} from './model';

export const Albums = {
	/**
	 * Lists paginated class albums with creator summaries and media counts.
	 * @param query Pagination parameters.
	 */
	async list(query: ListAlbumsQuery) {
		const page = query.page ?? 1;
		const limit = query.limit ?? 20;
		const offset = (page - 1) * limit;

		const [totalRow] = await db.select({ total: count() }).from(albums);
		const total = totalRow?.total ?? 0;

		const rows = await db.query.albums.findMany({
			limit,
			offset,
			orderBy: { createdAt: 'desc' },
			with: {
				creator: {
					columns: {
						id: true,
						username: true,
						displayName: true,
						avatarUrl: true,
					},
				},
				media: {
					where: { type: 'image' },
					orderBy: { createdAt: 'desc' },
					limit: 1,
					columns: {
						objectKey: true,
					},
				},
			},
		});

		const countByAlbum = new Map<string, number>();
		if (rows.length > 0) {
			const counts = await db
				.select({
					albumId: albumMedia.albumId,
					mediaCount: count(),
				})
				.from(albumMedia)
				.where(
					inArray(
						albumMedia.albumId,
						rows.map((row) => row.id),
					),
				)
				.groupBy(albumMedia.albumId);

			for (const entry of counts) {
				countByAlbum.set(entry.albumId, entry.mediaCount);
			}
		}

		return {
			items: rows.map((row) => {
				const resolvedCoverKey =
					row.coverKey ?? row.media[0]?.objectKey ?? null;
				return {
					id: row.id,
					title: row.title,
					description: row.description,
					coverKey: resolvedCoverKey,
					coverUrl: resolvedCoverKey
						? resolvePublicObjectUrl(resolvedCoverKey)
						: null,
					mediaCount: countByAlbum.get(row.id) ?? 0,
					createdBy: row.createdBy,
					creator: row.creator,
					createdAt: row.createdAt,
					updatedAt: row.updatedAt,
				};
			}),
			meta: {
				page,
				limit,
				total,
				totalPages: Math.max(1, Math.ceil(total / limit)),
			},
		};
	},

	/**
	 * Fetches a single album with paginated media items and resolved public URLs.
	 * @param id Album UUID.
	 * @param query Media pagination parameters.
	 */
	async getById(id: string, query: AlbumDetailQuery) {
		const page = query.page ?? 1;
		const limit = query.limit ?? 20;
		const offset = (page - 1) * limit;

		const album = await db.query.albums.findFirst({
			where: { id },
			with: {
				creator: {
					columns: {
						id: true,
						username: true,
						displayName: true,
						avatarUrl: true,
					},
				},
			},
		});

		if (!album) {
			throw new AppError('NOT_FOUND', 'Album not found.');
		}

		const [totalRow] = await db
			.select({ total: count() })
			.from(albumMedia)
			.where(eq(albumMedia.albumId, id));
		const total = totalRow?.total ?? 0;

		const mediaRows = await db.query.albumMedia.findMany({
			where: { albumId: id },
			limit,
			offset,
			orderBy: { createdAt: 'desc' },
			with: {
				uploader: {
					columns: {
						id: true,
						username: true,
						displayName: true,
						avatarUrl: true,
					},
				},
			},
		});

		return {
			data: {
				id: album.id,
				title: album.title,
				description: album.description,
				coverKey: album.coverKey,
				coverUrl: album.coverKey
					? resolvePublicObjectUrl(album.coverKey)
					: null,
				mediaCount: total,
				createdBy: album.createdBy,
				creator: album.creator,
				createdAt: album.createdAt,
				updatedAt: album.updatedAt,
				media: mediaRows.map((item) => ({
					id: item.id,
					albumId: item.albumId,
					type: item.type,
					objectKey: item.objectKey,
					url: resolvePublicObjectUrl(item.objectKey),
					caption: item.caption,
					uploadedBy: item.uploadedBy,
					uploader: item.uploader,
					createdAt: item.createdAt,
				})),
			},
			meta: {
				page,
				limit,
				total,
				totalPages: Math.max(1, Math.ceil(total / limit)),
			},
		};
	},

	/**
	 * Creates a new class album with an optional validated `album/` image cover key.
	 * @param userId Authenticated creator UUID.
	 * @param input Validated album payload.
	 */
	async create(userId: string, input: CreateAlbumInput) {
		const title = input.title.trim();
		if (title.length === 0) {
			throw new AppError('BAD_REQUEST', 'Album title cannot be empty.');
		}

		const coverKey = input.coverKey ?? null;
		if (coverKey !== null) {
			if (
				!isValidAlbumObjectKey(coverKey) ||
				inferMediaTypeFromKey(coverKey) !== 'image'
			) {
				throw new AppError(
					'BAD_REQUEST',
					'Album coverKey must be a valid image key under album/<userId>/.',
				);
			}
		}

		const [created] = await db
			.insert(albums)
			.values({
				title,
				description: input.description?.trim() || null,
				coverKey,
				createdBy: userId,
			})
			.returning({ id: albums.id });

		if (!created) {
			throw new AppError('INTERNAL_SERVER_ERROR', 'Failed to create album.');
		}

		const row = await db.query.albums.findFirst({
			where: { id: created.id },
			with: {
				creator: {
					columns: {
						id: true,
						username: true,
						displayName: true,
						avatarUrl: true,
					},
				},
			},
		});

		if (!row) {
			throw new AppError('INTERNAL_SERVER_ERROR', 'Failed to load album.');
		}

		return {
			id: row.id,
			title: row.title,
			description: row.description,
			coverKey: row.coverKey,
			coverUrl: row.coverKey ? resolvePublicObjectUrl(row.coverKey) : null,
			mediaCount: 0,
			createdBy: row.createdBy,
			creator: row.creator,
			createdAt: row.createdAt,
			updatedAt: row.updatedAt,
		};
	},

	/**
	 * Updates an album's title, description, or cover image key.
	 * @param id Album UUID.
	 * @param input Partial album update payload.
	 */
	async update(id: string, input: UpdateAlbumInput) {
		const [existing] = await db
			.select({ id: albums.id })
			.from(albums)
			.where(eq(albums.id, id));
		if (!existing) {
			throw new AppError('NOT_FOUND', 'Album not found.');
		}

		const updates: {
			title?: string;
			description?: string | null;
			coverKey?: string | null;
			updatedAt: Date;
		} = {
			updatedAt: new Date(),
		};

		if (input.title !== undefined) {
			const title = input.title.trim();
			if (title.length === 0) {
				throw new AppError('BAD_REQUEST', 'Album title cannot be empty.');
			}
			updates.title = title;
		}

		if (input.description !== undefined) {
			updates.description = input.description?.trim() || null;
		}

		if (input.coverKey !== undefined) {
			if (
				input.coverKey !== null &&
				(!isValidAlbumObjectKey(input.coverKey) ||
					inferMediaTypeFromKey(input.coverKey) !== 'image')
			) {
				throw new AppError(
					'BAD_REQUEST',
					'Album coverKey must be a valid image key under album/<userId>/.',
				);
			}
			updates.coverKey = input.coverKey;
		}

		await db.update(albums).set(updates).where(eq(albums.id, id));

		const [row, countRows] = await Promise.all([
			db.query.albums.findFirst({
				where: { id },
				with: {
					creator: {
						columns: {
							id: true,
							username: true,
							displayName: true,
							avatarUrl: true,
						},
					},
				},
			}),
			db
				.select({ total: count() })
				.from(albumMedia)
				.where(eq(albumMedia.albumId, id)),
		]);

		if (!row) {
			throw new AppError('NOT_FOUND', 'Album not found.');
		}

		return {
			id: row.id,
			title: row.title,
			description: row.description,
			coverKey: row.coverKey,
			coverUrl: row.coverKey ? resolvePublicObjectUrl(row.coverKey) : null,
			mediaCount: countRows[0]?.total ?? 0,
			createdBy: row.createdBy,
			creator: row.creator,
			createdAt: row.createdAt,
			updatedAt: row.updatedAt,
		};
	},

	/**
	 * Deletes an album, cascades its media rows, and best-effort deletes RustFS public objects.
	 * @param id Album UUID.
	 */
	async remove(id: string) {
		const album = await db.query.albums.findFirst({
			where: { id },
			columns: { id: true, coverKey: true },
			with: {
				media: {
					columns: { objectKey: true },
				},
			},
		});

		if (!album) {
			throw new AppError('NOT_FOUND', 'Album not found.');
		}

		const [deleted] = await db
			.delete(albums)
			.where(eq(albums.id, id))
			.returning({ id: albums.id });
		if (!deleted) {
			throw new AppError('NOT_FOUND', 'Album not found.');
		}

		const keysToDelete = [
			...(album.coverKey ? [album.coverKey] : []),
			...album.media.map((item) => item.objectKey),
		];
		const cleanup = await Storage.deletePublicObjectsBestEffort(keysToDelete);

		return {
			id: deleted.id,
			deleted: true as const,
			deletedObjects: cleanup.deletedObjects,
			failedObjects: cleanup.failedObjects,
		};
	},

	/**
	 * Attaches an already-uploaded public `album/` image or video object key to an album.
	 * @param userId Authenticated uploader UUID.
	 * @param albumId Target album UUID.
	 * @param input Validated media metadata payload.
	 */
	async addMedia(userId: string, albumId: string, input: AddAlbumMediaInput) {
		const [album] = await db
			.select({ id: albums.id })
			.from(albums)
			.where(eq(albums.id, albumId));
		if (!album) {
			throw new AppError('NOT_FOUND', 'Album not found.');
		}

		if (!isValidAlbumObjectKey(input.objectKey)) {
			throw new AppError(
				'BAD_REQUEST',
				'Media objectKey must be a valid key under album/<userId>/.',
			);
		}

		const inferredType = inferMediaTypeFromKey(input.objectKey);
		if (!inferredType) {
			throw new AppError(
				'BAD_REQUEST',
				'Album media only supports image or video file extensions.',
			);
		}

		if (input.type !== undefined && input.type !== inferredType) {
			throw new AppError(
				'BAD_REQUEST',
				'Media type does not match object key extension.',
			);
		}

		const [inserted] = await db
			.insert(albumMedia)
			.values({
				albumId,
				type: inferredType,
				objectKey: input.objectKey,
				caption: input.caption?.trim() || null,
				uploadedBy: userId,
			})
			.returning({ id: albumMedia.id });

		if (!inserted) {
			throw new AppError(
				'INTERNAL_SERVER_ERROR',
				'Failed to attach media to album.',
			);
		}

		if (inferredType === 'image') {
			await db
				.update(albums)
				.set({ coverKey: input.objectKey, updatedAt: new Date() })
				.where(eq(albums.id, albumId));
		}

		const row = await db.query.albumMedia.findFirst({
			where: { id: inserted.id },
			with: {
				uploader: {
					columns: {
						id: true,
						username: true,
						displayName: true,
						avatarUrl: true,
					},
				},
			},
		});

		if (!row) {
			throw new AppError('INTERNAL_SERVER_ERROR', 'Failed to load media item.');
		}

		return {
			id: row.id,
			albumId: row.albumId,
			type: row.type,
			objectKey: row.objectKey,
			url: resolvePublicObjectUrl(row.objectKey),
			caption: row.caption,
			uploadedBy: row.uploadedBy,
			uploader: row.uploader,
			createdAt: row.createdAt,
		};
	},

	/**
	 * Removes a media item from an album, clears `coverKey` if matched, and best-effort deletes the RustFS object.
	 * @param albumId Parent album UUID.
	 * @param mediaId Media item UUID.
	 */
	async removeMedia(albumId: string, mediaId: string) {
		const txResult = await db.transaction(async (tx) => {
			const [deleted] = await tx
				.delete(albumMedia)
				.where(and(eq(albumMedia.id, mediaId), eq(albumMedia.albumId, albumId)))
				.returning({ id: albumMedia.id, objectKey: albumMedia.objectKey });

			if (!deleted) {
				throw new AppError('NOT_FOUND', 'Album media not found.');
			}

			const [album] = await tx
				.select({ id: albums.id, coverKey: albums.coverKey })
				.from(albums)
				.where(eq(albums.id, albumId));

			let clearedCover = false;
			if (album && album.coverKey === deleted.objectKey) {
				const latestImage = await tx.query.albumMedia.findFirst({
					where: { albumId, type: 'image' },
					orderBy: { createdAt: 'desc' },
					columns: { objectKey: true },
				});
				await tx
					.update(albums)
					.set({
						coverKey: latestImage?.objectKey ?? null,
						updatedAt: new Date(),
					})
					.where(eq(albums.id, albumId));
				clearedCover = !latestImage;
			}

			return { deleted, clearedCover };
		});

		const cleanup = await Storage.deletePublicObjectsBestEffort([
			txResult.deleted.objectKey,
		]);

		return {
			id: txResult.deleted.id,
			albumId,
			deleted: true as const,
			clearedCover: txResult.clearedCover,
			deletedObjects: cleanup.deletedObjects,
			failedObjects: cleanup.failedObjects,
		};
	},

	/**
	 * Removes multiple media items from an album in one transaction, updates `coverKey`
	 * to the next most recent image if removed, and best-effort deletes RustFS objects.
	 * @param albumId Parent album UUID.
	 * @param mediaIds Media item UUIDs to remove.
	 */
	async removeMediaBulk(albumId: string, mediaIds: string[]) {
		const uniqueIds = [...new Set(mediaIds)];
		const txResult = await db.transaction(async (tx) => {
			const deletedRows = await tx
				.delete(albumMedia)
				.where(
					and(
						eq(albumMedia.albumId, albumId),
						inArray(albumMedia.id, uniqueIds),
					),
				)
				.returning({ id: albumMedia.id, objectKey: albumMedia.objectKey });

			if (deletedRows.length === 0) {
				throw new AppError('NOT_FOUND', 'Album media not found.');
			}

			const [album] = await tx
				.select({ id: albums.id, coverKey: albums.coverKey })
				.from(albums)
				.where(eq(albums.id, albumId));

			const deletedKeys = deletedRows.map((row) => row.objectKey);
			let clearedCover = false;
			if (album && album.coverKey && deletedKeys.includes(album.coverKey)) {
				const latestImage = await tx.query.albumMedia.findFirst({
					where: { albumId, type: 'image' },
					orderBy: { createdAt: 'desc' },
					columns: { objectKey: true },
				});
				await tx
					.update(albums)
					.set({
						coverKey: latestImage?.objectKey ?? null,
						updatedAt: new Date(),
					})
					.where(eq(albums.id, albumId));
				clearedCover = !latestImage;
			}

			return { deletedRows, deletedKeys, clearedCover };
		});

		const cleanup = await Storage.deletePublicObjectsBestEffort(
			txResult.deletedKeys,
		);

		return {
			albumId,
			deletedIds: txResult.deletedRows.map((row) => row.id),
			deletedCount: txResult.deletedRows.length,
			clearedCover: txResult.clearedCover,
			deletedObjects: cleanup.deletedObjects,
			failedObjects: cleanup.failedObjects,
		};
	},
};
