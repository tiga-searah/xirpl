import { and, eq, gte, inArray, isNull, lte, sql } from 'drizzle-orm';
import { Notifications } from '#/routes/notifications/service';
import {
	LEADERBOARD_CATEGORIES,
	STREAK_FREEZE_MONTHLY_REFILL,
	TREASURY_DEFAULT_KAS_DAY,
} from '#lib/constants';
import { db } from '#lib/db/index';
import { announcementTodos } from '#lib/db/schema/announcements';
import { assignmentSubmissions } from '#lib/db/schema/assignments';
import { users } from '#lib/db/schema/auth';
import {
	leaderboardSnapshots,
	userAchievements,
	userBadges,
	userDecorations,
	userQuests,
	userStats,
	xpLogs,
} from '#lib/db/schema/gamification';
import { journals } from '#lib/db/schema/journals';
import { treasurySettings, treasuryWeekOverrides } from '#lib/db/schema/treasury';
import {
	getPreviousWibMonth,
	getWibMonthUtcBounds,
	sortLeaderboardEntries,
} from '#lib/utils/gamification';
import {
	getWibDayOfWeek,
	shiftDateString,
	toWibDateString,
} from '#lib/utils/time';
import {
	getDateForDayInIsoWeek,
	getDueDeadlineDate,
	getIsoWeek,
} from '#lib/utils/treasury';
import {
	achievementsByTrigger,
	badgeBySlug,
	badgesByTrigger,
	collectorBadge,
	decorationBySlug,
	pemburuMisiAchievements,
	questsByTrigger,
} from './catalog';
import { getActiveMultiplier } from './multiplier-cache';
import type {
	AchievementDef,
	BadgeDef,
	EvalContext,
	GamificationEvent,
	GamificationPayload,
	QuestDef,
	StatsDelta,
	StatsSnapshot,
} from './types';

const ZERO_STATS: StatsSnapshot = {
	onTimeCheckins: 0,
	freezeUsedCount: 0,
	totalJournalPoints: 0,
	perfectJournalDays: 0,
	fullCoreWorshipDays: 0,
	extraSunnahCount: 0,
	verifiedWorkouts: 0,
	totalStudyMinutes: 0,
	completedAssignments: 0,
	earlyAssignments: 0,
	paidDuesCount: 0,
	onTimeDuesCount: 0,
	recordedTxCount: 0,
	completedChecklistsBeforeH0: 0,
	completedQuestsCount: 0,
};

const BADGE_DECORATION_REWARDS: Record<string, string> = {
	'perancang-tugas': 'title-mentor',
	'pembawa-kabar': 'title-informer',
	'pengawal-disiplin': 'title-guardian',
};

/**
 * Derives cumulative `user_stats` counter deltas directly from a triggering event payload.
 * @param event Domain event that fired the gamification engine.
 */
export function computeStatsDelta(event: GamificationEvent): StatsDelta {
	switch (event.type) {
		case 'checkin.submitted':
			return {
				...(event.isLate ? {} : { onTimeCheckins: 1 }),
				...(event.freezeUsed ? { freezeUsedCount: 1 } : {}),
			};
		case 'journal.updated':
			return {
				...(event.deltaPoints !== 0
					? { totalJournalPoints: event.deltaPoints }
					: {}),
				...(event.deltaPerfectDay !== 0
					? { perfectJournalDays: event.deltaPerfectDay }
					: {}),
				...(event.deltaFullCoreDay !== 0
					? { fullCoreWorshipDays: event.deltaFullCoreDay }
					: {}),
				...(event.deltaExtraSunnah !== 0
					? { extraSunnahCount: event.deltaExtraSunnah }
					: {}),
				...(event.deltaVerifiedWorkout !== 0
					? { verifiedWorkouts: event.deltaVerifiedWorkout }
					: {}),
				...(event.deltaStudyMinutes !== 0
					? { totalStudyMinutes: event.deltaStudyMinutes }
					: {}),
			};
		case 'assignment.completed':
			return {
				completedAssignments: 1,
				...(event.isEarly ? { earlyAssignments: 1 } : {}),
			};
		case 'treasury.due_paid':
			return {
				paidDuesCount: 1,
				...(event.isOnTime ? { onTimeDuesCount: 1 } : {}),
			};
		case 'treasury.transaction_recorded':
			return { recordedTxCount: 1 };
		case 'announcement.todo_checked':
			return event.completedAllBeforeH0
				? { completedChecklistsBeforeH0: 1 }
				: {};
		case 'assignment.created':
		case 'announcement.created':
		case 'journal.recap.exported':
		case 'bazaar.order_recorded':
		case 'profile.updated':
		case 'quests.viewed':
			return {};
	}
}

/**
 * Applies a signed counter delta to a snapshot in memory, clamping every counter to `>= 0`.
 * @param current Base `user_stats` snapshot.
 * @param delta Partial signed counter increments/decrements.
 */
