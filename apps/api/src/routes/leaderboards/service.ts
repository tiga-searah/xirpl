import { desc } from 'drizzle-orm';
import { leaderboardCache } from '../../lib/cache';
import { PUBLIC_DATA_CACHE_TTL_MS } from '../../lib/constants';
import { db } from '../../lib/db';
import { leaderboardSnapshots } from '../../lib/db/schema/gamification';
import { computeLeaderboard } from '../../lib/gamification/engine';
import { AppError } from '../../lib/utils/errors';
import { toWibDateString } from '../../lib/utils/time';
import type { LeaderboardQuery } from './model';

export const Leaderboards = {
	/**
	 * Computes the active monthly leaderboard for the current WIB month.
	 * @param query Optional category (`xp`, `assignments`, `journal`, or `streaks`).
	 */
	async getCurrent(query: LeaderboardQuery) {
		const category = query.category ?? 'xp';
		const periodMonth = toWibDateString().slice(0, 7);
		const cacheKey = `current:${periodMonth}:${category}`;
		const cached = leaderboardCache.get(cacheKey);
		if (cached) {
			return cached as {
				periodMonth: string;
				category: typeof category;
				archived: boolean;
				entries: Awaited<ReturnType<typeof computeLeaderboard>>;
			};
		}

		const entries = await computeLeaderboard(periodMonth, category);
		const result = {
			periodMonth,
			category,
			archived: false,
			entries,
		};
		leaderboardCache.set(cacheKey, result);
		return result;
	},

	/**
	 * Lists all archived leaderboard months ordered from newest to oldest.
	 */
	async listArchivedMonths() {
		const cacheKey = 'archived:months';
		const cached = leaderboardCache.get(cacheKey) as string[] | undefined;
		if (cached) {
			return cached;
		}

		const rows = await db
			.selectDistinct({ periodMonth: leaderboardSnapshots.periodMonth })
			.from(leaderboardSnapshots)
			.orderBy(desc(leaderboardSnapshots.periodMonth));

		const months = rows.map((row) => row.periodMonth);
		leaderboardCache.set(cacheKey, months, PUBLIC_DATA_CACHE_TTL_MS);
		return months;
	},

	/**
	 * Fetches an archived monthly leaderboard snapshot for a given `YYYY-MM` and category.
	 * @param month Target archived month (`YYYY-MM`).
	 * @param query Optional category filter (defaults to `xp`).
	 */
	async getArchived(month: string, query: LeaderboardQuery) {
		const category = query.category ?? 'xp';
		const rows = await db.query.leaderboardSnapshots.findMany({
			where: { periodMonth: month, category },
			with: {
				user: {
					columns: {
						username: true,
						displayName: true,
						nis: true,
						avatarUrl: true,
					},
				},
			},
			orderBy: { rank: 'asc' },
		});

		if (rows.length === 0) {
			throw new AppError(
				'NOT_FOUND',
				`No archived leaderboard snapshot found for ${month}.`,
			);
		}

		return {
			periodMonth: month,
			category,
			archived: true,
			entries: rows.map((row) => ({
				rank: row.rank,
				userId: row.userId,
				username: row.user?.username ?? 'unknown',
				displayName: row.user?.displayName ?? 'Unknown User',
				nis: row.user?.nis ?? null,
				avatarUrl: row.user?.avatarUrl ?? null,
				score: row.score,
				tieBreakerTs: row.tieBreakerTs,
			})),
		};
	},
};
