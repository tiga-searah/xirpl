import { Elysia } from 'elysia';
import { authGuard } from '../../plugins/auth';
import { StorageModel } from './model';
import { Storage } from './service';

export const storage = new Elysia({ prefix: '/storage', tags: ['Storage'] })
	.use(authGuard())

	// POST /api/storage/public/presign - Generate presigned PUT URL for public bucket
	.post(
		'/public/presign',
		{
			auth: true,
			body: StorageModel.publicPresignBody,
			response: {
				200: StorageModel.publicPresignResponse,
				400: StorageModel.errorResponse,
				401: StorageModel.errorResponse,
				403: StorageModel.errorResponse,
				422: StorageModel.errorResponse,
				500: StorageModel.errorResponse,
			},
			detail: {
				summary: 'Presign public upload URL',
				description:
					'Generates a 5-minute presigned PUT URL for the public RustFS bucket. Any authenticated user may presign purpose="avatar" or purpose="banner"; other purposes require storage.public.upload.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		(context) => ({
			success: true as const,
			data: Storage.presignPublicUpload(
				context.authUser,
				context.authPermissions,
				context.body,
			),
		}),
	)

	// POST /api/storage/private/presign - Generate presigned PUT URL for private bucket
	.post(
		'/private/presign',
		{
			permission: 'storage.private.upload',
			body: StorageModel.privatePresignBody,
			response: {
				200: StorageModel.privatePresignResponse,
				400: StorageModel.errorResponse,
				401: StorageModel.errorResponse,
				403: StorageModel.errorResponse,
				422: StorageModel.errorResponse,
				500: StorageModel.errorResponse,
			},
			detail: {
				summary: 'Presign private upload URL',
				description:
					'Generates a 5-minute presigned PUT URL for private Habit Journal proof uploads (`journal_proof/<userId>/<uuid>.<ext>`). Store only the returned objectKey in the database.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		(context) => ({
			success: true as const,
			data: Storage.presignPrivateUpload(context.authUser.id, context.body),
		}),
	)

	// GET /api/storage/private/* - Redirect to short-lived presigned GET URL for private object
	.get(
		'/private/*',
		{
			permission: 'storage.private.read',
			params: StorageModel.privateReadParams,
			detail: {
				summary: 'Read private storage object',
				description:
					'Verifies object ownership (or journals.recap / admin) and redirects (302) to a 5-minute presigned GET URL with Cache-Control: private, no-store.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
				responses: {
					302: {
						description: 'Redirect to short-lived presigned GET URL.',
						headers: {
							Location: {
								schema: { type: 'string', format: 'uri' },
							},
						},
					},
					400: { description: 'Invalid object key.' },
					401: { description: 'Unauthorized.' },
					403: { description: 'Forbidden.' },
					500: { description: 'Object storage not configured.' },
				},
			},
		},
		(context) => {
			const url = Storage.getPrivateReadUrl(
				context.authUser,
				context.authPermissions,
				context.params['*'],
			);
			return new Response(null, {
				status: 302,
				headers: {
					Location: url,
					'Cache-Control': 'private, no-store',
				},
			});
		},
	)

	// DELETE /api/storage/:bucket/* - Delete object from public or private bucket
	.delete(
		'/:bucket/*',
		{
			auth: true,
			params: StorageModel.deleteParams,
			response: {
				200: StorageModel.deleteResponse,
				400: StorageModel.errorResponse,
				401: StorageModel.errorResponse,
				403: StorageModel.errorResponse,
				422: StorageModel.errorResponse,
				500: StorageModel.errorResponse,
			},
			detail: {
				summary: 'Delete storage object',
				description:
					'Deletes an object from the public or private RustFS bucket. Allowed for the object owner (path userId) or callers with storage.delete.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Storage.remove(
				context.authUser,
				context.authPermissions,
				context.params.bucket,
				context.params['*'],
			),
		}),
	);
