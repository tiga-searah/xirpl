import { Elysia } from 'elysia';
import { authGuard } from '../../plugins/auth';
import { SchedulesModel } from './model';
import { Schedules } from './service';

export const schedules = new Elysia({
	prefix: '/schedules',
	tags: ['Schedules'],
})
	.use(authGuard())

	// GET /api/schedules/slots - List daily bell/time slot templates
	.get(
		'/slots',
		{
			query: SchedulesModel.dayQuery,
			response: {
				200: SchedulesModel.slotsResponse,
				422: SchedulesModel.errorResponse,
			},
			detail: {
				summary: 'Get daily bell/time slot templates',
				description:
					'Publicly returns daily bell/time slot templates ordered by day of week and `sortOrder`. Pass `?day=` to filter a single day.',
			},
		},
		async (context) => {
			context.set.headers['cache-control'] =
				'public, max-age=60, stale-while-revalidate=300';
			return {
				success: true as const,
				data: await Schedules.listSlots(context.query),
			};
		},
	)

	// PUT /api/schedules/slots - Replace daily bell/time slot templates
	.put(
		'/slots',
		{
			permission: 'schedules.lessons.update',
			body: SchedulesModel.replaceSlotsBody,
			response: {
				200: SchedulesModel.slotsResponse,
				400: SchedulesModel.errorResponse,
				401: SchedulesModel.errorResponse,
				403: SchedulesModel.errorResponse,
				422: SchedulesModel.errorResponse,
			},
			detail: {
				summary: 'Replace daily bell/time slot templates',
				description:
					'Replaces bell/time slot templates for a single day (when `day` is provided) or the entire week inside a single transaction.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Schedules.replaceSlots(context.authUser.id, context.body),
		}),
	)

	// GET /api/schedules/lessons - List weekly lesson schedule joined with slots
	.get(
		'/lessons',
		{
			query: SchedulesModel.dayQuery,
			response: {
				200: SchedulesModel.lessonsResponse,
				422: SchedulesModel.errorResponse,
			},
			detail: {
				summary: 'Get weekly lesson schedule',
				description:
					'Publicly returns lesson mappings joined with matching `schedule_slots` and resolved `startTime`/`endTime` bounds.',
			},
		},
		async (context) => {
			context.set.headers['cache-control'] =
				'public, max-age=60, stale-while-revalidate=300';
			const result = await Schedules.listLessonsWithMeta(context.query);
			return {
				success: true as const,
				data: result.items,
				meta: result.meta,
			};
		},
	)

	// PUT /api/schedules/lessons - Replace weekly or single-day lesson mappings
	.put(
		'/lessons',
		{
			permission: 'schedules.lessons.update',
			body: SchedulesModel.replaceLessonsBody,
			response: {
				200: SchedulesModel.lessonsResponse,
				400: SchedulesModel.errorResponse,
				401: SchedulesModel.errorResponse,
				403: SchedulesModel.errorResponse,
				422: SchedulesModel.errorResponse,
			},
			detail: {
				summary: 'Replace lesson schedule mappings',
				description:
					'Replaces lesson-to-period mappings for a single day (when `day` is provided) or the entire week. Validates against existing lesson slots and rejects overlapping ranges.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Schedules.replaceLessons(context.authUser.id, context.body),
		}),
	)

	// GET /api/schedules/duty - List weekly duty roster
	.get(
		'/duty',
		{
			query: SchedulesModel.dayQuery,
			response: {
				200: SchedulesModel.dutyResponse,
				422: SchedulesModel.errorResponse,
			},
			detail: {
				summary: 'Get weekly duty roster',
				description:
					'Publicly returns daily class cleaning/duty assignments (_Jadwal Piket_) with user summaries.',
			},
		},
		async (context) => {
			context.set.headers['cache-control'] =
				'public, max-age=60, stale-while-revalidate=300';
			return {
				success: true as const,
				data: await Schedules.listDuty(context.query),
			};
		},
	)

	// PUT /api/schedules/duty - Replace weekly or single-day duty roster
	.put(
		'/duty',
		{
			permission: 'schedules.duty.update',
			body: SchedulesModel.replaceDutyBody,
			response: {
				200: SchedulesModel.dutyResponse,
				400: SchedulesModel.errorResponse,
				401: SchedulesModel.errorResponse,
				403: SchedulesModel.errorResponse,
				422: SchedulesModel.errorResponse,
			},
			detail: {
				summary: 'Replace duty roster',
				description:
					'Replaces class duty assignments for a single day (when `day` is provided) or the entire week after verifying all referenced users exist and are active.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Schedules.replaceDuty(context.authUser.id, context.body),
		}),
	);
