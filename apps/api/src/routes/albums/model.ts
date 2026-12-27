import { t, type UnwrapSchema } from 'elysia';

const enums = {
	mediaType: t.UnionEnum(['image', 'video']),
};

export const AlbumsModel = {
	enums,
	idParam: t.Object({
		id: t.String({ format: 'uuid' }),
	}),
	mediaParams: t.Object({
		id: t.String({ format: 'uuid' }),
		mediaId: t.String({ format: 'uuid' }),
	}),
	listQuery: t.Object({
		page: t.Optional(t.Numeric({ minimum: 1 })),
		limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
	}),
	detailQuery: t.Object({
		page: t.Optional(t.Numeric({ minimum: 1 })),
		limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
	}),
	createBody: t.Object({
		title: t.String({ minLength: 1, maxLength: 150 }),
		description: t.Optional(t.Nullable(t.String({ maxLength: 1_000 }))),
		coverKey: t.Optional(
			t.Nullable(
				t.String({
					minLength: 1,
					maxLength: 500,
					description: 'Public RustFS image key under album/<userId>/.',
				}),
			),
		),
	}),
	updateBody: t.Object({
		title: t.Optional(t.String({ minLength: 1, maxLength: 150 })),
		description: t.Optional(t.Nullable(t.String({ maxLength: 1_000 }))),
		coverKey: t.Optional(
			t.Nullable(
				t.String({
					minLength: 1,
					maxLength: 500,
					description: 'Public RustFS image key under album/<userId>/.',
				}),
			),
		),
	}),
	addMediaBody: t.Object({
		objectKey: t.String({
			minLength: 1,
			maxLength: 500,
			description: 'Public RustFS image/video key under album/<userId>/.',
		}),
		type: t.Optional(enums.mediaType),
		caption: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
	}),
	listResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(
			t.Object({
				id: t.String({ format: 'uuid' }),
				title: t.String(),
				description: t.Nullable(t.String()),
				coverKey: t.Nullable(t.String()),
				coverUrl: t.Nullable(t.String()),
				mediaCount: t.Integer(),
				createdBy: t.Nullable(t.String({ format: 'uuid' })),
				creator: t.Nullable(
					t.Object({
						id: t.String({ format: 'uuid' }),
						username: t.String(),
						displayName: t.String(),
						avatarUrl: t.Nullable(t.String()),
					}),
				),
				createdAt: t.Date(),
				updatedAt: t.Date(),
			}),
		),
		meta: t.Object({
			page: t.Integer(),
			limit: t.Integer(),
			total: t.Integer(),
			totalPages: t.Integer(),
		}),
	}),
	detailResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			title: t.String(),
			description: t.Nullable(t.String()),
			coverKey: t.Nullable(t.String()),
			coverUrl: t.Nullable(t.String()),
			mediaCount: t.Integer(),
			createdBy: t.Nullable(t.String({ format: 'uuid' })),
			creator: t.Nullable(
				t.Object({
					id: t.String({ format: 'uuid' }),
					username: t.String(),
					displayName: t.String(),
					avatarUrl: t.Nullable(t.String()),
				}),
			),
			createdAt: t.Date(),
			updatedAt: t.Date(),
			media: t.Array(
				t.Object({
					id: t.String({ format: 'uuid' }),
					albumId: t.String({ format: 'uuid' }),
					type: enums.mediaType,
					objectKey: t.String(),
					url: t.Nullable(t.String()),
					caption: t.Nullable(t.String()),
					uploadedBy: t.Nullable(t.String({ format: 'uuid' })),
					uploader: t.Nullable(
						t.Object({
							id: t.String({ format: 'uuid' }),
							username: t.String(),
							displayName: t.String(),
							avatarUrl: t.Nullable(t.String()),
						}),
					),
					createdAt: t.Date(),
				}),
			),
		}),
		meta: t.Object({
			page: t.Integer(),
			limit: t.Integer(),
			total: t.Integer(),
			totalPages: t.Integer(),
		}),
	}),
	albumResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			title: t.String(),
			description: t.Nullable(t.String()),
			coverKey: t.Nullable(t.String()),
			coverUrl: t.Nullable(t.String()),
			mediaCount: t.Integer(),
			createdBy: t.Nullable(t.String({ format: 'uuid' })),
			creator: t.Nullable(
				t.Object({
					id: t.String({ format: 'uuid' }),
					username: t.String(),
					displayName: t.String(),
					avatarUrl: t.Nullable(t.String()),
				}),
			),
			createdAt: t.Date(),
			updatedAt: t.Date(),
		}),
	}),
	addMediaResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			albumId: t.String({ format: 'uuid' }),
			type: enums.mediaType,
			objectKey: t.String(),
			url: t.Nullable(t.String()),
			caption: t.Nullable(t.String()),
			uploadedBy: t.Nullable(t.String({ format: 'uuid' })),
			uploader: t.Nullable(
				t.Object({
					id: t.String({ format: 'uuid' }),
					username: t.String(),
					displayName: t.String(),
					avatarUrl: t.Nullable(t.String()),
				}),
			),
			createdAt: t.Date(),
		}),
	}),
	deleteAlbumResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			deleted: t.Literal(true),
			deletedObjects: t.Integer(),
			failedObjects: t.Integer(),
		}),
	}),
	deleteMediaResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			albumId: t.String({ format: 'uuid' }),
			deleted: t.Literal(true),
			clearedCover: t.Boolean(),
			deletedObjects: t.Integer(),
			failedObjects: t.Integer(),
		}),
	}),
	bulkDeleteMediaBody: t.Object({
		mediaIds: t.Array(t.String({ format: 'uuid' }), {
			minItems: 1,
			maxItems: 100,
		}),
	}),
	bulkDeleteMediaResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			albumId: t.String({ format: 'uuid' }),
			deletedIds: t.Array(t.String({ format: 'uuid' })),
			deletedCount: t.Integer(),
			clearedCover: t.Boolean(),
			deletedObjects: t.Integer(),
			failedObjects: t.Integer(),
		}),
	}),
	errorResponse: t.Object({
		success: t.Literal(false),
		error: t.Object({
			code: t.String(),
			message: t.String(),
			details: t.Unknown(),
		}),
	}),
};

export type ListAlbumsQuery = UnwrapSchema<typeof AlbumsModel.listQuery>;
export type AlbumDetailQuery = UnwrapSchema<typeof AlbumsModel.detailQuery>;
export type CreateAlbumInput = UnwrapSchema<typeof AlbumsModel.createBody>;
export type UpdateAlbumInput = UnwrapSchema<typeof AlbumsModel.updateBody>;
export type AddAlbumMediaInput = UnwrapSchema<typeof AlbumsModel.addMediaBody>;
