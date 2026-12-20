import { Elysia } from 'elysia';
import { authGuard } from '../../plugins/auth';
import { JournalsModel } from './model';
import { Journals } from './service';

export const journals = new Elysia({ prefix: '/journals', tags: ['Journals'] })
	.use(authGuard())

	// GET /api/journals/today - Fetch or initialize today's habit journal
	.get(
		'/today',
		{
			permission: 'journals.view',
			response: {
				200: JournalsModel.journalResponse,
				401: JournalsModel.errorResponse,
				403: JournalsModel.errorResponse,
			},
			detail: {
				summary: "Get today's habit journal",
				description:
					"Fetches or initializes today's WIB habit journal with core worship defaults and synced check-in points.",
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Journals.getToday(context.authUser.id),
		}),
	)

	// GET /api/journals/recap - View journal recap across students for a date range
	.get(
		'/recap',
		{
			permission: 'journals.recap',
			query: JournalsModel.recapQuery,
			response: {
				200: JournalsModel.recapResponse,
				400: JournalsModel.errorResponse,
				401: JournalsModel.errorResponse,
				403: JournalsModel.errorResponse,
				404: JournalsModel.errorResponse,
				422: JournalsModel.errorResponse,
			},
			detail: {
				summary: 'Get journal recap',
				description:
					'Returns class-wide summary stats, score distribution, and per-student daily breakdowns across a date range (max 93 days). Used by the frontend for both dashboards and PDF print rendering.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Journals.getRecap(context.query),
		}),
	)

	// GET /api/journals/recap/export - Export journal recap as XLSX
	.get(
		'/recap/export',
		{
			permission: 'journals.recap',
			query: JournalsModel.exportQuery,
			detail: {
				summary: 'Export journal recap (XLSX)',
				description:
					'Downloads the date-range Habit Journal recap as an OOXML .xlsx workbook with formulas and embedded charts. PDF export is rendered on the frontend from GET /api/journals/recap.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
				responses: {
					200: {
						description: 'XLSX workbook download.',
						content: {
							'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
								{
									schema: { type: 'string', format: 'binary' },
								},
						},
					},
					400: { description: 'Invalid date range.' },
					401: { description: 'Unauthorized.' },
					403: { description: 'Forbidden.' },
					404: { description: 'User not found.' },
					422: { description: 'Validation error (e.g., unsupported format).' },
				},
			},
		},
		async (context) => {
			const { filename, buffer } = await Journals.exportXlsx(context.query);
			return new Response(new Uint8Array(buffer), {
				headers: {
					'content-type':
						'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
					'content-disposition': `attachment; filename="${filename}"`,
					'content-length': String(buffer.byteLength),
				},
			});
		},
	)

	// GET /api/journals/:date - Fetch habit journal for a specific date
	.get(
		'/:date',
		{
			permission: 'journals.view',
			params: JournalsModel.dateParams,
			response: {
				200: JournalsModel.journalResponse,
				400: JournalsModel.errorResponse,
				401: JournalsModel.errorResponse,
				403: JournalsModel.errorResponse,
				422: JournalsModel.errorResponse,
			},
			detail: {
				summary: 'Get habit journal by date',
				description:
					'Returns the habit journal for the requested WIB date. Past dates become read-only at 03:00 WIB the following morning.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Journals.getByDate(context.authUser.id, context.params.date),
		}),
	)

	// PUT /api/journals/:date/worship - Update core and extra worship entries
	.put(
		'/:date/worship',
		{
			permission: 'journals.submit',
			params: JournalsModel.dateParams,
			body: JournalsModel.worshipBody,
			response: {
				200: JournalsModel.journalMutateResponse,
				400: JournalsModel.errorResponse,
				401: JournalsModel.errorResponse,
				403: JournalsModel.errorResponse,
				422: JournalsModel.errorResponse,
			},
			detail: {
				summary: 'Update worship module',
				description:
					'Replaces the 4 core sunnah prayer flags and optional extra worship entries (+2 each) for an editable date, recomputing total points and delta XP.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const result = await Journals.updateWorship(
				context.authUser.id,
				context.params.date,
				context.body,
			);
			return {
				success: true as const,
				data: result.data,
				...(result.gamification ? { gamification: result.gamification } : {}),
			};
		},
	)

	// PUT /api/journals/:date/exercise - Submit or update exercise module
	.put(
		'/:date/exercise',
		{
			permission: 'journals.submit',
			params: JournalsModel.dateParams,
			body: JournalsModel.exerciseBody,
			response: {
				200: JournalsModel.journalMutateResponse,
				400: JournalsModel.errorResponse,
				401: JournalsModel.errorResponse,
				403: JournalsModel.errorResponse,
				422: JournalsModel.errorResponse,
			},
			detail: {
				summary: 'Update exercise module',
				description:
					'Upserts the exercise module (performed or skipped with optional reason, intensity, duration, and private storage object_key proof), recomputing total points and delta XP.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const result = await Journals.updateExercise(
				context.authUser.id,
				context.params.date,
				context.body,
			);
			return {
				success: true as const,
				data: result.data,
				...(result.gamification ? { gamification: result.gamification } : {}),
			};
		},
	)

	// PUT /api/journals/:date/study - Submit or update study module
	.put(
		'/:date/study',
		{
			permission: 'journals.submit',
			params: JournalsModel.dateParams,
			body: JournalsModel.studyBody,
			response: {
				200: JournalsModel.journalMutateResponse,
				400: JournalsModel.errorResponse,
				401: JournalsModel.errorResponse,
				403: JournalsModel.errorResponse,
				422: JournalsModel.errorResponse,
			},
			detail: {
				summary: 'Update study module',
				description:
					'Upserts the study module (performed or skipped with optional reason, topic, media, duration, and private storage object_key proofs), recomputing total points and delta XP.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const result = await Journals.updateStudy(
				context.authUser.id,
				context.params.date,
				context.body,
			);
			return {
				success: true as const,
				data: result.data,
				...(result.gamification ? { gamification: result.gamification } : {}),
			};
		},
	);
