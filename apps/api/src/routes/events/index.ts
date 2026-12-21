import { Elysia } from 'elysia';
import { authGuard } from '../../plugins/auth';
import { EventsModel } from './model';
import { Events } from './service';

export const events = new Elysia({ prefix: '/events', tags: ['Events'] })
	.use(authGuard())

	// GET /api/events - List active and upcoming multiplier events
	.get(
		'/',
		{
			permission: 'events.view',
			query: EventsModel.listQuery,
			response: {
				200: EventsModel.listResponse,
				401: EventsModel.errorResponse,
				403: EventsModel.errorResponse,
				422: EventsModel.errorResponse,
			},
			detail: {
				summary: 'List multiplier events',
				description:
					'Returns active and upcoming point/XP multiplier events (pass `includePast=true` to include ended events).',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Events.list(context.query),
		}),
	)

	// POST /api/events - Create a multiplier event
	.post(
		'/',
		{
			permission: 'events.create',
			body: EventsModel.createBody,
			response: {
				201: EventsModel.mutateResponse,
				400: EventsModel.errorResponse,
				401: EventsModel.errorResponse,
				403: EventsModel.errorResponse,
				422: EventsModel.errorResponse,
			},
			detail: {
				summary: 'Create multiplier event',
				description:
					'Creates a time-bounded multiplier event. Overlapping events on conflicting scopes return non-blocking `warnings`; runtime applies the highest active multiplier.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			context.set.status = 201;
			return {
				success: true as const,
				data: await Events.create(context.authUser.id, context.body),
			};
		},
	)

	// PATCH /api/events/:id - Update a multiplier event
	.patch(
		'/:id',
		{
			permission: 'events.update',
			params: EventsModel.idParam,
			body: EventsModel.updateBody,
			response: {
				200: EventsModel.mutateResponse,
				400: EventsModel.errorResponse,
				401: EventsModel.errorResponse,
				403: EventsModel.errorResponse,
				404: EventsModel.errorResponse,
				422: EventsModel.errorResponse,
			},
			detail: {
				summary: 'Update multiplier event',
				description:
					'Updates an existing multiplier event and returns non-blocking `warnings` if the new window overlaps another event on a conflicting module.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Events.update(context.params.id, context.body),
		}),
	)

	// DELETE /api/events/:id - Delete a multiplier event
	.delete(
		'/:id',
		{
			permission: 'events.delete',
			params: EventsModel.idParam,
			response: {
				200: EventsModel.deleteResponse,
				401: EventsModel.errorResponse,
				403: EventsModel.errorResponse,
				404: EventsModel.errorResponse,
				422: EventsModel.errorResponse,
			},
			detail: {
				summary: 'Delete multiplier event',
				description: 'Deletes a multiplier event by UUID.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Events.remove(context.params.id),
		}),
	);