export function applyStatsDelta(
	current: StatsSnapshot,
	delta: StatsDelta,
): StatsSnapshot {
	return {
		onTimeCheckins: Math.max(
			0,
			current.onTimeCheckins + (delta.onTimeCheckins ?? 0),
		),
		freezeUsedCount: Math.max(
			0,
			current.freezeUsedCount + (delta.freezeUsedCount ?? 0),
		),
		totalJournalPoints: Math.max(
			0,
			current.totalJournalPoints + (delta.totalJournalPoints ?? 0),
		),
		perfectJournalDays: Math.max(
			0,
			current.perfectJournalDays + (delta.perfectJournalDays ?? 0),
		),
		fullCoreWorshipDays: Math.max(
			0,
			current.fullCoreWorshipDays + (delta.fullCoreWorshipDays ?? 0),
		),
		extraSunnahCount: Math.max(
			0,
			current.extraSunnahCount + (delta.extraSunnahCount ?? 0),
		),
		verifiedWorkouts: Math.max(
			0,
			current.verifiedWorkouts + (delta.verifiedWorkouts ?? 0),
		),
		totalStudyMinutes: Math.max(
			0,
			current.totalStudyMinutes + (delta.totalStudyMinutes ?? 0),
		),
		completedAssignments: Math.max(
			0,
			current.completedAssignments + (delta.completedAssignments ?? 0),
		),
		earlyAssignments: Math.max(
			0,
			current.earlyAssignments + (delta.earlyAssignments ?? 0),
		),
		paidDuesCount: Math.max(
			0,
			current.paidDuesCount + (delta.paidDuesCount ?? 0),
		),
		onTimeDuesCount: Math.max(
			0,
			current.onTimeDuesCount + (delta.onTimeDuesCount ?? 0),
		),
		recordedTxCount: Math.max(
			0,
			current.recordedTxCount + (delta.recordedTxCount ?? 0),
		),
		completedChecklistsBeforeH0: Math.max(
			0,
			current.completedChecklistsBeforeH0 +
				(delta.completedChecklistsBeforeH0 ?? 0),
		),
		completedQuestsCount: Math.max(
			0,
			current.completedQuestsCount + (delta.completedQuestsCount ?? 0),
		),
	};
}

/**
 * Returns true when a `GamificationPayload` carries zero XP, unlocks, or quest progress.
 * @param payload Evaluated gamification payload.
 */
export function isGamificationPayloadEmpty(payload: GamificationPayload) {
	return (
		payload.xpGained === 0 &&
		payload.quests.length === 0 &&
		payload.achievements.length === 0 &&
		payload.badges.length === 0 &&
		payload.decorations.length === 0
	);
}

/**
 * Atomically applies signed deltas to a user's `user_stats` row, clamping every counter at `0`.
 * Used by both the engine batch transaction and reversal paths (assignment undo, linked due delete).
 * @param userId Target user UUID.
 * @param delta Partial signed increments/decrements.
 * @param tx Optional Drizzle transaction handle.
 */
export async function adjustUserStats(
	userId: string,
	delta: StatsDelta,
	tx?: DbTransaction,
) {
	const hasAnyDelta = Object.values(delta).some(
		(value) => value !== undefined && value !== 0,
	);
	if (!hasAnyDelta) {
		return;
	}

	const executor = tx ?? db;
	const now = new Date();
	const initVal = (key: keyof StatsSnapshot) => Math.max(0, delta[key] ?? 0);

	await executor
		.insert(userStats)
		.values({
			userId,
			onTimeCheckins: initVal('onTimeCheckins'),
			freezeUsedCount: initVal('freezeUsedCount'),
			totalJournalPoints: initVal('totalJournalPoints'),
			perfectJournalDays: initVal('perfectJournalDays'),
			fullCoreWorshipDays: initVal('fullCoreWorshipDays'),
			extraSunnahCount: initVal('extraSunnahCount'),
			verifiedWorkouts: initVal('verifiedWorkouts'),
			totalStudyMinutes: initVal('totalStudyMinutes'),
			completedAssignments: initVal('completedAssignments'),
			earlyAssignments: initVal('earlyAssignments'),
			paidDuesCount: initVal('paidDuesCount'),
			onTimeDuesCount: initVal('onTimeDuesCount'),
			recordedTxCount: initVal('recordedTxCount'),
			completedChecklistsBeforeH0: initVal('completedChecklistsBeforeH0'),
			completedQuestsCount: initVal('completedQuestsCount'),
			updatedAt: now,
		})
		.onConflictDoUpdate({
			target: userStats.userId,
			set: {
				...(delta.onTimeCheckins
					? {
							onTimeCheckins: sql`GREATEST(0, ${userStats.onTimeCheckins} + ${delta.onTimeCheckins})`,
						}
					: {}),
				...(delta.freezeUsedCount
					? {
							freezeUsedCount: sql`GREATEST(0, ${userStats.freezeUsedCount} + ${delta.freezeUsedCount})`,
						}
					: {}),
				...(delta.totalJournalPoints
					? {
							totalJournalPoints: sql`GREATEST(0, ${userStats.totalJournalPoints} + ${delta.totalJournalPoints})`,
						}
					: {}),
				...(delta.perfectJournalDays
					? {
							perfectJournalDays: sql`GREATEST(0, ${userStats.perfectJournalDays} + ${delta.perfectJournalDays})`,
						}
					: {}),
				...(delta.fullCoreWorshipDays
					? {
							fullCoreWorshipDays: sql`GREATEST(0, ${userStats.fullCoreWorshipDays} + ${delta.fullCoreWorshipDays})`,
						}
					: {}),
				...(delta.extraSunnahCount
					? {
							extraSunnahCount: sql`GREATEST(0, ${userStats.extraSunnahCount} + ${delta.extraSunnahCount})`,
						}
					: {}),
				...(delta.verifiedWorkouts
					? {
							verifiedWorkouts: sql`GREATEST(0, ${userStats.verifiedWorkouts} + ${delta.verifiedWorkouts})`,
						}
					: {}),
				...(delta.totalStudyMinutes
					? {
							totalStudyMinutes: sql`GREATEST(0, ${userStats.totalStudyMinutes} + ${delta.totalStudyMinutes})`,
						}
					: {}),
				...(delta.completedAssignments
					? {
							completedAssignments: sql`GREATEST(0, ${userStats.completedAssignments} + ${delta.completedAssignments})`,
						}
					: {}),
				...(delta.earlyAssignments
					? {
							earlyAssignments: sql`GREATEST(0, ${userStats.earlyAssignments} + ${delta.earlyAssignments})`,
						}
					: {}),
				...(delta.paidDuesCount
					? {
							paidDuesCount: sql`GREATEST(0, ${userStats.paidDuesCount} + ${delta.paidDuesCount})`,
						}
					: {}),
				...(delta.onTimeDuesCount
					? {
							onTimeDuesCount: sql`GREATEST(0, ${userStats.onTimeDuesCount} + ${delta.onTimeDuesCount})`,
						}
					: {}),
				...(delta.recordedTxCount
					? {
							recordedTxCount: sql`GREATEST(0, ${userStats.recordedTxCount} + ${delta.recordedTxCount})`,
						}
					: {}),
				...(delta.completedChecklistsBeforeH0
					? {
							completedChecklistsBeforeH0: sql`GREATEST(0, ${userStats.completedChecklistsBeforeH0} + ${delta.completedChecklistsBeforeH0})`,
						}
					: {}),
				...(delta.completedQuestsCount
					? {
							completedQuestsCount: sql`GREATEST(0, ${userStats.completedQuestsCount} + ${delta.completedQuestsCount})`,
						}
					: {}),
				updatedAt: now,
			},
		});
}

