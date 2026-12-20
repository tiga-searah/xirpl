import { Elysia } from 'elysia';
import { authGuard } from '../../plugins/auth';
import { NotificationsModel } from './model';
import { Notifications } from './service';

export const notifications = new Elysia({
	prefix: '/notifications',
	tags: ['Notifications'],
})
	.use(authGuard())

	// POST /api/notifications/tokens - Register or reassign a Flutter push token
	.post(
		'/tokens',
		{
			permission: 'notifications.register',
			body: NotificationsModel.registerTokenBody,
			response: {
				200: NotificationsModel.registerTokenResponse,
				401: NotificationsModel.errorResponse,
				403: NotificationsModel.errorResponse,
				422: NotificationsModel.errorResponse,
			},
			detail: {
				summary: 'Register push token',
				description:
					'Registers an FCM device token (`android` or `ios`) for the authenticated user. Re-registering an existing token reassigns it to the current user.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Notifications.registerToken(
				context.authUser.id,
				context.body,
			),
		}),
	)

	// DELETE /api/notifications/tokens - Unregister a push token on logout
	.delete(
		'/tokens',
		{
			permission: 'notifications.register',
			body: NotificationsModel.deleteTokenBody,
			response: {
				200: NotificationsModel.deleteTokenResponse,
				401: NotificationsModel.errorResponse,
				403: NotificationsModel.errorResponse,
				422: NotificationsModel.errorResponse,
			},
			detail: {
				summary: 'Remove push token',
				description:
					'Removes an FCM device token owned by the authenticated user. Safe and idempotent on logout.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Notifications.removeToken(
				context.authUser.id,
				context.body.token,
			),
		}),
	);
