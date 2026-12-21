import { Elysia } from 'elysia';
import { authGuard } from '../../plugins/auth';
import { ActivitiesModel } from './model';
import { Activities } from './service';

export const activities = new Elysia({
	prefix: '/activities',
	tags: ['Activities'],
})
	.use(authGuard())

	// GET /api/activities - List active and archived class activities
	.get(
		'/',
		{
			permission: 'activities.view',
			query: ActivitiesModel.listActivitiesQuery,
			response: {
				200: ActivitiesModel.activitiesListResponse,
				401: ActivitiesModel.errorResponse,
				403: ActivitiesModel.errorResponse,
				422: ActivitiesModel.errorResponse,
			},
			detail: {
				summary: 'List class activities',
				description:
					'Lists active and archived seasonal class activities with associated bazaar order counts.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Activities.list(context.query),
		}),
	)

	// POST /api/activities - Create a class activity
	.post(
		'/',
		{
			permission: 'activities.create',
			body: ActivitiesModel.createActivityBody,
			response: {
				201: ActivitiesModel.activityResponse,
				400: ActivitiesModel.errorResponse,
				401: ActivitiesModel.errorResponse,
				403: ActivitiesModel.errorResponse,
				409: ActivitiesModel.errorResponse,
				422: ActivitiesModel.errorResponse,
			},
			detail: {
				summary: 'Create class activity',
				description:
					'Creates a new activity record (use slug `bazaar` to initialize Bazaar order tracking).',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			context.set.status = 201;
			return {
				success: true as const,
				data: await Activities.create(context.authUser.id, context.body),
			};
		},
	)

	// GET /api/activities/bazaar/summary - Get aggregated bazaar sales summary
	.get(
		'/bazaar/summary',
		{
			permission: 'activities.view',
			response: {
				200: ActivitiesModel.bazaarSummaryResponse,
				401: ActivitiesModel.errorResponse,
				403: ActivitiesModel.errorResponse,
			},
			detail: {
				summary: 'Get bazaar summary',
				description:
					'Returns aggregated bazaar totals, unit price, item/flavor breakdown, and per-seller totals.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async () => ({
			success: true as const,
			data: await Activities.getBazaarSummary(),
		}),
	)

	// GET /api/activities/bazaar/orders - List paginated bazaar orders
	.get(
		'/bazaar/orders',
		{
			permission: 'activities.view',
			query: ActivitiesModel.listBazaarOrdersQuery,
			response: {
				200: ActivitiesModel.bazaarOrdersListResponse,
				401: ActivitiesModel.errorResponse,
				403: ActivitiesModel.errorResponse,
				422: ActivitiesModel.errorResponse,
			},
			detail: {
				summary: 'List bazaar orders',
				description:
					'Returns paginated bazaar order records with optional `done` and `search` filters plus total revenue.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const result = await Activities.listBazaarOrders(context.query);
			return {
				success: true as const,
				data: result.items,
				meta: result.meta,
			};
		},
	)

	// GET /api/activities/bazaar/orders/:id - Get a single bazaar order
	.get(
		'/bazaar/orders/:id',
		{
			permission: 'activities.view',
			params: ActivitiesModel.orderIdParam,
			response: {
				200: ActivitiesModel.bazaarOrderResponse,
				401: ActivitiesModel.errorResponse,
				403: ActivitiesModel.errorResponse,
				404: ActivitiesModel.errorResponse,
				422: ActivitiesModel.errorResponse,
			},
			detail: {
				summary: 'Get bazaar order',
				description:
					'Returns a single bazaar order by UUID with recorder info.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Activities.getBazaarOrder(context.params.id),
		}),
	)

	// POST /api/activities/bazaar/orders - Create a bazaar order
	.post(
		'/bazaar/orders',
		{
			permission: 'activities.create',
			body: ActivitiesModel.createBazaarOrderBody,
			response: {
				201: ActivitiesModel.bazaarOrderResponse,
				400: ActivitiesModel.errorResponse,
				401: ActivitiesModel.errorResponse,
				403: ActivitiesModel.errorResponse,
				404: ActivitiesModel.errorResponse,
				422: ActivitiesModel.errorResponse,
			},
			detail: {
				summary: 'Create bazaar order',
				description:
					'Records a new bazaar order when the `bazaar` activity is `active`. Normalizes `foodFlavors`, computes `price`, and awards the `pejuang-bazar` badge on first order.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			context.set.status = 201;
			const result = await Activities.createBazaarOrder(
				context.authUser.id,
				context.body,
			);
			return {
				success: true as const,
				data: result.data,
				...(result.gamification ? { gamification: result.gamification } : {}),
			};
		},
	)

	// PATCH /api/activities/bazaar/orders/:id - Update a bazaar order
	.patch(
		'/bazaar/orders/:id',
		{
			permission: 'activities.create',
			params: ActivitiesModel.orderIdParam,
			body: ActivitiesModel.updateBazaarOrderBody,
			response: {
				200: ActivitiesModel.bazaarOrderResponse,
				400: ActivitiesModel.errorResponse,
				401: ActivitiesModel.errorResponse,
				403: ActivitiesModel.errorResponse,
				404: ActivitiesModel.errorResponse,
				422: ActivitiesModel.errorResponse,
			},
			detail: {
				summary: 'Update bazaar order',
				description:
					'Updates an existing bazaar order when the `bazaar` activity is `active`, recomputing `price` and normalizing `foodFlavors`.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Activities.updateBazaarOrder(context.params.id, context.body),
		}),
	)

	// PATCH /api/activities/bazaar/orders/:id/done - Toggle bazaar order completion status
	.patch(
		'/bazaar/orders/:id/done',
		{
			permission: 'activities.create',
			params: ActivitiesModel.orderIdParam,
			body: ActivitiesModel.toggleBazaarDoneBody,
			response: {
				200: ActivitiesModel.bazaarOrderResponse,
				400: ActivitiesModel.errorResponse,
				401: ActivitiesModel.errorResponse,
				403: ActivitiesModel.errorResponse,
				404: ActivitiesModel.errorResponse,
				422: ActivitiesModel.errorResponse,
			},
			detail: {
				summary: 'Toggle bazaar order done state',
				description:
					'Sets a bazaar order `done` flag when the `bazaar` activity is `active`.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Activities.setBazaarOrderDone(
				context.params.id,
				context.body.done,
			),
		}),
	)

	// DELETE /api/activities/bazaar/orders/:id - Delete a bazaar order
	.delete(
		'/bazaar/orders/:id',
		{
			permission: 'activities.create',
			params: ActivitiesModel.orderIdParam,
			response: {
				200: ActivitiesModel.deleteBazaarOrderResponse,
				400: ActivitiesModel.errorResponse,
				401: ActivitiesModel.errorResponse,
				403: ActivitiesModel.errorResponse,
				404: ActivitiesModel.errorResponse,
				422: ActivitiesModel.errorResponse,
			},
			detail: {
				summary: 'Delete bazaar order',
				description:
					'Deletes a bazaar order by UUID when the `bazaar` activity is `active`.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Activities.deleteBazaarOrder(context.params.id),
		}),
	)

	// PATCH /api/activities/:slug/status - Toggle activity active/archived status
	.patch(
		'/:slug/status',
		{
			permission: 'activities.create',
			params: ActivitiesModel.slugParam,
			body: ActivitiesModel.updateActivityStatusBody,
			response: {
				200: ActivitiesModel.activityResponse,
				401: ActivitiesModel.errorResponse,
				403: ActivitiesModel.errorResponse,
				404: ActivitiesModel.errorResponse,
				422: ActivitiesModel.errorResponse,
			},
			detail: {
				summary: 'Update activity status',
				description:
					'Sets an activity status to `active` or `archived` (archived activities lock mutations to read-only).',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Activities.updateStatus(
				context.params.slug,
				context.body.status,
			),
		}),
	);
