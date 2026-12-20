import { t, type UnwrapSchema } from 'elysia';

export const StorageModel = {
	publicPresignBody: t.Object({
		purpose: t.Union([
			t.Literal('avatar'),
			t.Literal('banner'),
			t.Literal('album'),
			t.Literal('attachment'),
		]),
		contentType: t.String({
			minLength: 3,
			maxLength: 100,
			description: 'MIME type of the file to upload.',
		}),
		sizeBytes: t.Optional(
			t.Integer({
				minimum: 1,
				maximum: 52_428_800,
				description:
					'Optional file size in bytes (10 MB max for images/PDF, 50 MB max for video).',
			}),
		),
	}),
	privatePresignBody: t.Object({
		purpose: t.Literal('journal_proof'),
		contentType: t.String({
			minLength: 3,
			maxLength: 100,
			description: 'MIME type of the proof image or video.',
		}),
		sizeBytes: t.Optional(
			t.Integer({
				minimum: 1,
				maximum: 52_428_800,
				description:
					'Optional file size in bytes (10 MB max for images, 50 MB max for video).',
			}),
		),
	}),
	privateReadParams: t.Object({
		'*': t.String({
			minLength: 1,
			description: 'Private object key (raw path or URL-encoded).',
		}),
	}),
	deleteParams: t.Object({
		bucket: t.Union([t.Literal('public'), t.Literal('private')]),
		'*': t.String({
			minLength: 1,
			description: 'Object key inside the target bucket (raw or URL-encoded).',
		}),
	}),
	publicPresignResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			objectKey: t.String(),
			uploadUrl: t.String(),
			publicUrl: t.String(),
			expiresIn: t.Number(),
			method: t.Literal('PUT'),
			contentType: t.String(),
		}),
	}),
	privatePresignResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			objectKey: t.String(),
			uploadUrl: t.String(),
			expiresIn: t.Number(),
			method: t.Literal('PUT'),
			contentType: t.String(),
		}),
	}),
	deleteResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			bucket: t.Union([t.Literal('public'), t.Literal('private')]),
			objectKey: t.String(),
			deleted: t.Literal(true),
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

export type PublicPresignInput = UnwrapSchema<
	typeof StorageModel.publicPresignBody
>;
export type PrivatePresignInput = UnwrapSchema<
	typeof StorageModel.privatePresignBody
>;
