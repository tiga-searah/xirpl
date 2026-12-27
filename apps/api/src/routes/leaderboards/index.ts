import { Elysia } from 'elysia';
import { authGuard } from '../../plugins/auth';
import { LeaderboardsModel } from './model';
import { Leaderboards } from './service';

export const leaderboards = new Elysia({
	prefix: '/leaderboards',
	tags: ['Leaderboards'],
})
	.use(authGuard())

	// GET /api/leaderboards - Active monthly leaderboard
	.get(
		'/',
		{
			permission: 'leaderboards.view',
			query: LeaderboardsModel.currentQuery,
			response: {
				200: LeaderboardsModel.boardResponse,
				401: LeaderboardsModel.errorResponse,
				403: LeaderboardsModel.errorResponse,
				422: LeaderboardsModel.errorResponse,
			},
			detail: {
				summary: 'Get active leaderboard',
				description:
					'Returns the live monthly leaderboard for the current WIB month (`xp`, `assignments`, `journal`, or `streaks`). Ties break by earliest timestamp, then `displayName`.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			context.set.headers['cache-control'] =
				'private, max-age=30, stale-while-revalidate=60';
			return {
				success: true as const,
				data: await Leaderboards.getCurrent(context.query),
			};
		},
	)

	// GET /api/leaderboards/months - List archived leaderboard months
	.get(
		'/months',
		{
			permission: 'leaderboards.view',
			response: {
				200: LeaderboardsModel.monthsResponse,
				401: LeaderboardsModel.errorResponse,
				403: LeaderboardsModel.errorResponse,
			},
			detail: {
				summary: 'List archived months',
				description:
					'Lists available archived leaderboard snapshot months (`YYYY-MM`) ordered newest first.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			context.set.headers['cache-control'] =
				'private, max-age=300, stale-while-revalidate=600';
			return {
				success: true as const,
				data: await Leaderboards.listArchivedMonths(),
			};
		},
	)

	// GET /api/leaderboards/:month - View archived monthly leaderboard snapshot
	.get(
		'/:month',
		{
			permission: 'leaderboards.view',
			params: LeaderboardsModel.monthParam,
			query: LeaderboardsModel.currentQuery,
			response: {
				200: LeaderboardsModel.boardResponse,
				401: LeaderboardsModel.errorResponse,
				403: LeaderboardsModel.errorResponse,
				404: LeaderboardsModel.errorResponse,
				422: LeaderboardsModel.errorResponse,
			},
			detail: {
				summary: 'Get archived leaderboard',
				description:
					'Returns the archived leaderboard snapshot for the specified `YYYY-MM` month and category.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			context.set.headers['cache-control'] =
				'private, max-age=300, stale-while-revalidate=600';
			return {
				success: true as const,
				data: await Leaderboards.getArchived(
					context.params.month,
					context.query,
				),
			};
		},
	);