/**
 * Loads core user state plus only the domain tables required by `event.type`.
 * Never called from inside catalog rule functions.
 * @param event Triggering domain event.
 */
async function loadEvalContext(
	event: GamificationEvent,
): Promise<EvalContext | null> {
	const today = toWibDateString(event.now);
	const yesterday = shiftDateString(today, -1);
	const sevenDaysAgo = shiftDateString(today, -6);
	const dayOfWeek = getWibDayOfWeek(today);
	const currentWeek = getIsoWeek(today);

	const needsCheckins =
		event.type === 'checkin.submitted' || event.type === 'quests.viewed';
	const needsJournals =
		event.type === 'journal.updated' || event.type === 'quests.viewed';
	const needsQuestsOverview = event.type === 'quests.viewed';

	const [
		userRow,
		statsRow,
		existingBadges,
		existingAchievements,
		existingDecorations,
		existingQuests,
		recentCheckins,
		recentJournals,
		journalEventMultiplier,
		classWeekJournals,
		openAssignments,
		doneSubmissionIdsRows,
		currentDueRows,
		activeTodoRows,
		treasurySettingsRows,
		treasuryOverrideRows,
	] = await Promise.all([
		db.query.users.findFirst({
			where: { id: event.userId },
			columns: {
				id: true,
				avatarUrl: true,
				bio: true,
				profileColor: true,
				streakCount: true,
			},
		}),
		db.query.userStats.findFirst({
			where: { userId: event.userId },
		}),
		db
			.select({
				badgeSlug: userBadges.badgeSlug,
				periodMonth: userBadges.periodMonth,
			})
			.from(userBadges)
			.where(eq(userBadges.userId, event.userId)),
		db
			.select({
				achievementSlug: userAchievements.achievementSlug,
				progress: userAchievements.progress,
				unlockedAt: userAchievements.unlockedAt,
			})
			.from(userAchievements)
			.where(eq(userAchievements.userId, event.userId)),
		db
			.select({
				decorationSlug: userDecorations.decorationSlug,
				isEquipped: userDecorations.isEquipped,
			})
			.from(userDecorations)
			.where(eq(userDecorations.userId, event.userId)),
		db.query.userQuests.findMany({
			where: { userId: event.userId },
		}),
		needsCheckins
			? db.query.checkins.findMany({
					where: { userId: event.userId },
					orderBy: { date: 'desc' },
					limit: 7,
				})
			: Promise.resolve([]),
		needsJournals
			? db.query.journals.findMany({
					where: {
						userId: event.userId,
						type: 'habit',
						date: { gte: sevenDaysAgo },
					},
					with: {
						worshipEntries: {
							columns: { isCore: true, completed: true },
						},
						exerciseEntry: {
							columns: {
								performed: true,
								durationMinutes: true,
								skipReason: true,
							},
						},
						studyEntry: {
							columns: { performed: true, skipReason: true },
						},
					},
					orderBy: { date: 'desc' },
				})
			: Promise.resolve([]),
		needsJournals
			? getActiveMultiplier('journal', event.now)
			: Promise.resolve(1),
		needsJournals
			? db
					.select({
						userId: journals.userId,
						totalPoints: journals.totalPoints,
					})
					.from(journals)
					.where(
						and(eq(journals.type, 'habit'), gte(journals.date, sevenDaysAgo)),
					)
			: Promise.resolve([]),
		needsQuestsOverview
			? db.query.assignments.findMany({
					where: { deadline: { gte: event.now } },
					columns: { id: true, deadline: true, createdAt: true },
				})
			: Promise.resolve([]),
		needsQuestsOverview
			? db
					.select({ assignmentId: assignmentSubmissions.assignmentId })
					.from(assignmentSubmissions)
					.where(
						and(
							eq(assignmentSubmissions.userId, event.userId),
							eq(assignmentSubmissions.status, 'done'),
						),
					)
			: Promise.resolve([]),
		needsQuestsOverview
			? db.query.treasuryDues.findMany({
					where: {
						userId: event.userId,
						periodYear: currentWeek.year,
						periodWeek: currentWeek.week,
						status: 'paid',
					},
					columns: { id: true },
					limit: 1,
				})
			: Promise.resolve([]),
		needsQuestsOverview
			? db.select({ id: announcementTodos.id }).from(announcementTodos).limit(1)
			: Promise.resolve([]),
		needsQuestsOverview
			? db
					.select({ kasDay: treasurySettings.kasDay })
					.from(treasurySettings)
					.where(eq(treasurySettings.id, 1))
					.limit(1)
			: Promise.resolve([]),
		needsQuestsOverview
			? db
					.select({ kasDate: treasuryWeekOverrides.kasDate })
					.from(treasuryWeekOverrides)
					.where(
						and(
							eq(treasuryWeekOverrides.periodYear, currentWeek.year),
							eq(treasuryWeekOverrides.periodWeek, currentWeek.week),
						),
					)
					.limit(1)
			: Promise.resolve([]),
	]);

	if (!userRow) {
		return null;
	}

	const stats: StatsSnapshot = statsRow
		? {
				onTimeCheckins: statsRow.onTimeCheckins,
				freezeUsedCount: statsRow.freezeUsedCount,
				totalJournalPoints: statsRow.totalJournalPoints,
				perfectJournalDays: statsRow.perfectJournalDays,
				fullCoreWorshipDays: statsRow.fullCoreWorshipDays,
				extraSunnahCount: statsRow.extraSunnahCount,
				verifiedWorkouts: statsRow.verifiedWorkouts,
				totalStudyMinutes: statsRow.totalStudyMinutes,
				completedAssignments: statsRow.completedAssignments,
				earlyAssignments: statsRow.earlyAssignments,
				paidDuesCount: statsRow.paidDuesCount,
				onTimeDuesCount: statsRow.onTimeDuesCount,
				recordedTxCount: statsRow.recordedTxCount,
				completedChecklistsBeforeH0: statsRow.completedChecklistsBeforeH0,
				completedQuestsCount: statsRow.completedQuestsCount,
			}
		: { ...ZERO_STATS };

	const ownedPermanentBadges = new Set(
		existingBadges
			.filter((row) => row.periodMonth === null)
			.map((row) => row.badgeSlug),
	);
	const achievementMap = new Map(
		existingAchievements.map((row) => [
			row.achievementSlug,
			{ progress: row.progress, unlockedAt: row.unlockedAt },
		]),
	);
	const ownedDecorations = new Set(
		existingDecorations.map((row) => row.decorationSlug),
	);
	const equippedCount = existingDecorations.filter(
		(row) => row.isEquipped,
	).length;

	const totalClassStudents = new Set(classWeekJournals.map((j) => j.userId))
		.size;
	const classWeekAvgPoints =
		totalClassStudents > 0
			? classWeekJournals.reduce((sum, j) => sum + j.totalPoints, 0) /
				totalClassStudents
			: 0;

	const doneSubmissionIds = new Set(
		doneSubmissionIdsRows.map((row) => row.assignmentId),
	);
	const nowMs = event.now.getTime();
	const hasDueWithin24h = openAssignments.some(
		(a) =>
			!doneSubmissionIds.has(a.id) &&
			a.deadline !== null &&
			a.deadline.getTime() - nowMs <= 24 * 60 * 60 * 1000,
	);
	const hasRecentAssignment = openAssignments.some(
		(a) =>
			!doneSubmissionIds.has(a.id) &&
			nowMs - a.createdAt.getTime() <= 48 * 60 * 60 * 1000,
	);
	const yesterdayCheckinIsLate = Boolean(
		recentCheckins.find((c) => c.date === yesterday)?.isLate,
	);
	const kasDay = treasurySettingsRows[0]?.kasDay ?? TREASURY_DEFAULT_KAS_DAY;
	const effectiveKasDate =
		treasuryOverrideRows[0]?.kasDate ??
		getDateForDayInIsoWeek(currentWeek.year, currentWeek.week, kasDay);
	const dueDeadlineDate = getDueDeadlineDate(
		currentWeek.year,
		currentWeek.week,
		effectiveKasDate,
	);

	return {
		user: {
			...userRow,
			streakCount:
				event.type === 'checkin.submitted'
					? event.streakCount
					: userRow.streakCount,
		},
		stats,
		ownedPermanentBadges,
		totalBadgeCount:
			existingBadges.filter((b) => b.periodMonth !== null).length +
			ownedPermanentBadges.size,
		existingAchievements: achievementMap,
		ownedDecorations,
		equippedCount,
		existingQuests,
		today,
		yesterday,
		dayOfWeek,
		recentCheckins,
		recentJournals,
		journalEventMultiplier,
		classWeekAvgPoints,
		hasDueWithin24h,
		hasRecentAssignment,
		currentDuePaid: currentDueRows.length > 0,
		effectiveKasDate,
		dueDeadlineDate,
		hasActiveAnnouncementTodos: activeTodoRows.length > 0,
		yesterdayCheckinIsLate,
	};
}

