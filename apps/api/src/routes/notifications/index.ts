import { Elysia } from 'elysia';
import { authGuard } from '../../plugins/auth';
import { NotificationsModel } from './model';
import { Notifications } from './service';

export const notifications = new Elysia({
	prefix: '/notifications',
	tags: ['Notifications'],
})
	.use(authGuard())

	// GET /api/notifications - List persistent notifications inbox for the authenticated user
	.get(
		'/',
		{
			auth: true,
			query: NotificationsModel.inboxQuery,
			response: {
				200: NotificationsModel.inboxResponse,
				401: NotificationsModel.errorResponse,
				422: NotificationsModel.errorResponse,
			},
			detail: {
				summary: 'List notification inbox',
				description:
					'Returns paginated persisted notifications (announcements, reminders, cron badge awards) and total unread count for the authenticated user. Requires authentication (no extra permission scope).',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			...(await Notifications.listInbox(context.authUser.id, context.query)),
		}),
	)

	// PATCH /api/notifications/:id/read - Mark a single notification as read
	.patch(
		'/:id/read',
		{
			auth: true,
			params: NotificationsModel.notificationIdParam,
			response: {
				200: NotificationsModel.markReadResponse,
				401: NotificationsModel.errorResponse,
				404: NotificationsModel.errorResponse,
				422: NotificationsModel.errorResponse,
			},
			detail: {
				summary: 'Mark notification read',
				description:
					'Marks a single notification owned by the authenticated user as read (idempotent). Returns 404 if missing or owned by another user.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Notifications.markRead(
				context.authUser.id,
				context.params.id,
			),
		}),
	)

	// POST /api/notifications/read-all - Mark all unread notifications as read
	.post(
		'/read-all',
		{
			auth: true,
			response: {
				200: NotificationsModel.markAllReadResponse,
				401: NotificationsModel.errorResponse,
			},
			detail: {
				summary: 'Mark all notifications read',
				description:
					'Marks all unread notifications for the authenticated user as read and returns the updated count.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Notifications.markAllRead(context.authUser.id),
		}),
	)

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
