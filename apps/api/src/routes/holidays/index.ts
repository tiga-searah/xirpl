import { Elysia } from 'elysia';
import { authGuard } from '#/plugins/auth';
import { HolidaysModel } from './model';
import { Holidays } from './service';

export const holidays = new Elysia({ prefix: '/holidays', tags: ['Holidays'] })
	.use(authGuard())

	// GET /api/holidays - List configured holidays
	.get(
		'/',
		{
			permission: 'holidays.view',
			query: HolidaysModel.listQuery,
			response: {
				200: HolidaysModel.listResponse,
				401: HolidaysModel.errorResponse,
				403: HolidaysModel.errorResponse,
				422: HolidaysModel.errorResponse,
			},
			detail: {
				summary: 'List holidays',
				description:
					'Returns configured holidays ordered by date, with optional year and source filters.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			context.set.headers['cache-control'] = 'no-store';
			return {
				success: true as const,
				data: await Holidays.list(context.query),
			};
		},
	)

	// POST /api/holidays - Manually add a holiday
	.post(
		'/',
		{
			permission: 'holidays.create',
			body: HolidaysModel.createBody,
			response: {
				201: HolidaysModel.holidayResponse,
				401: HolidaysModel.errorResponse,
				403: HolidaysModel.errorResponse,
				409: HolidaysModel.errorResponse,
				422: HolidaysModel.errorResponse,
			},
			detail: {
				summary: 'Create a manual holiday',
				description:
					'Adds a manual holiday date (e.g., school holiday or class meeting). Fails with 409 if the date already exists.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const created = await Holidays.create(context.authUser.id, context.body);
			context.set.status = 201;
			return {
				success: true as const,
				data: created,
			};
		},
	)

	// POST /api/holidays/range - Manually add holidays across a date range
	.post(
		'/range',
		{
			permission: 'holidays.create',
			body: HolidaysModel.createRangeBody,
			response: {
				201: HolidaysModel.createRangeResponse,
				400: HolidaysModel.errorResponse,
				401: HolidaysModel.errorResponse,
				403: HolidaysModel.errorResponse,
				422: HolidaysModel.errorResponse,
			},
			detail: {
				summary: 'Create manual holidays for a date range',
				description:
					'Adds manual holiday records for each date in [startDate, endDate] inclusive, skipping dates that already exist.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const result = await Holidays.createRange(
				context.authUser.id,
				context.body,
			);
			context.set.status = 201;
			return {
				success: true as const,
				data: result,
			};
		},
	)

	// DELETE /api/holidays/range - Delete multiple holidays
	.delete(
		'/range',
		{
			permission: 'holidays.delete',
			body: HolidaysModel.deleteRangeBody,
			response: {
				200: HolidaysModel.deleteRangeResponse,
				401: HolidaysModel.errorResponse,
				403: HolidaysModel.errorResponse,
				422: HolidaysModel.errorResponse,
			},
			detail: {
				summary: 'Delete multiple holidays',
				description:
					'Removes multiple holiday records by UUID (used for grouped manual holiday ranges).',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Holidays.removeRange(context.body.ids),
		}),
	)

	// POST /api/holidays/fetch - Fetch Indonesian national holidays from upstream API
	.post(
		'/fetch',
		{
			permission: 'holidays.create',
			body: HolidaysModel.fetchBody,
			response: {
				200: HolidaysModel.fetchResponse,
				401: HolidaysModel.errorResponse,
				403: HolidaysModel.errorResponse,
				422: HolidaysModel.errorResponse,
				500: HolidaysModel.errorResponse,
			},
			detail: {
				summary: 'Fetch Indonesian national holidays',
				description:
					'Imports public holidays for the requested year (defaulting to current WIB year) from api-hari-libur.vercel.app. Updates existing api-sourced names and preserves manual entries.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Holidays.fetchFromApi(context.body?.year),
		}),
	)

	// PATCH /api/holidays/:id - Update a holiday
	.patch(
		'/:id',
		{
			permission: 'holidays.update',
			params: HolidaysModel.idParams,
			body: HolidaysModel.updateBody,
			response: {
				200: HolidaysModel.holidayResponse,
				401: HolidaysModel.errorResponse,
				403: HolidaysModel.errorResponse,
				404: HolidaysModel.errorResponse,
				409: HolidaysModel.errorResponse,
				422: HolidaysModel.errorResponse,
			},
			detail: {
				summary: 'Update a holiday',
				description: 'Updates the date or name of an existing holiday record.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Holidays.update(context.params.id, context.body),
		}),
	)

	// DELETE /api/holidays/:id - Delete a holiday
	.delete(
		'/:id',
		{
			permission: 'holidays.delete',
			params: HolidaysModel.idParams,
			response: {
				200: HolidaysModel.deleteResponse,
				401: HolidaysModel.errorResponse,
				403: HolidaysModel.errorResponse,
				404: HolidaysModel.errorResponse,
				422: HolidaysModel.errorResponse,
			},
			detail: {
				summary: 'Delete a holiday',
				description: 'Removes a configured holiday record by UUID.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Holidays.remove(context.params.id),
		}),
	);
