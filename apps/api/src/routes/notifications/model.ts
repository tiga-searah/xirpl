import { t, type UnwrapSchema } from 'elysia';

const enums = {
	notificationType: t.Union([
		t.Literal('announcement'),
		t.Literal('announcement_reminder'),
		t.Literal('checkin_reminder'),
		t.Literal('journal_reminder'),
		t.Literal('badge_awarded'),
	]),
};

export const NotificationsModel = {
	enums,
	inboxQuery: t.Object({
		page: t.Optional(t.Numeric({ minimum: 1 })),
		limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
		unreadOnly: t.Optional(t.BooleanString()),
	}),
	notificationIdParam: t.Object({
		id: t.String({ format: 'uuid' }),
	}),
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
	inboxResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			items: t.Array(
				t.Object({
					id: t.String({ format: 'uuid' }),
					type: enums.notificationType,
					title: t.String(),
					body: t.String(),
					data: t.Record(t.String(), t.Unknown()),
					readAt: t.Nullable(t.Date()),
					createdAt: t.Date(),
				}),
			),
			unreadCount: t.Integer(),
		}),
		meta: t.Object({
			page: t.Integer(),
			limit: t.Integer(),
			total: t.Integer(),
			totalPages: t.Integer(),
		}),
	}),
	markReadResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			readAt: t.Date(),
		}),
	}),
	markAllReadResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			updatedCount: t.Integer(),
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
export type NotificationsInboxQuery = UnwrapSchema<
	typeof NotificationsModel.inboxQuery
>;
