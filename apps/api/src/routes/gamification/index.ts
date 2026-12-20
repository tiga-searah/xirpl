import { Elysia } from 'elysia';
import { authGuard } from '../../plugins/auth';
import { GamificationModel } from './model';
import { Gamification } from './service';

export const gamification = new Elysia({
	prefix: '/gamification',
	tags: ['Gamification'],
})
	.use(authGuard())

	// GET /api/gamification/decorations - List catalog and owned decorations
	.get(
		'/decorations',
		{
			permission: 'gamification.view',
			response: {
				200: GamificationModel.decorationsResponse,
				401: GamificationModel.errorResponse,
				403: GamificationModel.errorResponse,
			},
			detail: {
				summary: 'List profile decorations',
				description:
					'Returns the full decoration catalog merged with ownership and equipped status for the authenticated user.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Gamification.listDecorations(context.authUser.id),
		}),
	)

	// PATCH /api/gamification/decorations/:slug/equip - Equip or unequip an owned decoration
	.patch(
		'/decorations/:slug/equip',
		{
			permission: 'gamification.view',
			params: GamificationModel.slugParam,
			body: GamificationModel.equipBody,
			response: {
				200: GamificationModel.equipResponse,
				401: GamificationModel.errorResponse,
				403: GamificationModel.errorResponse,
				404: GamificationModel.errorResponse,
				422: GamificationModel.errorResponse,
			},
			detail: {
				summary: 'Equip or unequip decoration',
				description:
					'Atomically equips or unequips an owned profile decoration (enforces max 1 active decoration per type).',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const result = await Gamification.setDecorationEquipped(
				context.authUser.id,
				context.params.slug,
				context.body.isEquipped,
			);
			return {
				success: true as const,
				data: result.data,
				...(result.gamification ? { gamification: result.gamification } : {}),
			};
		},
	)

	// GET /api/gamification/unseen - List unseen out-of-request reward awards
	.get(
		'/unseen',
		{
			permission: 'gamification.view',
			response: {
				200: GamificationModel.unseenResponse,
				401: GamificationModel.errorResponse,
				403: GamificationModel.errorResponse,
			},
			detail: {
				summary: 'List unseen rewards',
				description:
					'Returns badges, achievements, and decorations where seenAt is null (e.g., cron-awarded monthly badges) so clients can display popups on app open.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Gamification.getUnseen(context.authUser.id),
		}),
	)

	// POST /api/gamification/unseen/ack - Mark unseen rewards as seen
	.post(
		'/unseen/ack',
		{
			permission: 'gamification.view',
			response: {
				200: GamificationModel.ackUnseenResponse,
				401: GamificationModel.errorResponse,
				403: GamificationModel.errorResponse,
			},
			detail: {
				summary: 'Acknowledge unseen rewards',
				description:
					'Marks all unseen badges, achievements, and decorations for the authenticated user as seen (sets seenAt = now).',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Gamification.ackUnseen(context.authUser.id),
		}),
	)

	// GET /api/gamification/badges - List badges catalog and user awards
	.get(
		'/badges',
		{
			permission: 'gamification.view',
			response: {
				200: GamificationModel.badgesResponse,
				401: GamificationModel.errorResponse,
				403: GamificationModel.errorResponse,
			},
			detail: {
				summary: 'List badges and awards',
				description:
					'Returns all cosmetic badges merged with the authenticated user’s award history.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Gamification.listBadges(context.authUser.id),
		}),
	)

	// GET /api/gamification/achievements - List achievements and user progress
	.get(
		'/achievements',
		{
			permission: 'gamification.view',
			response: {
				200: GamificationModel.achievementsResponse,
				401: GamificationModel.errorResponse,
				403: GamificationModel.errorResponse,
			},
			detail: {
				summary: 'List achievements and progress',
				description:
					'Returns all achievement tiers merged with the authenticated user’s current progress and unlock state.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Gamification.listAchievements(context.authUser.id),
		}),
	)

	// GET /api/gamification/quests - List active daily/weekly adaptive quests
	.get(
		'/quests',
		{
			permission: 'gamification.view',
			response: {
				200: GamificationModel.questsResponse,
				401: GamificationModel.errorResponse,
				403: GamificationModel.errorResponse,
			},
			detail: {
				summary: 'List active adaptive quests',
				description:
					'Evaluates and returns active daily/weekly adaptive quests plus quests completed today.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Gamification.listQuests(context.authUser.id),
		}),
	)

	// GET /api/gamification/xp-logs - List authenticated user XP audit history
	.get(
		'/xp-logs',
		{
			permission: 'gamification.view',
			query: GamificationModel.xpLogsQuery,
			response: {
				200: GamificationModel.xpLogsResponse,
				401: GamificationModel.errorResponse,
				403: GamificationModel.errorResponse,
				422: GamificationModel.errorResponse,
			},
			detail: {
				summary: 'List XP audit logs',
				description:
					'Returns paginated immutable XP log entries for the authenticated user, optionally filtered by `sourceType`.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const result = await Gamification.listXpLogs(
				context.authUser.id,
				context.query,
			);
			return { success: true as const, ...result };
		},
	);
