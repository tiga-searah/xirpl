import { Elysia } from 'elysia';
import { AppError } from '../../lib/utils/errors';
import {
	authorizeScopedRead,
	resolveTargetUser,
} from '../../lib/utils/user-scope';
import { authGuard } from '../../plugins/auth';
import { GamificationModel } from './model';
import { Gamification } from './service';

export const gamification = new Elysia({ tags: ['Gamification'] })
	.use(authGuard())

	.group('/gamification', (app) =>
		app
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
						...(result.gamification
							? { gamification: result.gamification }
							: {}),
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
			),
	)

	.group('/users/:id/gamification', (app) =>
		app
			// GET /api/users/:id/gamification/summary - User gamification summary card
			.get(
				'/summary',
				{
					auth: true,
					params: GamificationModel.userTargetParams,
					response: {
						200: GamificationModel.summaryResponse,
						401: GamificationModel.errorResponse,
						403: GamificationModel.errorResponse,
						404: GamificationModel.errorResponse,
					},
					detail: {
						summary: 'Get user gamification summary',
						description:
							'Returns XP, streak, rank, totalStudents, and badge/achievement/quest counts. Includes `streakFreezes` and `unseenCount` for self/admin only.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => {
					const resolved = await authorizeScopedRead({
						authUser: context.authUser,
						authPermissions: context.authPermissions,
						target: context.params.id,
						selfScope: 'gamification.view',
						othersScope: 'gamification.others.summary',
					});
					return {
						success: true as const,
						data: await Gamification.getSummary(
							resolved.userId,
							resolved.isSelf || context.authUser.role === 'admin',
						),
					};
				},
			)

			// GET /api/users/:id/gamification/badges - User badges list
			.get(
				'/badges',
				{
					auth: true,
					params: GamificationModel.userTargetParams,
					response: {
						200: GamificationModel.badgesResponse,
						401: GamificationModel.errorResponse,
						403: GamificationModel.errorResponse,
						404: GamificationModel.errorResponse,
					},
					detail: {
						summary: 'Get user badges',
						description:
							'Returns badge catalog merged with awards for self (`gamification.view`) or another user (`gamification.others.badges.view`).',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => {
					const resolved = await authorizeScopedRead({
						authUser: context.authUser,
						authPermissions: context.authPermissions,
						target: context.params.id,
						selfScope: 'gamification.view',
						othersScope: 'gamification.others.badges.view',
					});
					return {
						success: true as const,
						data: await Gamification.listBadges(resolved.userId),
					};
				},
			)

			// GET /api/users/:id/gamification/achievements - User achievements (unlocked-only for peers)
			.get(
				'/achievements',
				{
					auth: true,
					params: GamificationModel.userTargetParams,
					response: {
						200: GamificationModel.achievementsResponse,
						401: GamificationModel.errorResponse,
						403: GamificationModel.errorResponse,
						404: GamificationModel.errorResponse,
					},
					detail: {
						summary: 'Get user achievements',
						description:
							'Returns full achievement progress for self/admin, or unlocked achievements only for peers (`gamification.others.achievements.view`).',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => {
					const resolved = await authorizeScopedRead({
						authUser: context.authUser,
						authPermissions: context.authPermissions,
						target: context.params.id,
						selfScope: 'gamification.view',
						othersScope: 'gamification.others.achievements.view',
					});
					return {
						success: true as const,
						data: await Gamification.listAchievements(
							resolved.userId,
							!resolved.isSelf && context.authUser.role !== 'admin',
						),
					};
				},
			)

			// GET /api/users/:id/gamification/xp-logs - Self or admin XP audit log
			.get(
				'/xp-logs',
				{
					auth: true,
					params: GamificationModel.userTargetParams,
					query: GamificationModel.xpLogsQuery,
					response: {
						200: GamificationModel.xpLogsResponse,
						401: GamificationModel.errorResponse,
						403: GamificationModel.errorResponse,
						404: GamificationModel.errorResponse,
					},
					detail: {
						summary: 'Get user XP audit logs',
						description:
							'Returns paginated XP audit entries. Strictly restricted to self or admin.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => {
					const resolved = await resolveTargetUser(
						context.params.id,
						context.authUser.id,
					);
					if (!resolved.isSelf && context.authUser.role !== 'admin') {
						throw new AppError(
							'FORBIDDEN',
							'XP audit logs are private to the owner and admins.',
						);
					}
					const result = await Gamification.listXpLogs(
						resolved.userId,
						context.query,
					);
					return {
						success: true as const,
						data: result.data,
						meta: result.meta,
					};
				},
			),
	);
