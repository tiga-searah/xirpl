import { and, count, desc, eq, isNotNull, isNull } from 'drizzle-orm';
import { db } from '#lib/db/index';
import { users } from '#lib/db/schema/auth';
import {
	userAchievements,
	userBadges,
	userDecorations,
	userQuests,
	xpLogs,
} from '#lib/db/schema/gamification';
import {
	ACHIEVEMENTS_CATALOG,
	achievementBySlug,
	BADGES_CATALOG,
	badgeBySlug,
	DECORATIONS_CATALOG,
	decorationBySlug,
	questBySlug,
} from '#lib/gamification/catalog/index';
import {
	computeLeaderboard,
	evaluateGamification,
} from '#lib/gamification/engine';
import { AppError } from '#lib/utils/errors';
import { toWibDateString } from '#lib/utils/time';
import type { XpLogsQuery } from './model';

const decorationCatalogSlugs = new Set<string>(decorationBySlug.keys());

export const Gamification = {
	/**
	 * Lists the full decoration catalog merged with the user's ownership and equipped state.
	 * @param userId Authenticated user UUID.
	 */
	async listDecorations(userId: string) {
		const owned = await db
			.select()
			.from(userDecorations)
			.where(eq(userDecorations.userId, userId));
		const ownedMap = new Map(owned.map((row) => [row.decorationSlug, row]));

		return DECORATIONS_CATALOG.map((item) => {
			const row = ownedMap.get(item.slug);
			return {
				slug: item.slug,
				name: item.name,
				type: item.type,
				description: item.description,
				unlockHint: item.unlockHint,
				owned: Boolean(row),
				isEquipped: row?.isEquipped ?? false,
				unlockedAt: row?.unlockedAt ?? null,
			};
		});
	},

	/**
	 * Equips or unequips a decoration owned by the user (at most 1 active per type).
	 * @param userId Authenticated user UUID.
	 * @param slug Catalog decoration slug.
	 * @param explicitEquipped Optional target state; toggles when omitted.
	 */
	async setDecorationEquipped(
		userId: string,
		slug: string,
		explicitEquipped?: boolean,
	) {
		if (!decorationCatalogSlugs.has(slug)) {
			throw new AppError('NOT_FOUND', 'Decoration not found.');
		}

		const result = await db.transaction(async (tx) => {
			const [owned] = await tx
				.select()
				.from(userDecorations)
				.where(
					and(
						eq(userDecorations.userId, userId),
						eq(userDecorations.decorationSlug, slug),
					),
				)
				.limit(1);

			if (!owned) {
				throw new AppError(
					'FORBIDDEN',
					'You have not unlocked this decoration.',
				);
			}

			const nextEquipped = explicitEquipped ?? !owned.isEquipped;
			if (nextEquipped) {
				await tx
					.update(userDecorations)
					.set({ isEquipped: false })
					.where(
						and(
							eq(userDecorations.userId, userId),
							eq(userDecorations.decorationType, owned.decorationType),
							eq(userDecorations.isEquipped, true),
						),
					);
			}

			const [updated] = await tx
				.update(userDecorations)
				.set({ isEquipped: nextEquipped })
				.where(eq(userDecorations.id, owned.id))
				.returning();

			const equippedDecorations = await tx
				.select({
					id: userDecorations.id,
					decorationSlug: userDecorations.decorationSlug,
					decorationType: userDecorations.decorationType,
					isEquipped: userDecorations.isEquipped,
					unlockedAt: userDecorations.unlockedAt,
				})
				.from(userDecorations)
				.where(
					and(
						eq(userDecorations.userId, userId),
						eq(userDecorations.isEquipped, true),
					),
				);

			return { decoration: updated ?? owned, equippedDecorations };
		});

		const gamification = await evaluateGamification({
			type: 'profile.updated',
			userId,
			now: new Date(),
		});
		return { data: result, gamification };
	},

	/**
	 * Returns all out-of-request rewards where `seenAt IS NULL` so clients can display popups.
	 * @param userId Authenticated user UUID.
	 */
	async getUnseen(userId: string) {
		const [badgeRows, achievementRows, decorationRows] = await Promise.all([
			db
				.select()
				.from(userBadges)
				.where(and(eq(userBadges.userId, userId), isNull(userBadges.seenAt)))
				.orderBy(desc(userBadges.awardedAt)),
			db
				.select()
				.from(userAchievements)
				.where(
					and(
						eq(userAchievements.userId, userId),
						isNotNull(userAchievements.unlockedAt),
						isNull(userAchievements.seenAt),
					),
				)
				.orderBy(desc(userAchievements.unlockedAt)),
			db
				.select()
				.from(userDecorations)
				.where(
					and(
						eq(userDecorations.userId, userId),
						isNull(userDecorations.seenAt),
					),
				)
				.orderBy(desc(userDecorations.unlockedAt)),
		]);

		return {
			badges: badgeRows.flatMap((row) => {
				const meta = badgeBySlug.get(row.badgeSlug);
				if (!meta) return [];
				return [
					{
						id: row.id,
						slug: meta.slug,
						name: meta.name,
						description: meta.description,
						periodMonth: row.periodMonth,
						awardedAt: row.awardedAt,
					},
				];
			}),
			achievements: achievementRows.flatMap((row) => {
				const meta = achievementBySlug.get(row.achievementSlug);
				if (!meta || !row.unlockedAt) return [];
				return [
					{
						id: row.id,
						slug: meta.slug,
						name: meta.name,
						description: meta.description,
						tier: meta.tier,
						rewardXp: meta.xpReward,
						decorationSlug: meta.decorationSlug,
						unlockedAt: row.unlockedAt,
					},
				];
			}),
			decorations: decorationRows.flatMap((row) => {
				const meta = decorationBySlug.get(row.decorationSlug);
				if (!meta) return [];
				return [
					{
						id: row.id,
						slug: meta.slug,
						name: meta.name,
						type: meta.type,
						unlockedAt: row.unlockedAt,
					},
				];
			}),
		};
	},

	/**
	 * Marks all unseen reward rows for the authenticated user as seen (`seenAt = now`).
	 * @param userId Authenticated user UUID.
	 */
	async ackUnseen(userId: string) {
		const now = new Date();
		const acknowledgedCount = await db.transaction(async (tx) => {
			const [badges, achievements, decorations] = await Promise.all([
				tx
					.update(userBadges)
					.set({ seenAt: now })
					.where(and(eq(userBadges.userId, userId), isNull(userBadges.seenAt)))
					.returning({ id: userBadges.id }),
				tx
					.update(userAchievements)
					.set({ seenAt: now })
					.where(
						and(
							eq(userAchievements.userId, userId),
							isNotNull(userAchievements.unlockedAt),
							isNull(userAchievements.seenAt),
						),
					)
					.returning({ id: userAchievements.id }),
				tx
					.update(userDecorations)
					.set({ seenAt: now })
					.where(
						and(
							eq(userDecorations.userId, userId),
							isNull(userDecorations.seenAt),
						),
					)
					.returning({ id: userDecorations.id }),
			]);
			return badges.length + achievements.length + decorations.length;
		});

		return { acknowledgedCount };
	},

	/**
	 * Lists all badges applicable to the user's role merged with their awards.
	 * @param userId Target user UUID.
	 */
	async listBadges(userId: string) {
		const [userRow, rows] = await Promise.all([
			db
				.select({ role: users.role })
				.from(users)
				.where(eq(users.id, userId))
				.limit(1)
				.then((res) => res[0]),
			db
				.select()
				.from(userBadges)
				.where(eq(userBadges.userId, userId))
				.orderBy(desc(userBadges.awardedAt)),
		]);
		const role = userRow?.role ?? 'student';

		const awardsBySlug = new Map<
			string,
			Array<{ id: string; periodMonth: string | null; awardedAt: Date }>
		>();
		for (const row of rows) {
			const list = awardsBySlug.get(row.badgeSlug) ?? [];
			list.push({
				id: row.id,
				periodMonth: row.periodMonth,
				awardedAt: row.awardedAt,
			});
			awardsBySlug.set(row.badgeSlug, list);
		}

		return BADGES_CATALOG.filter((item) => {
			if (role === 'admin') return true;
			const audience = item.audience ?? 'student';
			return audience === 'all' || audience === role;
		}).map((item) => {
			const awards = awardsBySlug.get(item.slug) ?? [];
			return {
				slug: item.slug,
				name: item.name,
				description: item.description,
				category: item.category,
				awarded: awards.length > 0,
				awardCount: awards.length,
				awards,
			};
		});
	},

	/**
	 * Lists achievement tiers applicable to the user's role merged with their progress.
	 * @param userId Target user UUID.
	 * @param unlockedOnly When true, returns only unlocked achievements (used for peer views).
	 */
	async listAchievements(userId: string, unlockedOnly = false) {
		const [userRow, rows] = await Promise.all([
			db
				.select({ role: users.role })
				.from(users)
				.where(eq(users.id, userId))
				.limit(1)
				.then((res) => res[0]),
			db
				.select()
				.from(userAchievements)
				.where(eq(userAchievements.userId, userId)),
		]);
		const role = userRow?.role ?? 'student';
		const rowMap = new Map(rows.map((r) => [r.achievementSlug, r]));

		const items = ACHIEVEMENTS_CATALOG.filter((item) => {
			if (role === 'admin') return true;
			const audience = item.audience ?? 'student';
			return audience === 'all' || audience === role;
		}).map((item) => {
			const row = rowMap.get(item.slug);
			return {
				slug: item.slug,
				family: item.family,
				name: item.name,
				description: item.description,
				tier: item.tier,
				target: item.target,
				xpReward: item.xpReward,
				decorationSlug: item.decorationSlug,
				progress: row?.progress ?? 0,
				unlocked: Boolean(row?.unlockedAt),
				unlockedAt: row?.unlockedAt ?? null,
			};
		});

		return unlockedOnly ? items.filter((item) => item.unlocked) : items;
	},

	/**
	 * Computes backend-aggregated gamification summary for a user profile.
	 * @param userId Target user UUID.
	 * @param includePrivate Whether to include `streakFreezes` and `unseenCount` (self/admin).
	 */
	async getSummary(userId: string, includePrivate: boolean) {
		const periodMonth = toWibDateString().slice(0, 7);
		const [
			[userRow],
			badgeRows,
			achievementRows,
			questRows,
			unseenRows,
			board,
		] = await Promise.all([
			db
				.select({
					id: users.id,
					xp: users.xp,
					streakCount: users.streakCount,
					streakFreezes: users.streakFreezes,
				})
				.from(users)
				.where(and(eq(users.id, userId), isNull(users.deletedAt)))
				.limit(1),
			db
				.select({ badgeSlug: userBadges.badgeSlug })
				.from(userBadges)
				.where(eq(userBadges.userId, userId)),
			db
				.select({ id: userAchievements.id })
				.from(userAchievements)
				.where(
					and(
						eq(userAchievements.userId, userId),
						isNotNull(userAchievements.unlockedAt),
					),
				),
			db
				.select({ status: userQuests.status })
				.from(userQuests)
				.where(eq(userQuests.userId, userId)),
			includePrivate
				? Promise.all([
						db
							.select({ id: userBadges.id })
							.from(userBadges)
							.where(
								and(eq(userBadges.userId, userId), isNull(userBadges.seenAt)),
							),
						db
							.select({ id: userAchievements.id })
							.from(userAchievements)
							.where(
								and(
									eq(userAchievements.userId, userId),
									isNotNull(userAchievements.unlockedAt),
									isNull(userAchievements.seenAt),
								),
							),
						db
							.select({ id: userDecorations.id })
							.from(userDecorations)
							.where(
								and(
									eq(userDecorations.userId, userId),
									isNull(userDecorations.seenAt),
								),
							),
					])
				: Promise.resolve([[], [], []] as const),
			computeLeaderboard(periodMonth, 'xp'),
		]);

		if (!userRow) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		const awardedSlugs = new Set(badgeRows.map((row) => row.badgeSlug));
		const activeQuests = questRows.filter((q) => q.status === 'active').length;
		const completedQuests = questRows.filter(
			(q) => q.status === 'completed',
		).length;
		const rankEntry = board.find((entry) => entry.userId === userId);
		const unseenCount =
			unseenRows[0].length + unseenRows[1].length + unseenRows[2].length;

		return {
			xp: userRow.xp,
			streakCount: userRow.streakCount,
			...(includePrivate ? { streakFreezes: userRow.streakFreezes } : {}),
			rank: rankEntry?.rank ?? null,
			totalStudents: board.length,
			badges: {
				awarded: awardedSlugs.size,
				total: BADGES_CATALOG.length,
			},
			achievements: {
				unlocked: achievementRows.length,
				total: ACHIEVEMENTS_CATALOG.length,
			},
			quests: {
				active: activeQuests,
				completed: completedQuests,
			},
			...(includePrivate ? { unseenCount } : {}),
		};
	},

	/**
	 * Ensures today's applicable adaptive quests are assigned and returns active or today's completed quests.
	 * @param userId Authenticated user UUID.
	 */
	async listQuests(userId: string) {
		const [userRow] = await db
			.select({ role: users.role })
			.from(users)
			.where(eq(users.id, userId))
			.limit(1);
		if (userRow?.role !== 'student' && userRow?.role !== 'admin') {
			return [];
		}

		await evaluateGamification({
			type: 'quests.viewed',
			userId,
			now: new Date(),
		});
		const today = toWibDateString();
		const rows = await db
			.select()
			.from(userQuests)
			.where(eq(userQuests.userId, userId))
			.orderBy(desc(userQuests.assignedDate));

		return rows.flatMap((row) => {
			if (row.status !== 'active' && row.assignedDate !== today) {
				return [];
			}
			const meta = questBySlug.get(row.questSlug);
			if (!meta) return [];
			return [
				{
					id: row.id,
					slug: meta.slug,
					name: meta.name,
					description: meta.description,
					kind: meta.kind,
					target: meta.target,
					xpReward: meta.xpReward,
					assignedDate: row.assignedDate,
					expiresAt: row.expiresAt,
					progress: row.progress,
					status: row.status,
					completedAt: row.completedAt,
				},
			];
		});
	},

	/**
	 * Lists paginated immutable XP audit logs for the authenticated user.
	 * @param userId Authenticated user UUID.
	 * @param query Pagination and optional `sourceType` filter.
	 */
	async listXpLogs(userId: string, query: XpLogsQuery) {
		const page = query.page ?? 1;
		const limit = query.limit ?? 20;
		const offset = (page - 1) * limit;

		const whereSql = query.sourceType
			? and(eq(xpLogs.userId, userId), eq(xpLogs.sourceType, query.sourceType))
			: eq(xpLogs.userId, userId);

		const [totalRow] = await db
			.select({ total: count() })
			.from(xpLogs)
			.where(whereSql);
		const total = totalRow?.total ?? 0;

		const rows = await db
			.select()
			.from(xpLogs)
			.where(whereSql)
			.orderBy(desc(xpLogs.createdAt))
			.limit(limit)
			.offset(offset);

		return {
			data: rows,
			meta: {
				page,
				limit,
				total,
				totalPages: Math.max(1, Math.ceil(total / limit)),
			},
		};
	},
};
