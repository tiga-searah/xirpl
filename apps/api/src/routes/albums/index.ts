import { Elysia } from 'elysia';
import { authGuard } from '#/plugins/auth';
import { AlbumsModel } from './model';
import { Albums } from './service';

export const albums = new Elysia({ prefix: '/albums', tags: ['Albums'] })
	.use(authGuard())

	// GET /api/albums - List class albums
	.get(
		'/',
		{
			query: AlbumsModel.listQuery,
			response: {
				200: AlbumsModel.listResponse,
				422: AlbumsModel.errorResponse,
			},
			detail: {
				summary: 'List class albums',
				description:
					'Publicly lists paginated class gallery albums with creator summaries, media counts, and resolved public cover URLs.',
			},
		},
		async (context) => {
			const result = await Albums.list(context.query);
			return {
				success: true as const,
				data: result.items,
				meta: result.meta,
			};
		},
	)

	// GET /api/albums/:id - Get album details and paginated media
	.get(
		'/:id',
		{
			params: AlbumsModel.idParam,
			query: AlbumsModel.detailQuery,
			response: {
				200: AlbumsModel.detailResponse,
				404: AlbumsModel.errorResponse,
				422: AlbumsModel.errorResponse,
			},
			detail: {
				summary: 'Get album details',
				description:
					'Publicly returns album metadata and paginated photo/video media items with resolved public RustFS URLs.',
			},
		},
		async (context) => {
			const result = await Albums.getById(context.params.id, context.query);
			return {
				success: true as const,
				data: result.data,
				meta: result.meta,
			};
		},
	)

	// POST /api/albums - Create a class album
	.post(
		'/',
		{
			permission: 'albums.create',
			body: AlbumsModel.createBody,
			response: {
				201: AlbumsModel.albumResponse,
				400: AlbumsModel.errorResponse,
				401: AlbumsModel.errorResponse,
				403: AlbumsModel.errorResponse,
				422: AlbumsModel.errorResponse,
			},
			detail: {
				summary: 'Create class album',
				description:
					'Creates a new class gallery album. Optional `coverKey` must be a valid image key under `album/<userId>/`.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			context.set.status = 201;
			return {
				success: true as const,
				data: await Albums.create(context.authUser.id, context.body),
			};
		},
	)

	// PATCH /api/albums/:id - Update album metadata or cover
	.patch(
		'/:id',
		{
			permission: 'albums.update',
			params: AlbumsModel.idParam,
			body: AlbumsModel.updateBody,
			response: {
				200: AlbumsModel.albumResponse,
				400: AlbumsModel.errorResponse,
				401: AlbumsModel.errorResponse,
				403: AlbumsModel.errorResponse,
				404: AlbumsModel.errorResponse,
				422: AlbumsModel.errorResponse,
			},
			detail: {
				summary: 'Update class album',
				description:
					'Updates an album title, description, or cover image key (pass `coverKey: null` to clear the cover).',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Albums.update(context.params.id, context.body),
		}),
	)

	// DELETE /api/albums/:id - Delete an album and best-effort remove its RustFS objects
	.delete(
		'/:id',
		{
			permission: 'albums.delete',
			params: AlbumsModel.idParam,
			response: {
				200: AlbumsModel.deleteAlbumResponse,
				401: AlbumsModel.errorResponse,
				403: AlbumsModel.errorResponse,
				404: AlbumsModel.errorResponse,
				422: AlbumsModel.errorResponse,
			},
			detail: {
				summary: 'Delete class album',
				description:
					'Deletes an album, cascades its `album_media` records, and performs best-effort deletion of associated public RustFS objects.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Albums.remove(context.params.id),
		}),
	)

	// POST /api/albums/:id/media - Attach uploaded public photo/video to an album
	.post(
		'/:id/media',
		{
			permission: 'albums.upload',
			params: AlbumsModel.idParam,
			body: AlbumsModel.addMediaBody,
			response: {
				201: AlbumsModel.addMediaResponse,
				400: AlbumsModel.errorResponse,
				401: AlbumsModel.errorResponse,
				403: AlbumsModel.errorResponse,
				404: AlbumsModel.errorResponse,
				422: AlbumsModel.errorResponse,
			},
			detail: {
				summary: 'Attach media to album',
				description:
					'Attaches an uploaded public `album/<userId>/` image or video object key to an album. `type` is inferred from the key extension when omitted and validated when provided.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			context.set.status = 201;
			return {
				success: true as const,
				data: await Albums.addMedia(
					context.authUser.id,
					context.params.id,
					context.body,
				),
			};
		},
	)

	// DELETE /api/albums/:id/media - Bulk remove media from an album
	.delete(
		'/:id/media',
		{
			permission: 'albums.delete',
			params: AlbumsModel.idParam,
			body: AlbumsModel.bulkDeleteMediaBody,
			response: {
				200: AlbumsModel.bulkDeleteMediaResponse,
				401: AlbumsModel.errorResponse,
				403: AlbumsModel.errorResponse,
				404: AlbumsModel.errorResponse,
				422: AlbumsModel.errorResponse,
			},
			detail: {
				summary: 'Bulk remove media from album',
				description:
					'Deletes multiple media items from an album, updates `coverKey` to the next most recent image if matched, and performs best-effort deletion from RustFS.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Albums.removeMediaBulk(
				context.params.id,
				context.body.mediaIds,
			),
		}),
	)

	// DELETE /api/albums/:id/media/:mediaId - Remove media from an album
	.delete(
		'/:id/media/:mediaId',
		{
			permission: 'albums.delete',
			params: AlbumsModel.mediaParams,
			response: {
				200: AlbumsModel.deleteMediaResponse,
				401: AlbumsModel.errorResponse,
				403: AlbumsModel.errorResponse,
				404: AlbumsModel.errorResponse,
				422: AlbumsModel.errorResponse,
			},
			detail: {
				summary: 'Remove media from album',
				description:
					'Deletes a media item from an album, clears `coverKey` if it matched the removed object, and performs best-effort deletion from RustFS.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Albums.removeMedia(context.params.id, context.params.mediaId),
		}),
	);
