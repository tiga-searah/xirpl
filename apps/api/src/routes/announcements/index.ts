import { Elysia } from 'elysia';
import { authGuard } from '../../plugins/auth';
import { AnnouncementsModel } from './model';
import { Announcements } from './service';

export const announcements = new Elysia({
	prefix: '/announcements',
	tags: ['Announcements'],
})
	.use(authGuard())

	// GET /api/announcements - List announcements with caller todo and RSVP status
	.get(
		'/',
		{
			permission: 'announcements.view',
			query: AnnouncementsModel.listQuery,
			response: {
				200: AnnouncementsModel.listResponse,
				401: AnnouncementsModel.errorResponse,
				403: AnnouncementsModel.errorResponse,
				422: AnnouncementsModel.errorResponse,
			},
			detail: {
				summary: 'List announcements',
				description:
					'Lists paginated announcements including each item’s checklist with caller check states, RSVP count, and whether the caller has confirmed attendance.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const result = await Announcements.list(
				context.authUser.id,
				context.query,
			);
			return {
				success: true as const,
				data: result.items,
				meta: result.meta,
			};
		},
	)

	// GET /api/announcements/:id - Get announcement details and attendee list
	.get(
		'/:id',
		{
			permission: 'announcements.view',
			params: AnnouncementsModel.idParams,
			response: {
				200: AnnouncementsModel.detailResponse,
				401: AnnouncementsModel.errorResponse,
				403: AnnouncementsModel.errorResponse,
				404: AnnouncementsModel.errorResponse,
				422: AnnouncementsModel.errorResponse,
			},
			detail: {
				summary: 'Get announcement details',
				description:
					'Returns full announcement details, caller todo check states, and the ordered "Ikut" RSVP attendee list.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Announcements.getById(context.authUser.id, context.params.id),
		}),
	)

	// POST /api/announcements - Create announcement and dispatch email + push notifications
	.post(
		'/',
		{
			permission: 'announcements.create',
			body: AnnouncementsModel.createBody,
			response: {
				201: AnnouncementsModel.createResponse,
				400: AnnouncementsModel.errorResponse,
				401: AnnouncementsModel.errorResponse,
				403: AnnouncementsModel.errorResponse,
				422: AnnouncementsModel.errorResponse,
			},
			detail: {
				summary: 'Create announcement',
				description:
					'Creates a new announcement with optional checklist items, RSVP toggle, and stored reminderAt timestamp, then dispatches best-effort email (Resend) and mobile push (FCM HTTP v1) notifications to active students.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			context.set.status = 201;
			return {
				success: true as const,
				data: await Announcements.create(context.authUser.id, context.body),
			};
		},
	)

	// PATCH /api/announcements/:id - Update announcement fields and reconcile todos
	.patch(
		'/:id',
		{
			permission: 'announcements.update',
			params: AnnouncementsModel.idParams,
			body: AnnouncementsModel.updateBody,
			response: {
				200: AnnouncementsModel.detailResponse,
				400: AnnouncementsModel.errorResponse,
				401: AnnouncementsModel.errorResponse,
				403: AnnouncementsModel.errorResponse,
				404: AnnouncementsModel.errorResponse,
				422: AnnouncementsModel.errorResponse,
			},
			detail: {
				summary: 'Update announcement',
				description:
					'Updates announcement fields and optionally reconciles todos (retained todo IDs keep existing student check states; omitted IDs are deleted; items without IDs are inserted).',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Announcements.update(
				context.authUser.id,
				context.params.id,
				context.body,
			),
		}),
	)

	// DELETE /api/announcements/:id - Delete an announcement
	.delete(
		'/:id',
		{
			permission: 'announcements.delete',
			params: AnnouncementsModel.idParams,
			response: {
				200: AnnouncementsModel.deleteResponse,
				401: AnnouncementsModel.errorResponse,
				403: AnnouncementsModel.errorResponse,
				404: AnnouncementsModel.errorResponse,
				422: AnnouncementsModel.errorResponse,
			},
			detail: {
				summary: 'Delete announcement',
				description:
					'Permanently deletes an announcement and cascades its todos, check states, and RSVPs.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Announcements.remove(context.params.id),
		}),
	)

	// PATCH /api/announcements/:id/todos/:todoId - Toggle personal checklist item
	.patch(
		'/:id/todos/:todoId',
		{
			permission: 'announcements.view',
			params: AnnouncementsModel.todoParams,
			body: AnnouncementsModel.toggleTodoBody,
			response: {
				200: AnnouncementsModel.toggleTodoResponse,
				401: AnnouncementsModel.errorResponse,
				403: AnnouncementsModel.errorResponse,
				404: AnnouncementsModel.errorResponse,
				422: AnnouncementsModel.errorResponse,
			},
			detail: {
				summary: 'Toggle announcement todo item',
				description:
					'Toggles the caller’s personal completion state on an announcement checklist item, or sets an explicit boolean when `{ checked }` is supplied.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const result = await Announcements.toggleTodo(
				context.authUser.id,
				context.params.id,
				context.params.todoId,
				context.body?.checked,
			);
			return {
				success: true as const,
				data: result.data,
				...(result.gamification ? { gamification: result.gamification } : {}),
			};
		},
	)

	// POST /api/announcements/:id/rsvp - Toggle "Ikut" RSVP attendance confirmation
	.post(
		'/:id/rsvp',
		{
			permission: 'announcements.rsvp',
			params: AnnouncementsModel.idParams,
			response: {
				200: AnnouncementsModel.toggleRsvpResponse,
				400: AnnouncementsModel.errorResponse,
				401: AnnouncementsModel.errorResponse,
				403: AnnouncementsModel.errorResponse,
				404: AnnouncementsModel.errorResponse,
				422: AnnouncementsModel.errorResponse,
			},
			detail: {
				summary: 'Toggle announcement RSVP',
				description:
					'Toggles the caller’s "Ikut" attendance confirmation on an announcement with `rsvpEnabled: true`.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Announcements.toggleRsvp(
				context.authUser.id,
				context.params.id,
			),
		}),
	);