/**
 * Evaluates subscribed badges, quests, achievements, and decorations for a single
 * domain event, then flushes all DB writes inside one atomic batch transaction.
 * Never throws so parent mutations remain safe. Returns `undefined` when nothing changed.
 * @param event Domain event payload carrying pre-computed deltas and metadata.
 */
export async function evaluateGamification(
	event: GamificationEvent,
): Promise<GamificationPayload | undefined> {
	try {
		const statsDelta = computeStatsDelta(event);
		const ctx = await loadEvalContext(event);
		if (!ctx) {
			return undefined;
		}

		const nextStats = applyStatsDelta(ctx.stats, statsDelta);

		// -- 1. Pure badge checks ------------
		const candidateBadges: BadgeDef[] = [];
		for (const def of badgesByTrigger.get(event.type) ?? []) {
			if (ctx.ownedPermanentBadges.has(def.slug)) continue;
			if (def.check(event, ctx, nextStats)) {
				candidateBadges.push(def);
			}
		}

		const projectedBadgeTotal = ctx.totalBadgeCount + candidateBadges.length;
		if (
			candidateBadges.length > 0 &&
			collectorBadge &&
			!ctx.ownedPermanentBadges.has(collectorBadge.slug) &&
			projectedBadgeTotal >= 10
		) {
			candidateBadges.push(collectorBadge);
		}

		// -- 2. Pure quest checks ------------
		const expiredQuestIds = ctx.existingQuests
			.filter((q) => q.status === 'active' && q.expiresAt <= event.now)
			.map((q) => q.id);

		const questMap = new Map(
			ctx.existingQuests
				.filter(
					(q) =>
						q.assignedDate === ctx.today ||
						(q.status === 'active' && q.expiresAt > event.now),
				)
				.map((q) => [q.questSlug, q]),
		);

		const questsToAssign: Array<{
			def: QuestDef;
			initialProgress: number;
			expiresAt: Date;
		}> = [];
		const questsToProgress: Array<{
			def: QuestDef;
			id: string;
			nextProgress: number;
		}> = [];
		const questsToComplete: Array<{
			def: QuestDef;
			id: string | null;
			expiresAt: Date;
		}> = [];

		for (const def of questsByTrigger.get(event.type) ?? []) {
			const existing = questMap.get(def.slug);
			const clamped = Math.min(
				def.target,
				Math.max(0, def.progress(event, ctx, nextStats)),
			);
			const expiresAt =
				def.kind === 'daily'
					? new Date(`${shiftDateString(ctx.today, 1)}T03:00:00.000+07:00`)
					: new Date(`${shiftDateString(ctx.today, 7)}T23:59:59.999+07:00`);

			if (!existing) {
				if (!def.shouldAssign(event, ctx, nextStats)) continue;
				if (clamped >= def.target) {
					questsToComplete.push({ def, id: null, expiresAt });
				} else {
					questsToAssign.push({ def, initialProgress: clamped, expiresAt });
				}
				continue;
			}

			if (existing.status !== 'active') continue;

			if (clamped >= def.target) {
				questsToComplete.push({ def, id: existing.id, expiresAt });
			} else if (clamped > existing.progress) {
				questsToProgress.push({ def, id: existing.id, nextProgress: clamped });
			}
		}

		const finalStats = applyStatsDelta(nextStats, {
			completedQuestsCount: questsToComplete.length,
		});

		// -- 3. Pure achievement checks ------
		const subscribedAchievements: AchievementDef[] = [
			...(achievementsByTrigger.get(event.type) ?? []),
			...(questsToComplete.length > 0 ? pemburuMisiAchievements : []),
		];
		const seenAchSlugs = new Set<string>();
		const achievementsToUnlock: Array<{
			def: AchievementDef;
			hasRow: boolean;
		}> = [];
		const achievementsToUpdate: Array<{
			def: AchievementDef;
			nextProgress: number;
			hasRow: boolean;
		}> = [];

		for (const def of subscribedAchievements) {
			if (seenAchSlugs.has(def.slug)) continue;
			seenAchSlugs.add(def.slug);

			const existing = ctx.existingAchievements.get(def.slug);
			if (existing?.unlockedAt) continue;

			const clamped = Math.min(
				def.target,
				Math.max(0, def.progress(ctx, finalStats)),
			);
			if (clamped >= def.target) {
				achievementsToUnlock.push({ def, hasRow: Boolean(existing) });
			} else if (clamped !== (existing?.progress ?? 0)) {
				achievementsToUpdate.push({
					def,
					nextProgress: clamped,
					hasRow: Boolean(existing),
				});
			}
		}

		const hasStatsDelta = Object.values(statsDelta).some(
			(v) => v !== undefined && v !== 0,
		);
		const hasDbWork =
			hasStatsDelta ||
			expiredQuestIds.length > 0 ||
			candidateBadges.length > 0 ||
			questsToAssign.length > 0 ||
			questsToProgress.length > 0 ||
			questsToComplete.length > 0 ||
			achievementsToUnlock.length > 0 ||
			achievementsToUpdate.length > 0;

		if (!hasDbWork) {
			return undefined;
		}

		// -- 4. Single atomic batch tx -------
		const payload = await db.transaction(async (tx) => {
			const result: GamificationPayload = {
				xpGained: 0,
				quests: [],
				achievements: [],
				badges: [],
				decorations: [],
			};
			const xpEntries: Array<{
				sourceType: string;
				sourceId: string;
				amount: number;
				description: string;
			}> = [];
			let actualCompletedQuests = 0;

			if (expiredQuestIds.length > 0) {
				await tx
					.update(userQuests)
					.set({ status: 'expired' })
					.where(
						and(
							inArray(userQuests.id, expiredQuestIds),
							eq(userQuests.status, 'active'),
						),
					);
			}

			for (const def of candidateBadges) {
				const [inserted] = await tx
					.insert(userBadges)
					.values({
						userId: event.userId,
						badgeSlug: def.slug,
						periodMonth: null,
						awardedAt: event.now,
						seenAt: event.now,
					})
					.onConflictDoNothing()
					.returning({ badgeSlug: userBadges.badgeSlug });
				if (inserted) {
					result.badges.push({
						slug: def.slug,
						name: def.name,
						description: def.description,
						periodMonth: null,
					});

					const rewardDecorationSlug = BADGE_DECORATION_REWARDS[def.slug];
					if (
						rewardDecorationSlug &&
						!ctx.ownedDecorations.has(rewardDecorationSlug)
					) {
						const decMeta = decorationBySlug.get(rewardDecorationSlug);
						if (decMeta) {
							const [decInserted] = await tx
								.insert(userDecorations)
								.values({
									userId: event.userId,
									decorationSlug: decMeta.slug,
									decorationType: decMeta.type,
									isEquipped: false,
									unlockedAt: event.now,
									seenAt: event.now,
								})
								.onConflictDoNothing()
								.returning({ id: userDecorations.id });
							if (decInserted) {
								ctx.ownedDecorations.add(decMeta.slug);
								result.decorations.push({
									slug: decMeta.slug,
									name: decMeta.name,
									type: decMeta.type,
								});
							}
						}
					}
				}
			}

			for (const item of questsToAssign) {
				const [inserted] = await tx
					.insert(userQuests)
					.values({
						userId: event.userId,
						questSlug: item.def.slug,
						assignedDate: ctx.today,
						expiresAt: item.expiresAt,
						progress: item.initialProgress,
						status: 'active',
					})
					.onConflictDoNothing()
					.returning({ id: userQuests.id });
				if (inserted && item.initialProgress > 0) {
					result.quests.push({
						slug: item.def.slug,
						name: item.def.name,
						description: item.def.description,
						kind: item.def.kind,
						progress: item.initialProgress,
						target: item.def.target,
						completed: false,
						rewardXp: item.def.xpReward,
					});
				}
			}

			for (const item of questsToProgress) {
				const [updated] = await tx
					.update(userQuests)
					.set({ progress: item.nextProgress })
					.where(
						and(eq(userQuests.id, item.id), eq(userQuests.status, 'active')),
					)
					.returning({ id: userQuests.id });
				if (updated) {
					result.quests.push({
						slug: item.def.slug,
						name: item.def.name,
						description: item.def.description,
						kind: item.def.kind,
						progress: item.nextProgress,
						target: item.def.target,
						completed: false,
						rewardXp: item.def.xpReward,
					});
				}
			}

			for (const item of questsToComplete) {
				let claimedId: string | undefined;
				if (item.id) {
					const [claimed] = await tx
						.update(userQuests)
						.set({
							progress: item.def.target,
							status: 'completed',
							completedAt: event.now,
						})
						.where(
							and(eq(userQuests.id, item.id), eq(userQuests.status, 'active')),
						)
						.returning({ id: userQuests.id });
					claimedId = claimed?.id;
				} else {
					const [inserted] = await tx
						.insert(userQuests)
						.values({
							userId: event.userId,
							questSlug: item.def.slug,
							assignedDate: ctx.today,
							expiresAt: item.expiresAt,
							progress: item.def.target,
							status: 'completed',
							completedAt: event.now,
						})
						.onConflictDoNothing()
						.returning({ id: userQuests.id });
					claimedId = inserted?.id;
				}

				if (claimedId) {
					actualCompletedQuests += 1;
					result.xpGained += item.def.xpReward;
					xpEntries.push({
						sourceType: 'quest',
						sourceId: claimedId,
						amount: item.def.xpReward,
						description: `Completed quest: ${item.def.name}`,
					});
					result.quests.push({
						slug: item.def.slug,
						name: item.def.name,
						description: item.def.description,
						kind: item.def.kind,
						progress: item.def.target,
						target: item.def.target,
						completed: true,
						rewardXp: item.def.xpReward,
					});
				}
			}

			for (const item of achievementsToUpdate) {
				if (item.hasRow) {
					await tx
						.update(userAchievements)
						.set({ progress: item.nextProgress })
						.where(
							and(
								eq(userAchievements.userId, event.userId),
								eq(userAchievements.achievementSlug, item.def.slug),
								isNull(userAchievements.unlockedAt),
							),
						);
				} else {
					await tx
						.insert(userAchievements)
						.values({
							userId: event.userId,
							achievementSlug: item.def.slug,
							progress: item.nextProgress,
							unlockedAt: null,
						})
						.onConflictDoNothing();
				}
			}

			for (const item of achievementsToUnlock) {
				let claimedId: string | undefined;
				if (item.hasRow) {
					const [claimed] = await tx
						.update(userAchievements)
						.set({
							progress: item.def.target,
							unlockedAt: event.now,
							seenAt: event.now,
						})
						.where(
							and(
								eq(userAchievements.userId, event.userId),
								eq(userAchievements.achievementSlug, item.def.slug),
								isNull(userAchievements.unlockedAt),
							),
						)
						.returning({ id: userAchievements.id });
					claimedId = claimed?.id;
				} else {
					const [inserted] = await tx
						.insert(userAchievements)
						.values({
							userId: event.userId,
							achievementSlug: item.def.slug,
							progress: item.def.target,
							unlockedAt: event.now,
							seenAt: event.now,
						})
						.onConflictDoNothing()
						.returning({ id: userAchievements.id });
					claimedId = inserted?.id;
				}

				if (!claimedId) continue;

				result.xpGained += item.def.xpReward;
				xpEntries.push({
					sourceType: 'achievement',
					sourceId: claimedId,
					amount: item.def.xpReward,
					description: `Unlocked achievement: ${item.def.name}`,
				});
				result.achievements.push({
					slug: item.def.slug,
					name: item.def.name,
					description: item.def.description,
					tier: item.def.tier,
					rewardXp: item.def.xpReward,
					decorationSlug: item.def.decorationSlug,
				});

				if (
					item.def.decorationSlug &&
					!ctx.ownedDecorations.has(item.def.decorationSlug)
				) {
					const decMeta = decorationBySlug.get(item.def.decorationSlug);
					if (decMeta) {
						const [decInserted] = await tx
							.insert(userDecorations)
							.values({
								userId: event.userId,
								decorationSlug: decMeta.slug,
								decorationType: decMeta.type,
								isEquipped: false,
								unlockedAt: event.now,
								seenAt: event.now,
							})
							.onConflictDoNothing()
							.returning({ id: userDecorations.id });
						if (decInserted) {
							ctx.ownedDecorations.add(decMeta.slug);
							result.decorations.push({
								slug: decMeta.slug,
								name: decMeta.name,
								type: decMeta.type,
							});
						}
					}
				}
			}

			await adjustUserStats(
				event.userId,
				{
					...statsDelta,
					...(actualCompletedQuests > 0
						? { completedQuestsCount: actualCompletedQuests }
						: {}),
				},
				tx,
			);

			if (xpEntries.length > 0) {
				await tx.insert(xpLogs).values(
					xpEntries.map((entry) => ({
						userId: event.userId,
						sourceType: entry.sourceType,
						sourceId: entry.sourceId,
						amount: entry.amount,
						description: entry.description,
					})),
				);
			}

			if (result.xpGained > 0) {
				await tx
					.update(users)
					.set({
						xp: sql`${users.xp} + ${result.xpGained}`,
						updatedAt: event.now,
					})
					.where(eq(users.id, event.userId));
			}

			return result;
		});

		return isGamificationPayloadEmpty(payload) ? undefined : payload;
	} catch (error) {
		console.error('[gamification] evaluation failed:', error);
		return undefined;
	}
}

