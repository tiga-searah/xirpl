import { t, type UnwrapSchema } from 'elysia';

export const NotificationsModel = {
	registerTokenBody: t.Object({
		token: t.String({
			minLength: 10,
			maxLength: 4096,
			description: 'FCM device registration token from Flutter client.',
		}),
		platform: t.Union([t.Literal('android'), t.Literal('ios')]),
	}),
	deleteTokenBody: t.Object({
		token: t.String({
			minLength: 10,
			maxLength: 4096,
			description: 'FCM device registration token to unregister.',
		}),
	}),
	registerTokenResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			userId: t.String({ format: 'uuid' }),
			token: t.String(),
			platform: t.Union([t.Literal('android'), t.Literal('ios')]),
			updatedAt: t.Date(),
		}),
	}),
	deleteTokenResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			token: t.String(),
			deleted: t.Boolean(),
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

export type RegisterPushTokenInput = UnwrapSchema<
	typeof NotificationsModel.registerTokenBody
>;
