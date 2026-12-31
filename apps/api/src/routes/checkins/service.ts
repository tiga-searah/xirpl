import { and, count, desc, eq, gte, isNull, lt, lte, sql } from 'drizzle-orm';
import { db } from '#lib/db/index';
import { users } from '#lib/db/schema/auth';
import { checkins } from '#lib/db/schema/checkins';
import { xpLogs } from '#lib/db/schema/gamification';
import { evaluateGamification } from '#lib/gamification/engine';
import { getActiveMultiplier } from '#lib/gamification/multiplier-cache';
import {
	computeStreakUpdate,
	evaluateCheckin,
	evaluateDailyStreakSettlement,
	resolveCheckinWindow,
} from '#lib/utils/checkins';
import { safeEqual } from '#lib/utils/crypto';
import { AppError, isUniqueViolation } from '#lib/utils/errors';
import { applyEventMultiplier } from '#lib/utils/gamification';
import {
	diffDays,
	formatWibMinute,
	getWibMinutes,
	isWeekendDate,
	toWibDateString,
} from '#lib/utils/time';
import type { CheckinHistoryQuery } from './model';

export const Checkins = {
	/**
	 * Fetches today's WIB check-in status, active mode/label, window bounds, and existing entry.
	 * @param userId Authenticated user ID.
	 * @returns Today's check-in window metadata and optional record.
	 */
	async getToday(userId: string) {
		const now = new Date();
		const today = toWibDateString(now);
		const wibMinutes = getWibMinutes(now);

		const [holiday, checkin, previousCheckinRows, userRows] = await Promise.all(
			[
				db.query.holidays.findFirst({
					where: { date: today },
					columns: { name: true },
				}),
				db.query.checkins.findFirst({
					where: { userId, date: today },
				}),
				db
					.select({
						date: checkins.date,
						isLate: checkins.isLate,
					})
					.from(checkins)
					.where(and(eq(checkins.userId, userId), lt(checkins.date, today)))
					.orderBy(desc(checkins.date))
					.limit(1),
				db
					.select({
						streakCount: users.streakCount,
						streakFreezes: users.streakFreezes,
						streakUpdatedAt: users.streakUpdatedAt,
					})
					.from(users)
					.where(eq(users.id, userId))
					.limit(1),
			],
		);

		const isHoliday = Boolean(holiday);
		const window = resolveCheckinWindow(isHoliday || isWeekendDate(today));
		const userState = userRows[0] ?? {
			streakCount: 0,
			streakFreezes: 0,
			streakUpdatedAt: null,
		};

		const settlement = evaluateDailyStreakSettlement({
			today,
			cutoffMinute: window.cutoffMinute,
			nowIsPastCutoff: wibMinutes > window.cutoffMinute,
			currentStreak: userState.streakCount,
			streakFreezes: userState.streakFreezes,
			streakUpdatedAt: userState.streakUpdatedAt,
			hasTodayCheckin: Boolean(checkin),
			lastCheckin: previousCheckinRows[0] ?? null,
		});

		if (settlement.changed) {
			await db
				.update(users)
				.set({
					streakCount: settlement.newStreak,
					streakFreezes: settlement.newFreezes,
					streakUpdatedAt: now,
					updatedAt: now,
				})
				.where(eq(users.id, userId));
		}

		const previousCheckin = previousCheckinRows[0] ?? null;
		const missedPastDays = previousCheckin
			? Math.max(0, diffDays(previousCheckin.date, today) - 1)
			: 0;
		const inferredFreezesUsed = (includeToday: boolean) =>
			Math.max(1, missedPastDays + (includeToday ? 1 : 0));

		let resolvedLostPreviousStreak = settlement.previousStreak;
		if (
			!checkin &&
			settlement.kind === 'lost' &&
			resolvedLostPreviousStreak === 0 &&
			previousCheckin
		) {
			const recent = await db
				.select({ date: checkins.date, isLate: checkins.isLate })
				.from(checkins)
				.where(and(eq(checkins.userId, userId), lt(checkins.date, today)))
				.orderBy(desc(checkins.date))
				.limit(60);
			let run = 0;
			let prevDate: string | null = null;
			for (const row of recent) {
				if (row.isLate) break;
				if (prevDate && diffDays(row.date, prevDate) > 1) break;
				run += 1;
				prevDate = row.date;
			}
			resolvedLostPreviousStreak = run;
		}

		const streakAlert = checkin
			? checkin.freezeUsed
				? {
						kind: 'frozen' as const,
						previousStreak: checkin.isLate
							? settlement.newStreak
							: Math.max(0, settlement.newStreak - 1),
						freezesUsed: inferredFreezesUsed(checkin.isLate),
						freezesRemaining: settlement.newFreezes,
					}
				: {
						kind: 'none' as const,
						previousStreak: settlement.newStreak,
						freezesUsed: 0,
						freezesRemaining: settlement.newFreezes,
					}
			: {
					kind: settlement.kind,
					previousStreak:
						settlement.kind === 'lost'
							? resolvedLostPreviousStreak
							: settlement.previousStreak,
					freezesUsed:
						settlement.kind === 'frozen'
							? settlement.freezesConsumed > 0
								? settlement.freezesConsumed
								: inferredFreezesUsed(settlement.freezeUsedToday)
							: 0,
					freezesRemaining: settlement.newFreezes,
				};

		return {
			date: today,
			mode: window.mode,
			label: window.label,
			isHoliday,
			holidayName: holiday?.name ?? null,
			isOpen: wibMinutes >= window.openMinute,
			opensAt: formatWibMinute(window.openMinute),
			lateAfter: formatWibMinute(window.cutoffMinute),
			checkin: checkin ?? null,
			streakAlert,
		};
	},

	/**
	 * Records today's check-in, updates streak and freezes, logs XP, and increments user XP atomically.
	 * @param userId Target user ID.
	 * @param method Check-in input method (`app` or `rfid`).
	 * @returns Created check-in row and updated streak, freeze, and XP totals.
	 */
	async submit(userId: string, method: 'app' | 'rfid') {
		const now = new Date();
		const today = toWibDateString(now);
		const wibMinutes = getWibMinutes(now);

		const holiday = await db.query.holidays.findFirst({
			where: { date: today },
			columns: { id: true },
		});
		const isHolidayOrWeekend = Boolean(holiday) || isWeekendDate(today);

		if (method === 'rfid' && isHolidayOrWeekend) {
			throw new AppError(
				'BAD_REQUEST',
				'RFID check-in is only available on weekdays.',
			);
		}

		const window = resolveCheckinWindow(isHolidayOrWeekend);
		const evaluated = evaluateCheckin(window, wibMinutes);
		if (!evaluated.open) {
			throw new AppError(
				'BAD_REQUEST',
				`Check-in opens at ${formatWibMinute(window.openMinute)} WIB.`,
			);
		}

		const multiplier = await getActiveMultiplier('checkin', now);
		const effectivePoints = applyEventMultiplier(evaluated.points, multiplier);
		const effectiveXp = applyEventMultiplier(evaluated.xpEarned, multiplier);

		try {
			const result = await db.transaction(async (tx) => {
				const [user] = await tx
					.select({
						id: users.id,
						xp: users.xp,
						streakCount: users.streakCount,
						streakFreezes: users.streakFreezes,
						streakUpdatedAt: users.streakUpdatedAt,
						deletedAt: users.deletedAt,
					})
					.from(users)
					.where(eq(users.id, userId))
					.limit(1);

				if (!user || user.deletedAt !== null) {
					throw new AppError('NOT_FOUND', 'User not found.');
				}

				const [lastCheckin] = await tx
					.select({
						date: checkins.date,
						isLate: checkins.isLate,
					})
					.from(checkins)
					.where(and(eq(checkins.userId, userId), lt(checkins.date, today)))
					.orderBy(desc(checkins.date))
					.limit(1);

				const streak = computeStreakUpdate({
					today,
					isLate: evaluated.isLate,
					cutoffMinute: window.cutoffMinute,
					currentStreak: user.streakCount,
					streakFreezes: user.streakFreezes,
					streakUpdatedAt: user.streakUpdatedAt,
					lastCheckin: lastCheckin ?? null,
				});

				const [inserted] = await tx
					.insert(checkins)
					.values({
						userId,
						date: today,
						mode: window.mode,
						method,
						checkedInAt: now,
						isLate: evaluated.isLate,
						points: effectivePoints,
						xpEarned: effectiveXp,
						freezeUsed: streak.freezeUsed,
					})
					.returning();

				if (!inserted) {
					throw new AppError(
						'INTERNAL_SERVER_ERROR',
						'Failed to record check-in.',
					);
				}

				await tx.insert(xpLogs).values({
					userId,
					sourceType: 'checkin',
					sourceId: inserted.id,
					amount: effectiveXp,
					description: `${evaluated.isLate ? 'Late' : 'On-time'} check-in (${today})${multiplier > 1 ? ` [${multiplier}x event]` : ''}`,
				});

				const [updatedUser] = await tx
					.update(users)
					.set({
						xp: sql`${users.xp} + ${effectiveXp}`,
						streakCount: streak.newStreak,
						streakUpdatedAt: now,
						streakFreezes: user.streakFreezes - streak.freezesConsumed,
						updatedAt: now,
					})
					.where(eq(users.id, userId))
					.returning({
						xp: users.xp,
						streakCount: users.streakCount,
						streakFreezes: users.streakFreezes,
					});

				if (!updatedUser) {
					throw new AppError('NOT_FOUND', 'User not found.');
				}

				return {
					checkin: inserted,
					streakCount: updatedUser.streakCount,
					streakFreezes: updatedUser.streakFreezes,
					xp: updatedUser.xp,
				};
			});

			const gamification = await evaluateGamification({
				type: 'checkin.submitted',
				userId,
				now,
				date: today,
				mode: window.mode,
				isLate: evaluated.isLate,
				freezeUsed: result.checkin.freezeUsed,
				streakCount: result.streakCount,
				checkedInAt: now,
			});
			return { data: result, gamification };
		} catch (error) {
			if (isUniqueViolation(error)) {
				throw new AppError('CONFLICT', 'Already checked in today.');
			}
			throw error;
		}
	},

	/**
	 * Authenticates an ESP32 RFID tap using `RFID_API_KEY` and records a weekday check-in.
	 * @param apiKey Raw `x-api-key` header value.
	 * @param rfidUid RFID card UID scanned by the device.
	 * @returns Created check-in row and updated streak, freeze, and XP totals.
	 */
	async submitRfid(apiKey: string | undefined, rfidUid: string) {
		const expectedKey = process.env.RFID_API_KEY;
		if (!expectedKey) {
			throw new AppError(
				'INTERNAL_SERVER_ERROR',
				'RFID API key is not configured.',
			);
		}

		if (!apiKey || !safeEqual(apiKey, expectedKey)) {
			throw new AppError('UNAUTHORIZED', 'Invalid API key.');
		}

		const [user] = await db
			.select({ id: users.id })
			.from(users)
			.where(and(eq(users.rfidUid, rfidUid.trim()), isNull(users.deletedAt)))
			.limit(1);

		if (!user) {
			throw new AppError('NOT_FOUND', 'RFID card not registered.');
		}

		return this.submit(user.id, 'rfid');
	},

	/**
	 * Returns paginated check-in history alongside current streak, freezes, and total XP.
	 * @param userId Authenticated user ID.
	 * @param query Pagination and optional month filter (`YYYY-MM`).
	 * @returns Streak summary, check-in records, and pagination metadata.
	 */
	async getHistory(userId: string, query: CheckinHistoryQuery) {
		const page = query.page ?? 1;
		const limit = query.limit ?? 20;
		const offset = (page - 1) * limit;

		const conditions = [eq(checkins.userId, userId)];
		if (query.month) {
			const [yearStr, monthStr] = query.month.split('-');
			const lastDay = new Date(
				Date.UTC(Number(yearStr), Number(monthStr), 0),
			).getUTCDate();
			conditions.push(gte(checkins.date, `${query.month}-01`));
			conditions.push(
				lte(
					checkins.date,
					`${query.month}-${String(lastDay).padStart(2, '0')}`,
				),
			);
		}

		const where = and(...conditions);

		const [[user], items, [countRow]] = await Promise.all([
			db
				.select({
					streakCount: users.streakCount,
					streakFreezes: users.streakFreezes,
					streakUpdatedAt: users.streakUpdatedAt,
					xp: users.xp,
				})
				.from(users)
				.where(eq(users.id, userId))
				.limit(1),
			db
				.select()
				.from(checkins)
				.where(where)
				.orderBy(desc(checkins.date))
				.limit(limit)
				.offset(offset),
			db.select({ total: count() }).from(checkins).where(where),
		]);

		if (!user) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		return {
			data: {
				streakCount: user.streakCount,
				streakFreezes: user.streakFreezes,
				streakUpdatedAt: user.streakUpdatedAt,
				xp: user.xp,
				items,
			},
			meta: {
				page,
				limit,
				total: Number(countRow?.total ?? 0),
			},
		};
	},

	/**
	 * Computes check-in summary stats for a single user (optionally scoped to a month).
	 * @param userId Target user UUID.
	 * @param month Optional `YYYY-MM` month filter.
	 */
	async getSummary(userId: string, month?: string) {
		const conditions = [eq(checkins.userId, userId)];
		if (month) {
			const [yearStr, monthStr] = month.split('-');
			const lastDay = new Date(
				Date.UTC(Number(yearStr), Number(monthStr), 0),
			).getUTCDate();
			conditions.push(gte(checkins.date, `${month}-01`));
			conditions.push(
				lte(checkins.date, `${month}-${String(lastDay).padStart(2, '0')}`),
			);
		}

		const [[user], rows] = await Promise.all([
			db
				.select({
					streakCount: users.streakCount,
					streakFreezes: users.streakFreezes,
					xp: users.xp,
				})
				.from(users)
				.where(eq(users.id, userId))
				.limit(1),
			db
				.select({
					isLate: checkins.isLate,
					freezeUsed: checkins.freezeUsed,
				})
				.from(checkins)
				.where(and(...conditions)),
		]);

		if (!user) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		const onTime = rows.filter((r) => !r.isLate && !r.freezeUsed).length;
		const late = rows.filter((r) => r.isLate).length;
		const freezeUsed = rows.filter((r) => r.freezeUsed).length;
		const attendanceRate =
			rows.length > 0 ? Math.round(((onTime + late) / rows.length) * 100) : 0;

		return {
			month: month ?? null,
			streakCount: user.streakCount,
			streakFreezes: user.streakFreezes,
			xp: user.xp,
			total: rows.length,
			onTime,
			late,
			freezeUsed,
			attendanceRate,
		};
	},

	/**
	 * Computes class-wide check-in aggregation for a given WIB month.
	 * @param month Optional `YYYY-MM` month filter (defaults to current WIB month).
	 */
	async getClassSummary(month?: string) {
		const targetMonth = month ?? toWibDateString().slice(0, 7);
		const [yearStr, monthStr] = targetMonth.split('-');
		const lastDay = new Date(
			Date.UTC(Number(yearStr), Number(monthStr), 0),
		).getUTCDate();
		const startDate = `${targetMonth}-01`;
		const endDate = `${targetMonth}-${String(lastDay).padStart(2, '0')}`;

		const [[studentCountRow], rows] = await Promise.all([
			db
				.select({ total: count() })
				.from(users)
				.where(and(eq(users.role, 'student'), isNull(users.deletedAt))),
			db
				.select({
					date: checkins.date,
					isLate: checkins.isLate,
					freezeUsed: checkins.freezeUsed,
				})
				.from(checkins)
				.where(and(gte(checkins.date, startDate), lte(checkins.date, endDate))),
		]);

		let onTimeCount = 0;
		let lateCount = 0;
		let freezeUsedCount = 0;
		const byDateMap = new Map<
			string,
			{
				date: string;
				total: number;
				onTime: number;
				late: number;
				freezeUsed: number;
			}
		>();

		for (const row of rows) {
			const bucket = byDateMap.get(row.date) ?? {
				date: row.date,
				total: 0,
				onTime: 0,
				late: 0,
				freezeUsed: 0,
			};
			bucket.total += 1;
			if (row.freezeUsed) {
				freezeUsedCount += 1;
				bucket.freezeUsed += 1;
			} else if (row.isLate) {
				lateCount += 1;
				bucket.late += 1;
			} else {
				onTimeCount += 1;
				bucket.onTime += 1;
			}
			byDateMap.set(row.date, bucket);
		}

		const byDate = [...byDateMap.values()].sort((a, b) =>
			a.date.localeCompare(b.date),
		);

		return {
			month: targetMonth,
			totalStudents: Number(studentCountRow?.total ?? 0),
			totalCheckins: rows.length,
			onTimeCount,
			lateCount,
			freezeUsedCount,
			byDate,
		};
	},
};