/**
 * Computes live standings for all active students in a WIB month and leaderboard category.
 * @param periodMonth Target month in `YYYY-MM` format.
 * @param category Leaderboard category (`xp`, `assignments`, `journal`, or `streaks`).
 */
export async function computeLeaderboard(
	periodMonth: string,
	category: LeaderboardCategory,
) {
	const bounds = getWibMonthUtcBounds(periodMonth);
	const students = await db
		.select({
			id: users.id,
			username: users.username,
			displayName: users.displayName,
			nis: users.nis,
			avatarUrl: users.avatarUrl,
			streakCount: users.streakCount,
			streakUpdatedAt: users.streakUpdatedAt,
			createdAt: users.createdAt,
		})
		.from(users)
		.where(and(eq(users.role, 'student'), isNull(users.deletedAt)));

	if (students.length === 0) {
		return [];
	}

	const studentIds = students.map((s) => s.id);
	const scoreMap = new Map<string, { score: number; tieBreakerTs: Date }>();

	if (category === 'xp') {
		const logs = await db
			.select({
				userId: xpLogs.userId,
				amount: xpLogs.amount,
				createdAt: xpLogs.createdAt,
			})
			.from(xpLogs)
			.where(
				and(
					inArray(xpLogs.userId, studentIds),
					gte(xpLogs.createdAt, bounds.startUtc),
					lte(xpLogs.createdAt, bounds.endUtc),
				),
			);
		for (const log of logs) {
			const cur = scoreMap.get(log.userId) ?? {
				score: 0,
				tieBreakerTs: log.createdAt,
			};
			cur.score += log.amount;
			if (log.createdAt < cur.tieBreakerTs) {
				cur.tieBreakerTs = log.createdAt;
			}
			scoreMap.set(log.userId, cur);
		}
	} else if (category === 'assignments') {
		const subs = await db
			.select({
				userId: assignmentSubmissions.userId,
				completedAt: assignmentSubmissions.completedAt,
				xpEarned: assignmentSubmissions.xpEarned,
			})
			.from(assignmentSubmissions)
			.where(
				and(
					inArray(assignmentSubmissions.userId, studentIds),
					eq(assignmentSubmissions.status, 'done'),
					gte(assignmentSubmissions.completedAt, bounds.startUtc),
					lte(assignmentSubmissions.completedAt, bounds.endUtc),
				),
			);
		for (const sub of subs) {
			const ts = sub.completedAt ?? bounds.endUtc;
			const cur = scoreMap.get(sub.userId) ?? {
				score: 0,
				tieBreakerTs: ts,
			};
			cur.score += sub.xpEarned > 0 ? sub.xpEarned : 1;
			if (ts < cur.tieBreakerTs) {
				cur.tieBreakerTs = ts;
			}
			scoreMap.set(sub.userId, cur);
		}
	} else if (category === 'journal') {
		const rows = await db
			.select({
				userId: journals.userId,
				totalPoints: journals.totalPoints,
				updatedAt: journals.updatedAt,
			})
			.from(journals)
			.where(
				and(
					inArray(journals.userId, studentIds),
					eq(journals.type, 'habit'),
					gte(journals.date, bounds.startDate),
					lte(journals.date, bounds.endDate),
				),
			);
		for (const row of rows) {
			const cur = scoreMap.get(row.userId) ?? {
				score: 0,
				tieBreakerTs: row.updatedAt,
			};
			cur.score += row.totalPoints;
			if (row.updatedAt < cur.tieBreakerTs) {
				cur.tieBreakerTs = row.updatedAt;
			}
			scoreMap.set(row.userId, cur);
		}
	} else {
		for (const student of students) {
			scoreMap.set(student.id, {
				score: student.streakCount,
				tieBreakerTs: student.streakUpdatedAt ?? student.createdAt,
			});
		}
	}

	return sortLeaderboardEntries(
		students.map((student) => {
			const entry = scoreMap.get(student.id);
			return {
				userId: student.id,
				username: student.username,
				displayName: student.displayName,
				nis: student.nis,
				avatarUrl: student.avatarUrl,
				score: entry?.score ?? 0,
				tieBreakerTs: entry?.tieBreakerTs ?? student.createdAt,
			};
		}),
	);
}

