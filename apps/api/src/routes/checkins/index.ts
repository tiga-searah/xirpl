import { Elysia } from 'elysia';
import { authorizeScopedRead } from '../../lib/utils/user-scope';
import { authGuard } from '../../plugins/auth';
import { CheckinsModel } from './model';
import { Checkins } from './service';

export const checkins = new Elysia({ tags: ['Check-ins'] })
	.use(authGuard())

	.group('/checkins', (app) =>
		app
			// GET /api/checkins/today - Get today's check-in status, mode, and window
			.get(
				'/today',
				{
					permission: 'checkins.view',
					response: {
						200: CheckinsModel.todayResponse,
						401: CheckinsModel.errorResponse,
						403: CheckinsModel.errorResponse,
					},
					detail: {
						summary: "Get today's check-in status",
						description:
							'Returns the current WIB date, active check-in mode (Kehadiran on weekdays, Bangun Pagi on weekends/holidays), window bounds, and existing check-in record if present.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => ({
					success: true as const,
					data: await Checkins.getToday(context.authUser.id),
				}),
			)

			// POST /api/checkins - Submit daily check-in via app button
			.post(
				'/',
				{
					permission: 'checkins.create',
					response: {
						201: CheckinsModel.checkinResponse,
						400: CheckinsModel.errorResponse,
						401: CheckinsModel.errorResponse,
						403: CheckinsModel.errorResponse,
						404: CheckinsModel.errorResponse,
						409: CheckinsModel.errorResponse,
					},
					detail: {
						summary: 'Submit daily check-in',
						description:
							'Records today’s check-in via the app button, updates streak and freezes, logs XP to xp_logs, and increments total user XP. Returns 400 before the window opens and 409 if already checked in today.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => {
					const result = await Checkins.submit(context.authUser.id, 'app');
					context.set.status = 201;
					return {
						success: true as const,
						data: result.data,
						...(result.gamification
							? { gamification: result.gamification }
							: {}),
					};
				},
			)

			// POST /api/checkins/rfid - Submit weekday check-in via ESP32 RFID
			.post(
				'/rfid',
				{
					body: CheckinsModel.rfidBody,
					response: {
						201: CheckinsModel.checkinResponse,
						400: CheckinsModel.errorResponse,
						401: CheckinsModel.errorResponse,
						404: CheckinsModel.errorResponse,
						409: CheckinsModel.errorResponse,
						422: CheckinsModel.errorResponse,
						500: CheckinsModel.errorResponse,
					},
					detail: {
						summary: 'Submit RFID check-in',
						description:
							'Records a weekday attendance check-in from an ESP32 RFID reader authenticated via the x-api-key header (RFID_API_KEY). Rejects weekends, holidays, and taps before 06:00 WIB with 400.',
						security: [{ apiKeyAuth: [] }],
					},
				},
				async (context) => {
					const result = await Checkins.submitRfid(
						context.headers['x-api-key'],
						context.body.rfidUid,
					);
					context.set.status = 201;
					return {
						success: true as const,
						data: result.data,
						...(result.gamification
							? { gamification: result.gamification }
							: {}),
					};
				},
			)

			// GET /api/checkins/summary - Get class-wide check-in summary for a month
			.get(
				'/summary',
				{
					permission: 'checkins.class.summary',
					query: CheckinsModel.summaryQuery,
					response: {
						200: CheckinsModel.classSummaryResponse,
						401: CheckinsModel.errorResponse,
						403: CheckinsModel.errorResponse,
						422: CheckinsModel.errorResponse,
					},
					detail: {
						summary: 'Get class check-in summary',
						description:
							'Returns class-wide attendance totals and daily counts for the requested WIB month (defaults to current month).',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => ({
					success: true as const,
					data: await Checkins.getClassSummary(context.query.month),
				}),
			)

			// GET /api/checkins/history - View check-in history, streak, and streak freezes
			.get(
				'/history',
				{
					permission: 'checkins.view',
					query: CheckinsModel.historyQuery,
					response: {
						200: CheckinsModel.historyResponse,
						401: CheckinsModel.errorResponse,
						403: CheckinsModel.errorResponse,
						404: CheckinsModel.errorResponse,
						422: CheckinsModel.errorResponse,
					},
					detail: {
						summary: 'Get check-in history',
						description:
							'Returns the authenticated user’s streak count, remaining streak freezes, total XP, and paginated check-in history with optional YYYY-MM month filtering.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => ({
					success: true as const,
					...(await Checkins.getHistory(context.authUser.id, context.query)),
				}),
			),
	)

	.group('/users/:id/checkins', (app) =>
		app
			// GET /api/users/:id/checkins - Self or teacher check-in history
			.get(
				'/',
				{
					auth: true,
					params: CheckinsModel.userTargetParams,
					query: CheckinsModel.historyQuery,
					response: {
						200: CheckinsModel.historyResponse,
						401: CheckinsModel.errorResponse,
						403: CheckinsModel.errorResponse,
						404: CheckinsModel.errorResponse,
					},
					detail: {
						summary: 'Get user check-in history',
						description:
							'Returns paginated check-in history for self (`checkins.view`) or another user (`checkins.others.view`).',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => {
					const resolved = await authorizeScopedRead({
						authUser: context.authUser,
						authPermissions: context.authPermissions,
						target: context.params.id,
						selfScope: 'checkins.view',
						othersScope: 'checkins.others.view',
					});
					return {
						success: true as const,
						...(await Checkins.getHistory(resolved.userId, context.query)),
					};
				},
			)

			// GET /api/users/:id/checkins/summary - Self or teacher check-in summary
			.get(
				'/summary',
				{
					auth: true,
					params: CheckinsModel.userTargetParams,
					query: CheckinsModel.summaryQuery,
					response: {
						200: CheckinsModel.userSummaryResponse,
						401: CheckinsModel.errorResponse,
						403: CheckinsModel.errorResponse,
						404: CheckinsModel.errorResponse,
					},
					detail: {
						summary: 'Get user check-in summary',
						description:
							'Returns attendance rate, on-time/late/freeze counts, streak, and XP for self (`checkins.summary`) or another user (`checkins.others.view`).',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => {
					const resolved = await authorizeScopedRead({
						authUser: context.authUser,
						authPermissions: context.authPermissions,
						target: context.params.id,
						selfScope: 'checkins.summary',
						othersScope: 'checkins.others.view',
					});
					return {
						success: true as const,
						data: await Checkins.getSummary(
							resolved.userId,
							context.query.month,
						),
					};
				},
			),
	);
