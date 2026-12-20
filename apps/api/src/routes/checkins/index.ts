import { Elysia } from 'elysia';
import { authGuard } from '../../plugins/auth';
import { CheckinsModel } from './model';
import { Checkins } from './service';

export const checkins = new Elysia({ prefix: '/checkins', tags: ['Check-ins'] })
	.use(authGuard())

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
				...(result.gamification ? { gamification: result.gamification } : {}),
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
				...(result.gamification ? { gamification: result.gamification } : {}),
			};
		},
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
	);