/**
 * Archives the previous WIB month's leaderboards, awards monthly badges (`wong-jago`
 * and `pemalas`) with `seenAt: null`, persists inbox notifications + sends pushes,
 * and refills `streak_freezes` to at least `STREAK_FREEZE_MONTHLY_REFILL`.
 * @param now Reference timestamp (defaults to current time).
 */
export async function archivePreviousMonthLeaderboards(now = new Date()) {
	const periodMonth = getPreviousWibMonth(now);
	let snapshotRowsInserted = 0;
	const newlyAwardedBadges: Array<{
		userId: string;
		badgeSlug: string;
		badgeName: string;
		description: string;
		periodMonth: string;
	}> = [];

	for (const category of LEADERBOARD_CATEGORIES) {
		const standings = await computeLeaderboard(periodMonth, category);
		if (standings.length > 0) {
			const inserted = await db
				.insert(leaderboardSnapshots)
				.values(
					standings.map((row) => ({
						periodMonth,
						category,
						userId: row.userId,
						score: row.score,
						tieBreakerTs: row.tieBreakerTs,
						rank: row.rank,
						createdAt: now,
					})),
				)
				.onConflictDoNothing()
				.returning({ id: leaderboardSnapshots.id });
			snapshotRowsInserted += inserted.length;
		}

		if (category === 'xp') {
			const winner = standings[0];
			if (winner && winner.score > 0) {
				const [inserted] = await db
					.insert(userBadges)
					.values({
						userId: winner.userId,
						badgeSlug: 'wong-jago',
						periodMonth,
						awardedAt: now,
						seenAt: null,
					})
					.onConflictDoNothing()
					.returning({ userId: userBadges.userId });
				if (inserted) {
					const meta = badgeBySlug.get('wong-jago');
					newlyAwardedBadges.push({
						userId: inserted.userId,
						badgeSlug: 'wong-jago',
						badgeName: meta?.name ?? 'Wong Jago',
						description:
							meta?.description ??
							'Finish Rank #1 on the monthly XP Leaderboard.',
						periodMonth,
					});
				}
			}
		}

		if (category === 'journal') {
			const zeroJournalUsers = standings.filter((row) => row.score === 0);
			if (zeroJournalUsers.length > 0) {
				const inserted = await db
					.insert(userBadges)
					.values(
						zeroJournalUsers.map((row) => ({
							userId: row.userId,
							badgeSlug: 'pemalas',
							periodMonth,
							awardedAt: now,
							seenAt: null,
						})),
					)
					.onConflictDoNothing()
					.returning({ userId: userBadges.userId });
				const meta = badgeBySlug.get('pemalas');
				for (const row of inserted) {
					newlyAwardedBadges.push({
						userId: row.userId,
						badgeSlug: 'pemalas',
						badgeName: meta?.name ?? 'Pemalas',
						description:
							meta?.description ??
							'Log zero journal points across an entire calendar month.',
						periodMonth,
					});
				}
			}
		}
	}

	const refilled = await db
		.update(users)
		.set({
			streakFreezes: sql`GREATEST(${users.streakFreezes}, ${STREAK_FREEZE_MONTHLY_REFILL})`,
			updatedAt: now,
		})
		.where(
			and(
				isNull(users.deletedAt),
				sql`${users.streakFreezes} < ${STREAK_FREEZE_MONTHLY_REFILL}`,
			),
		)
		.returning({ id: users.id });

	if (newlyAwardedBadges.length > 0) {
		await Notifications.createAndPushBadgeAwards(newlyAwardedBadges);
	}

	return {
		periodMonth,
		snapshotRowsInserted,
		freezesRefilledCount: refilled.length,
		awardedBadgesCount: newlyAwardedBadges.length,
	};
}

type LeaderboardCategory = (typeof LEADERBOARD_CATEGORIES)[number];
type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
