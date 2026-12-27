import { Elysia } from 'elysia';
import { evaluateGamification } from '../../lib/gamification/engine';
import { AppError } from '../../lib/utils/errors';
import { evaluatePermission } from '../../lib/utils/permissions';
import {
	authorizeScopedRead,
	resolveTargetUser,
} from '../../lib/utils/user-scope';
import { authGuard } from '../../plugins/auth';
import { JournalsModel } from './model';
import { Journals } from './service';

export const journals = new Elysia({ tags: ['Journals'] })
	.use(authGuard())

	.group('/journals', (app) =>
		app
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

			// GET /api/journals/summary - View class-wide journal summary across a date range
			.get(
				'/summary',
				{
					permission: 'journals.class.summary',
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
						summary: 'Get class journal summary',
						description:
							'Returns class-wide summary stats, score distribution, and per-student daily breakdowns across a date range (max 93 days). Used by the frontend for dashboards and PDF print rendering.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => ({
					success: true as const,
					data: await Journals.getRecap(context.query),
				}),
			)

			// GET /api/journals/summary/export - Export journal summary as XLSX
			.get(
				'/summary/export',
				{
					permission: 'journals.class.export',
					query: JournalsModel.exportQuery,
					detail: {
						summary: 'Export class journal summary (XLSX)',
						description:
							'Downloads the date-range Habit Journal summary as an OOXML .xlsx workbook with formulas and embedded charts. PDF export is rendered by the frontend from GET /api/journals/summary.',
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
							422: {
								description: 'Validation error (e.g., unsupported format).',
							},
						},
					},
				},
				async (context) => {
					const { filename, buffer } = await Journals.exportXlsx(context.query);
					void evaluateGamification({
						type: 'journal.recap.exported',
						userId: context.authUser.id,
						now: new Date(),
					}).catch((error) => {
						console.error('journal.recap.exported gamification failed:', error);
					});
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
					data: await Journals.getByDate(
						context.authUser.id,
						context.params.date,
					),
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
						...(result.gamification
							? { gamification: result.gamification }
							: {}),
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
						...(result.gamification
							? { gamification: result.gamification }
							: {}),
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
						...(result.gamification
							? { gamification: result.gamification }
							: {}),
					};
				},
			)

			// DELETE /api/journals/:date/exercise - Clear exercise module entry (+0 points)
			.delete(
				'/:date/exercise',
				{
					permission: 'journals.submit',
					params: JournalsModel.dateParams,
					response: {
						200: JournalsModel.journalMutateResponse,
						400: JournalsModel.errorResponse,
						401: JournalsModel.errorResponse,
						403: JournalsModel.errorResponse,
						422: JournalsModel.errorResponse,
					},
					detail: {
						summary: 'Clear exercise module',
						description:
							'Removes the exercise module entry for an editable date, resetting it to null (+0 points) and recomputing total points and delta XP.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => {
					const result = await Journals.clearExercise(
						context.authUser.id,
						context.params.date,
					);
					return {
						success: true as const,
						data: result.data,
						...(result.gamification
							? { gamification: result.gamification }
							: {}),
					};
				},
			)

			// DELETE /api/journals/:date/study - Clear study module entry (+0 points)
			.delete(
				'/:date/study',
				{
					permission: 'journals.submit',
					params: JournalsModel.dateParams,
					response: {
						200: JournalsModel.journalMutateResponse,
						400: JournalsModel.errorResponse,
						401: JournalsModel.errorResponse,
						403: JournalsModel.errorResponse,
						422: JournalsModel.errorResponse,
					},
					detail: {
						summary: 'Clear study module',
						description:
							'Removes the study module entry for an editable date, resetting it to null (+0 points) and recomputing total points and delta XP.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => {
					const result = await Journals.clearStudy(
						context.authUser.id,
						context.params.date,
					);
					return {
						success: true as const,
						data: result.data,
						...(result.gamification
							? { gamification: result.gamification }
							: {}),
					};
				},
			),
	)

	.group('/users/:id/journals', (app) =>
		app
			// GET /api/users/:id/journals/summary - Self/teacher full summary or peer aggregate summary
			.get(
				'/summary',
				{
					auth: true,
					params: JournalsModel.userTargetParams,
					query: JournalsModel.userSummaryQuery,
					response: {
						200: JournalsModel.userSummaryResponse,
						400: JournalsModel.errorResponse,
						401: JournalsModel.errorResponse,
						403: JournalsModel.errorResponse,
						404: JournalsModel.errorResponse,
					},
					detail: {
						summary: 'Get user journal summary',
						description:
							'Returns full summary + `days[]` for self or callers with `journals.others.view`, or aggregate-only stats for peers with `journals.others.summary`.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => {
					const resolved = await resolveTargetUser(
						context.params.id,
						context.authUser.id,
					);
					const canViewFull =
						resolved.isSelf ||
						evaluatePermission(
							context.authUser.role,
							context.authPermissions,
							'journals.others.view',
						);
					const canViewAggregate =
						canViewFull ||
						evaluatePermission(
							context.authUser.role,
							context.authPermissions,
							'journals.others.summary',
						);
					if (
						resolved.isSelf &&
						!evaluatePermission(
							context.authUser.role,
							context.authPermissions,
							'journals.summary',
						)
					) {
						throw new AppError(
							'FORBIDDEN',
							'You do not have permission to view this journal summary.',
						);
					}
					if (!canViewAggregate) {
						throw new AppError(
							'FORBIDDEN',
							'You do not have permission to view this journal summary.',
						);
					}
					return {
						success: true as const,
						data: await Journals.getUserSummary(
							resolved.userId,
							context.query,
							canViewFull,
						),
					};
				},
			)

			// GET /api/users/:id/journals/:date - Self or teacher daily journal view
			.get(
				'/:date',
				{
					auth: true,
					params: JournalsModel.userDateParams,
					response: {
						200: JournalsModel.journalResponse,
						400: JournalsModel.errorResponse,
						401: JournalsModel.errorResponse,
						403: JournalsModel.errorResponse,
						404: JournalsModel.errorResponse,
					},
					detail: {
						summary: 'Get user journal by date',
						description:
							'Returns a user journal entry for the given WIB date (self `journals.view` or others `journals.others.view`).',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => {
					const resolved = await authorizeScopedRead({
						authUser: context.authUser,
						authPermissions: context.authPermissions,
						target: context.params.id,
						selfScope: 'journals.view',
						othersScope: 'journals.others.view',
					});
					return {
						success: true as const,
						data: await Journals.getByDate(
							resolved.userId,
							context.params.date,
						),
					};
				},
			),
	);
