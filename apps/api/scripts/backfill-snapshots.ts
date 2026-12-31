import { and, asc, eq, isNull, lte, sql } from 'drizzle-orm';
import {
	CHECKIN_WINDOWS,
	LEADERBOARD_CATEGORIES,
	STREAK_FREEZE_MONTHLY_REFILL,
} from '#lib/constants';
import { db } from '#lib/db/index';
import { users } from '#lib/db/schema/auth';
import { checkins } from '#lib/db/schema/checkins';
import { leaderboardSnapshots } from '#lib/db/schema/gamification';
import { computeLeaderboard } from '#lib/gamification/engine';
import {
	computeStreakUpdate,
	evaluateDailyStreakSettlement,
} from '#lib/utils/checkins';
import { sortLeaderboardEntries } from '#lib/utils/gamification';

const DEFAULT_MONTHS = ['2026-08', '2026-09', '2026-10', '2026-11'];

const monthsArg = process.argv.find((arg) => arg.startsWith('--months='));
const MONTHS = monthsArg
	? monthsArg
			.slice('--months='.length)
			.split(',')
			.map((m) => m.trim())
			.filter(Boolean)
	: DEFAULT_MONTHS;

const DRY_RUN = process.argv.includes('--dry-run');

function getLastDayOfMonth(periodMonth: string) {
	const [year, month] = periodMonth.split('-').map(Number);
	const lastDay = new Date(Date.UTC(year ?? 2026, month ?? 1, 0)).getUTCDate();
	return `${periodMonth}-${String(lastDay).padStart(2, '0')}`;
}

function getNextMonthStart(periodMonth: string) {
	const [year, month] = periodMonth.split('-').map(Number);
	const d = new Date(Date.UTC(year ?? 2026, month ?? 1, 1));
	return d.toISOString().slice(0, 10);
}

/**
 * Replays each student's check-ins up to the end of `periodMonth`, applying monthly
 * streak-freeze refills and month-end missed-day settlement.
 */
async function computeHistoricalStreaks(periodMonth: string) {
	const monthEnd = getLastDayOfMonth(periodMonth);
	const nextDay = getNextMonthStart(periodMonth);

	const students = await db
		.select({
			id: users.id,
			username: users.username,
			displayName: users.displayName,
			nis: users.nis,
			avatarUrl: users.avatarUrl,
			createdAt: users.createdAt,
		})
		.from(users)
		.where(and(eq(users.role, 'student'), isNull(users.deletedAt)));

	const allCheckins = await db
		.select({
			userId: checkins.userId,
			date: checkins.date,
			mode: checkins.mode,
			checkedInAt: checkins.checkedInAt,
			isLate: checkins.isLate,
		})
		.from(checkins)
		.where(lte(checkins.date, monthEnd))
		.orderBy(asc(checkins.userId), asc(checkins.date));

	const byUser = new Map<string, typeof allCheckins>();
	for (const row of allCheckins) {
		const list = byUser.get(row.userId) ?? [];
		list.push(row);
		byUser.set(row.userId, list);
	}

	return sortLeaderboardEntries(
		students.map((student) => {
			const rows = byUser.get(student.id) ?? [];
			let currentStreak = 0;
			let streakFreezes = STREAK_FREEZE_MONTHLY_REFILL;
			let streakUpdatedAt: Date | null = null;
			let lastCheckin: { date: string; isLate: boolean } | null = null;
			let lastMonth = '';

			for (const row of rows) {
				const rowMonth = row.date.slice(0, 7);
				if (lastMonth && rowMonth !== lastMonth) {
					streakFreezes = Math.max(streakFreezes, STREAK_FREEZE_MONTHLY_REFILL);
				}
				lastMonth = rowMonth;

				const cutoffMinute =
					row.mode === 'early_wake'
						? CHECKIN_WINDOWS.early_wake.cutoffMinute
						: CHECKIN_WINDOWS.attendance.cutoffMinute;
				const update = computeStreakUpdate({
					today: row.date,
					isLate: row.isLate,
					cutoffMinute,
					currentStreak,
					streakFreezes,
					streakUpdatedAt,
					lastCheckin,
				});

				currentStreak = update.newStreak;
				streakFreezes = Math.max(0, streakFreezes - update.freezesConsumed);
				streakUpdatedAt = row.checkedInAt;
				lastCheckin = { date: row.date, isLate: row.isLate };
			}

			// Settle any missed days between last check-in and the end of `periodMonth`.
			if (currentStreak > 0 && lastCheckin) {
				const settlement = evaluateDailyStreakSettlement({
					today: nextDay,
					cutoffMinute: CHECKIN_WINDOWS.attendance.cutoffMinute,
					nowIsPastCutoff: false,
					currentStreak,
					streakFreezes,
					streakUpdatedAt,
					hasTodayCheckin: false,
					lastCheckin,
				});
				if (settlement.changed) {
					currentStreak = settlement.newStreak;
				}
			}

			return {
				userId: student.id,
				username: student.username,
				displayName: student.displayName,
				nis: student.nis,
				avatarUrl: student.avatarUrl,
				score: currentStreak,
				tieBreakerTs: streakUpdatedAt ?? student.createdAt,
			};
		}),
	);
}

async function main() {
	let totalUpserted = 0;

	for (const periodMonth of MONTHS) {
		for (const category of LEADERBOARD_CATEGORIES) {
			const standings =
				category === 'streaks'
					? await computeHistoricalStreaks(periodMonth)
					: await computeLeaderboard(periodMonth, category);

			if (standings.length === 0) {
				console.log(`  ${periodMonth} ${category}: 0 rows`);
				continue;
			}

			const top = standings[0];
			if (DRY_RUN) {
				console.log(
					`  [DRY RUN] ${periodMonth} ${category}: ${standings.length} rows (#1: ${top?.displayName ?? top?.userId} = ${top?.score})`,
				);
				continue;
			}

			const upserted = await db
				.insert(leaderboardSnapshots)
				.values(
					standings.map((row) => ({
						periodMonth,
						category,
						userId: row.userId,
						score: row.score,
						tieBreakerTs: row.tieBreakerTs,
						rank: row.rank,
						createdAt: new Date(),
					})),
				)
				.onConflictDoUpdate({
					target: [
						leaderboardSnapshots.periodMonth,
						leaderboardSnapshots.category,
						leaderboardSnapshots.userId,
					],
					set: {
						score: sql`excluded.score`,
						tieBreakerTs: sql`excluded.tie_breaker_ts`,
						rank: sql`excluded.rank`,
					},
				})
				.returning({ id: leaderboardSnapshots.id });

			totalUpserted += upserted.length;
			console.log(
				`  ${periodMonth} ${category}: upserted ${upserted.length}/${standings.length} (#1: ${top?.displayName ?? top?.userId} = ${top?.score})`,
			);
		}
	}

	console.log(
		DRY_RUN
			? 'Dry run complete.'
			: `Done. Upserted ${totalUpserted} leaderboard_snapshots rows.`,
	);
	process.exit(0);
}

await main();
