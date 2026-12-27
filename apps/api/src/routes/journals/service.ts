import { and, eq, gte, inArray, isNull, lte, sql } from 'drizzle-orm';
import {
	JOURNAL_CORE_WORSHIP,
	JOURNAL_EXTRA_WORSHIP_POINTS,
	JOURNAL_INTENSITY_LABELS,
	JOURNAL_TARGET_POINTS,
} from '../../lib/constants';
import { db } from '../../lib/db';
import { users } from '../../lib/db/schema/auth';
import { checkins } from '../../lib/db/schema/checkins';
import { xpLogs } from '../../lib/db/schema/gamification';
import {
	journalExerciseEntries,
	journalStudyEntries,
	journals,
	journalWorshipEntries,
} from '../../lib/db/schema/journals';
import type {
	Checkin,
	Journal,
	JournalExerciseEntry,
	JournalStudyEntry,
	JournalWorshipEntry,
} from '../../lib/db/types';
import { evaluateGamification } from '../../lib/gamification/engine';
import { getActiveMultiplier } from '../../lib/gamification/multiplier-cache';
import { AppError } from '../../lib/utils/errors';
import { applyEventMultiplier } from '../../lib/utils/gamification';
import {
	computeJournalXp,
	isEditableJournalDate,
	scoreExercise,
	scoreStudy,
	scoreWorshipEntry,
} from '../../lib/utils/journals';
import { isValidJournalProofKey } from '../../lib/utils/storage';
import {
	diffDays,
	getWibMinutes,
	isValidDateString,
	listDateRange,
	toWibDateString,
} from '../../lib/utils/time';
import { Storage } from '../storage/service';
import type {
	ExerciseBodyInput,
	JournalRecapQuery,
	StudyBodyInput,
	WorshipBodyInput,
} from './model';
import { renderJournalXlsx } from './xlsx/journal-recap';

export const Journals = {
	/**
	 * Fetches or initializes today's WIB habit journal row with core worship entries.
	 * @param userId Authenticated user ID.
	 * @returns Hydrated today's journal payload.
	 */
	async getToday(userId: string) {
		const today = toWibDateString();
		return this.getByDate(userId, today, true);
	},

	/**
	 * Fetches a user's habit journal for a specific date, syncing check-in points when persisted.
	 * Non-persisted empty dates return a synthesized read-only or editable view without writing blank rows.
	 * @param userId Authenticated user ID.
	 * @param date Target calendar date (`YYYY-MM-DD`).
	 * @param initialize When true, creates the database row if missing.
	 * @returns Hydrated journal payload.
	 */
	async getByDate(userId: string, date: string, initialize = false) {
		if (!isValidDateString(date)) {
			throw new AppError('BAD_REQUEST', 'Invalid calendar date.');
		}

		const isEditable = isEditableJournalDate(date);
		const [existing, checkin] = await Promise.all([
			db.query.journals.findFirst({
				where: { userId, date, type: 'habit' },
				with: {
					checkin: true,
					worshipEntries: true,
					exerciseEntry: true,
					studyEntry: true,
				},
			}),
			db.query.checkins.findFirst({
				where: { userId, date },
			}),
		]);

		if (!existing) {
			if (!initialize) {
				const checkinPoints = checkin?.points ?? 0;
				const now = new Date();
				return {
					id: '00000000-0000-0000-0000-000000000000',
					userId,
					date,
					type: 'habit' as const,
					checkinId: checkin?.id ?? null,
					checkinPoints,
					totalPoints: checkinPoints,
					xpEarned: 0,
					multiplier: '1.00',
					createdAt: now,
					updatedAt: now,
					isEditable,
					checkin: checkin ?? null,
					worshipEntries: JOURNAL_CORE_WORSHIP.map((item, idx) => ({
						id: `00000000-0000-0000-0000-00000000000${idx + 1}`,
						journalId: '00000000-0000-0000-0000-000000000000',
						name: item.name,
						isCore: true,
						completed: false,
						points: 0,
					})),
					exerciseEntry: null,
					studyEntry: null,
					breakdown: {
						checkin: checkinPoints,
						worship: 0,
						exercise: 0,
						study: 0,
					},
				};
			}

			return this.initializeAndSync(userId, date, isEditable);
		}

		const expectedCheckinId = checkin?.id ?? null;
		const expectedCheckinPoints = checkin?.points ?? 0;

		if (
			existing.checkinId !== expectedCheckinId ||
			existing.checkinPoints !== expectedCheckinPoints
		) {
			await db.transaction(async (tx) => {
				await this.recomputeTotals(tx, userId, existing.id, date);
			});
			const refreshed = await db.query.journals.findFirst({
				where: { id: existing.id },
				with: {
					checkin: true,
					worshipEntries: true,
					exerciseEntry: true,
					studyEntry: true,
				},
			});
			if (refreshed) {
				return this.formatHydrated(refreshed, isEditable);
			}
		}

		return this.formatHydrated(existing, isEditable);
	},

	/**
	 * Replaces core and extra worship entries for an editable date and recomputes totals and XP.
	 * @param userId Authenticated user ID.
	 * @param date Target calendar date (`YYYY-MM-DD`).
	 * @param input Core prayer flags and optional extra worship entries.
	 * @returns Updated hydrated journal payload.
	 */
	async updateWorship(userId: string, date: string, input: WorshipBodyInput) {
		this.assertEditable(date);

		const coreFlags = [
			input.core.tahajud,
			input.core.dhuha,
			input.core.qobliyahSubuh,
			input.core.badiyahIsya,
		];

		const rowsToInsert = [
			...JOURNAL_CORE_WORSHIP.map((item, idx) => {
				const completed = Boolean(coreFlags[idx]);
				return {
					name: item.name,
					isCore: true,
					completed,
					points: scoreWorshipEntry({
						isCore: true,
						name: item.name,
						completed,
					}),
				};
			}),
			...(input.extras ?? [])
				.map((item) => ({
					name: item.name.trim(),
					isCore: false,
					completed: item.completed,
					points: item.completed ? JOURNAL_EXTRA_WORSHIP_POINTS : 0,
				}))
				.filter((item) => item.name.length > 0),
		];

		const { journalId, before } = await db.transaction(async (tx) => {
			const id = await this.ensureJournalRow(tx, userId, date);
			const prev = await this.snapshotJournalCounters(tx, id);
			await tx
				.delete(journalWorshipEntries)
				.where(eq(journalWorshipEntries.journalId, id));
			await tx
				.insert(journalWorshipEntries)
				.values(rowsToInsert.map((entry) => ({ ...entry, journalId: id })));
			await this.recomputeTotals(tx, userId, id, date);
			return { journalId: id, before: prev };
		});

		const hydrated = await db.query.journals.findFirst({
			where: { id: journalId },
			with: {
				checkin: true,
				worshipEntries: true,
				exerciseEntry: true,
				studyEntry: true,
			},
		});
		if (!hydrated) {
			throw new AppError('INTERNAL_SERVER_ERROR', 'Failed to load journal.');
		}

		const gamification = await this.evaluateJournalUpdate(
			userId,
			date,
			before,
			hydrated,
		);
		return { data: this.formatHydrated(hydrated, true), gamification };
	},

	/**
	 * Upserts the Exercise module entry for an editable date and recomputes totals and XP.
	 * @param userId Authenticated user ID.
	 * @param date Target calendar date (`YYYY-MM-DD`).
	 * @param input Exercise module fields.
	 * @returns Updated hydrated journal payload.
	 */
	async updateExercise(userId: string, date: string, input: ExerciseBodyInput) {
		this.assertEditable(date);

		const skipReason = input.performed
			? null
			: input.skipReason?.trim() || null;
		const exerciseType = input.performed
			? input.exerciseType?.trim() || null
			: null;
		const intensity = input.performed ? (input.intensity ?? null) : null;
		const durationMinutes = input.performed
			? (input.durationMinutes ?? null)
			: null;
		const proofUrl = input.performed ? input.proofUrl?.trim() || null : null;
		if (proofUrl !== null && !isValidJournalProofKey(proofUrl, userId)) {
			throw new AppError('BAD_REQUEST', 'Invalid exercise proof object key.');
		}
		const points = scoreExercise({
			performed: input.performed,
			skipReason,
			intensity,
			durationMinutes,
			proofUrl,
		});

		const { journalId, before, prevProofUrl } = await db.transaction(
			async (tx) => {
				const id = await this.ensureJournalRow(tx, userId, date);
				const prev = await this.snapshotJournalCounters(tx, id);
				const [existing] = await tx
					.select({ proofUrl: journalExerciseEntries.proofUrl })
					.from(journalExerciseEntries)
					.where(eq(journalExerciseEntries.journalId, id))
					.limit(1);
				await tx
					.insert(journalExerciseEntries)
					.values({
						journalId: id,
						performed: input.performed,
						skipReason,
						exerciseType,
						intensity,
						durationMinutes,
						proofUrl,
						points,
					})
					.onConflictDoUpdate({
						target: journalExerciseEntries.journalId,
						set: {
							performed: input.performed,
							skipReason,
							exerciseType,
							intensity,
							durationMinutes,
							proofUrl,
							points,
						},
					});
				await this.recomputeTotals(tx, userId, id, date);
				return {
					journalId: id,
					before: prev,
					prevProofUrl: existing?.proofUrl ?? null,
				};
			},
		);

		if (prevProofUrl && prevProofUrl !== proofUrl) {
			await Storage.deletePrivateObjectsBestEffort([prevProofUrl]);
		}

		const hydrated = await db.query.journals.findFirst({
			where: { id: journalId },
			with: {
				checkin: true,
				worshipEntries: true,
				exerciseEntry: true,
				studyEntry: true,
			},
		});
		if (!hydrated) {
			throw new AppError('INTERNAL_SERVER_ERROR', 'Failed to load journal.');
		}

		const gamification = await this.evaluateJournalUpdate(
			userId,
			date,
			before,
			hydrated,
		);
		return { data: this.formatHydrated(hydrated, true), gamification };
	},

	/**
	 * Upserts the Study module entry for an editable date and recomputes totals and XP.
	 * @param userId Authenticated user ID.
	 * @param date Target calendar date (`YYYY-MM-DD`).
	 * @param input Study module fields.
	 * @returns Updated hydrated journal payload.
	 */
	async updateStudy(userId: string, date: string, input: StudyBodyInput) {
		this.assertEditable(date);

		const skipReason = input.performed
			? null
			: input.skipReason?.trim() || null;
		const topic = input.performed ? input.topic?.trim() || null : null;
		const media = input.performed ? input.media?.trim() || null : null;
		const durationMinutes = input.performed
			? (input.durationMinutes ?? null)
			: null;
		const startProofUrl = input.performed
			? input.startProofUrl?.trim() || null
			: null;
		const finishProofUrl = input.performed
			? input.finishProofUrl?.trim() || null
			: null;
		if (
			(startProofUrl !== null &&
				!isValidJournalProofKey(startProofUrl, userId)) ||
			(finishProofUrl !== null &&
				!isValidJournalProofKey(finishProofUrl, userId))
		) {
			throw new AppError('BAD_REQUEST', 'Invalid study proof object key.');
		}
		const points = scoreStudy({
			performed: input.performed,
			skipReason,
			topic,
			media,
			durationMinutes,
			startProofUrl,
			finishProofUrl,
		});

		const { journalId, before, prevStartProofUrl, prevFinishProofUrl } =
			await db.transaction(async (tx) => {
				const id = await this.ensureJournalRow(tx, userId, date);
				const prev = await this.snapshotJournalCounters(tx, id);
				const [existing] = await tx
					.select({
						startProofUrl: journalStudyEntries.startProofUrl,
						finishProofUrl: journalStudyEntries.finishProofUrl,
					})
					.from(journalStudyEntries)
					.where(eq(journalStudyEntries.journalId, id))
					.limit(1);
				await tx
					.insert(journalStudyEntries)
					.values({
						journalId: id,
						performed: input.performed,
						skipReason,
						topic,
						media,
						durationMinutes,
						startProofUrl,
						finishProofUrl,
						points,
					})
					.onConflictDoUpdate({
						target: journalStudyEntries.journalId,
						set: {
							performed: input.performed,
							skipReason,
							topic,
							media,
							durationMinutes,
							startProofUrl,
							finishProofUrl,
							points,
						},
					});
				await this.recomputeTotals(tx, userId, id, date);
				return {
					journalId: id,
					before: prev,
					prevStartProofUrl: existing?.startProofUrl ?? null,
					prevFinishProofUrl: existing?.finishProofUrl ?? null,
				};
			});

		const removedStudyProofs: string[] = [];
		if (prevStartProofUrl && prevStartProofUrl !== startProofUrl) {
			removedStudyProofs.push(prevStartProofUrl);
		}
		if (prevFinishProofUrl && prevFinishProofUrl !== finishProofUrl) {
			removedStudyProofs.push(prevFinishProofUrl);
		}
		if (removedStudyProofs.length > 0) {
			await Storage.deletePrivateObjectsBestEffort(removedStudyProofs);
		}

		const hydrated = await db.query.journals.findFirst({
			where: { id: journalId },
			with: {
				checkin: true,
				worshipEntries: true,
				exerciseEntry: true,
				studyEntry: true,
			},
		});
		if (!hydrated) {
			throw new AppError('INTERNAL_SERVER_ERROR', 'Failed to load journal.');
		}

		const gamification = await this.evaluateJournalUpdate(
			userId,
			date,
			before,
			hydrated,
		);
		return { data: this.formatHydrated(hydrated, true), gamification };
	},

	/**
	 * Removes the Exercise module entry for an editable date, resetting its points to 0.
	 * @param userId Authenticated user ID.
	 * @param date Target calendar date (`YYYY-MM-DD`).
	 * @returns Updated hydrated journal payload.
	 */
	async clearExercise(userId: string, date: string) {
		this.assertEditable(date);

		const { journalId, before, prevProofUrl } = await db.transaction(
			async (tx) => {
				const id = await this.ensureJournalRow(tx, userId, date);
				const prev = await this.snapshotJournalCounters(tx, id);
				const [deleted] = await tx
					.delete(journalExerciseEntries)
					.where(eq(journalExerciseEntries.journalId, id))
					.returning({ proofUrl: journalExerciseEntries.proofUrl });
				await this.recomputeTotals(tx, userId, id, date);
				return {
					journalId: id,
					before: prev,
					prevProofUrl: deleted?.proofUrl ?? null,
				};
			},
		);

		if (prevProofUrl) {
			await Storage.deletePrivateObjectsBestEffort([prevProofUrl]);
		}

		const hydrated = await db.query.journals.findFirst({
			where: { id: journalId },
			with: {
				checkin: true,
				worshipEntries: true,
				exerciseEntry: true,
				studyEntry: true,
			},
		});
		if (!hydrated) {
			throw new AppError('INTERNAL_SERVER_ERROR', 'Failed to load journal.');
		}

		const gamification = await this.evaluateJournalUpdate(
			userId,
			date,
			before,
			hydrated,
		);
		return { data: this.formatHydrated(hydrated, true), gamification };
	},

	/**
	 * Removes the Study module entry for an editable date, resetting its points to 0.
	 * @param userId Authenticated user ID.
	 * @param date Target calendar date (`YYYY-MM-DD`).
	 * @returns Updated hydrated journal payload.
	 */
	async clearStudy(userId: string, date: string) {
		this.assertEditable(date);

		const { journalId, before, prevStartProofUrl, prevFinishProofUrl } =
			await db.transaction(async (tx) => {
				const id = await this.ensureJournalRow(tx, userId, date);
				const prev = await this.snapshotJournalCounters(tx, id);
				const [deleted] = await tx
					.delete(journalStudyEntries)
					.where(eq(journalStudyEntries.journalId, id))
					.returning({
						startProofUrl: journalStudyEntries.startProofUrl,
						finishProofUrl: journalStudyEntries.finishProofUrl,
					});
				await this.recomputeTotals(tx, userId, id, date);
				return {
					journalId: id,
					before: prev,
					prevStartProofUrl: deleted?.startProofUrl ?? null,
					prevFinishProofUrl: deleted?.finishProofUrl ?? null,
				};
			});

		const removedStudyProofs = [prevStartProofUrl, prevFinishProofUrl].filter(
			(key): key is string => Boolean(key),
		);
		if (removedStudyProofs.length > 0) {
			await Storage.deletePrivateObjectsBestEffort(removedStudyProofs);
		}

		const hydrated = await db.query.journals.findFirst({
			where: { id: journalId },
			with: {
				checkin: true,
				worshipEntries: true,
				exerciseEntry: true,
				studyEntry: true,
			},
		});
		if (!hydrated) {
			throw new AppError('INTERNAL_SERVER_ERROR', 'Failed to load journal.');
		}

		const gamification = await this.evaluateJournalUpdate(
			userId,
			date,
			before,
			hydrated,
		);
		return { data: this.formatHydrated(hydrated, true), gamification };
	},

	/**
	 * Captures cumulative counter contributions of a journal row before mutating its modules.
	 * @param tx Active Drizzle transaction.
	 * @param journalId Journal row UUID.
	 */
	async snapshotJournalCounters(
		tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
		journalId: string,
	) {
		const [[journal], worshipRows, [exercise], [study]] = await Promise.all([
			tx
				.select({ totalPoints: journals.totalPoints })
				.from(journals)
				.where(eq(journals.id, journalId))
				.limit(1),
			tx
				.select({
					name: journalWorshipEntries.name,
					isCore: journalWorshipEntries.isCore,
					completed: journalWorshipEntries.completed,
				})
				.from(journalWorshipEntries)
				.where(eq(journalWorshipEntries.journalId, journalId)),
			tx
				.select({
					performed: journalExerciseEntries.performed,
					proofUrl: journalExerciseEntries.proofUrl,
				})
				.from(journalExerciseEntries)
				.where(eq(journalExerciseEntries.journalId, journalId))
				.limit(1),
			tx
				.select({
					performed: journalStudyEntries.performed,
					durationMinutes: journalStudyEntries.durationMinutes,
				})
				.from(journalStudyEntries)
				.where(eq(journalStudyEntries.journalId, journalId))
				.limit(1),
		]);

		const coreNames = new Set<string>(JOURNAL_CORE_WORSHIP.map((w) => w.name));
		const totalPoints = journal?.totalPoints ?? 0;
		const completedCore = worshipRows.filter(
			(w) => w.completed && coreNames.has(w.name),
		).length;

		return {
			totalPoints,
			perfectDay: totalPoints >= JOURNAL_TARGET_POINTS ? 1 : 0,
			fullCoreDay: completedCore >= coreNames.size ? 1 : 0,
			extraSunnah: worshipRows.filter((w) => !w.isCore && w.completed).length,
			verifiedWorkout: exercise?.performed && exercise.proofUrl ? 1 : 0,
			studyMinutes: study?.performed ? (study.durationMinutes ?? 0) : 0,
		};
	},

	/**
	 * Computes exact signed deltas against the pre-mutation snapshot and invokes the gamification engine.
	 * @param userId Authenticated user UUID.
	 * @param date Target calendar date (`YYYY-MM-DD`).
	 * @param before Snapshot captured before the journal mutation committed.
	 * @param hydrated Fresh hydrated journal row after the mutation committed.
	 */
	async evaluateJournalUpdate(
		userId: string,
		date: string,
		before: {
			totalPoints: number;
			perfectDay: number;
			fullCoreDay: number;
			extraSunnah: number;
			verifiedWorkout: number;
			studyMinutes: number;
		},
		hydrated: HydratedJournalRow,
	) {
		const coreNames = new Set<string>(JOURNAL_CORE_WORSHIP.map((w) => w.name));
		const completedCore = hydrated.worshipEntries.filter(
			(w) => w.completed && coreNames.has(w.name),
		).length;
		const extraSunnah = hydrated.worshipEntries.filter(
			(w) => !w.isCore && w.completed,
		).length;
		const perfectDay = hydrated.totalPoints >= JOURNAL_TARGET_POINTS ? 1 : 0;
		const fullCoreDay = completedCore >= coreNames.size ? 1 : 0;
		const verifiedWorkout =
			hydrated.exerciseEntry?.performed && hydrated.exerciseEntry.proofUrl
				? 1
				: 0;
		const studyMinutes = hydrated.studyEntry?.performed
			? (hydrated.studyEntry.durationMinutes ?? 0)
			: 0;

		return evaluateGamification({
			type: 'journal.updated',
			userId,
			now: new Date(),
			date,
			totalPoints: hydrated.totalPoints,
			deltaPoints: hydrated.totalPoints - before.totalPoints,
			deltaPerfectDay: perfectDay - before.perfectDay,
			deltaFullCoreDay: fullCoreDay - before.fullCoreDay,
			deltaExtraSunnah: extraSunnah - before.extraSunnah,
			deltaVerifiedWorkout: verifiedWorkout - before.verifiedWorkout,
			deltaStudyMinutes: studyMinutes - before.studyMinutes,
			worshipCount: hydrated.worshipEntries.length,
			hasExercise: hydrated.exerciseEntry !== null,
			exercisePerformed: hydrated.exerciseEntry?.performed ?? false,
			exerciseDurationMinutes: hydrated.exerciseEntry?.durationMinutes ?? 0,
			exerciseType: hydrated.exerciseEntry?.exerciseType ?? null,
			hasStudy: hydrated.studyEntry !== null,
			hasExtraSunnah: extraSunnah > 0,
		});
	},

	/**
	 * Aggregates class-wide Habit Journal recaps across a date range for UI summaries and frontend PDF printing.
	 * @param query Optional `from`, `to`, and `userId` filters.
	 * @returns Summary statistics and per-student daily breakdowns.
	 */
	async getRecap(query: JournalRecapQuery) {
		const today = toWibDateString();
		const to = query.to ?? today;
		const from = query.from ?? `${to.slice(0, 7)}-01`;

		if (!isValidDateString(from) || !isValidDateString(to)) {
			throw new AppError('BAD_REQUEST', 'Invalid calendar date.');
		}
		if (from > to) {
			throw new AppError(
				'BAD_REQUEST',
				'Start date must be on or before end date.',
			);
		}
		if (diffDays(from, to) > 92) {
			throw new AppError('BAD_REQUEST', 'Date range cannot exceed 93 days.');
		}

		const studentRows = await db
			.select({
				id: users.id,
				username: users.username,
				displayName: users.displayName,
				avatarUrl: users.avatarUrl,
			})
			.from(users)
			.where(
				query.userId
					? and(eq(users.id, query.userId), isNull(users.deletedAt))
					: and(eq(users.role, 'student'), isNull(users.deletedAt)),
			)
			.orderBy(users.displayName);

		if (query.userId && studentRows.length === 0) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		const dates = listDateRange(from, to);
		const daysCount = dates.length;
		const studentIds = studentRows.map((row) => row.id);

		const [journalRows, checkinRows] =
			studentIds.length > 0
				? await Promise.all([
						db.query.journals.findMany({
							where: {
								userId: { in: studentIds },
								type: 'habit',
								date: { gte: from, lte: to },
							},
							with: {
								worshipEntries: true,
								exerciseEntry: true,
								studyEntry: true,
							},
						}),
						db
							.select()
							.from(checkins)
							.where(
								and(
									gte(checkins.date, from),
									lte(checkins.date, to),
									inArray(checkins.userId, studentIds),
								),
							),
					])
				: [[], []];

		const journalMap = new Map(
			journalRows.map((row) => [`${row.userId}:${row.date}`, row]),
		);
		const checkinMap = new Map(
			checkinRows.map((row) => [`${row.userId}:${row.date}`, row]),
		);

		const scoreDistribution = {
			'0-20': 0,
			'21-40': 0,
			'41-60': 0,
			'61-80': 0,
			'81-100': 0,
		};

		let totalClassAvg = 0;
		let totalAvgCheckin = 0;
		let totalAvgWorship = 0;
		let totalAvgExercise = 0;
		let totalAvgStudy = 0;
		let completedDays = 0;
		let totalLateCount = 0;
		let needAttentionCount = 0;

		const students = studentRows.map((user) => {
			let sumCheckin = 0;
			let sumWorship = 0;
			let sumExercise = 0;
			let sumStudy = 0;
			let sumTotal = 0;
			let perfectDays = 0;
			let lateCount = 0;
			let absentCount = 0;
			let currentStreak = 0;
			let maxStreak = 0;

			const days = dates.map((date) => {
				const key = `${user.id}:${date}`;
				const journal = journalMap.get(key);
				const checkin = checkinMap.get(key);

				const checkinPoints = checkin?.points ?? 0;
				const worshipEntries = journal?.worshipEntries ?? [];
				const worshipPoints = worshipEntries.reduce(
					(acc, entry) => acc + entry.points,
					0,
				);
				const exercisePoints = journal?.exerciseEntry?.points ?? 0;
				const studyPoints = journal?.studyEntry?.points ?? 0;
				const totalPoints =
					checkinPoints + worshipPoints + exercisePoints + studyPoints;

				const coreByName = new Map(
					worshipEntries
						.filter((entry) => entry.isCore)
						.map((entry) => [entry.name, entry.completed]),
				);

				sumCheckin += checkinPoints;
				sumWorship += worshipPoints;
				sumExercise += exercisePoints;
				sumStudy += studyPoints;
				sumTotal += totalPoints;

				if (totalPoints >= JOURNAL_TARGET_POINTS) {
					perfectDays++;
					completedDays++;
				}

				if (checkin?.isLate) {
					lateCount++;
					totalLateCount++;
				}
				if (!checkin) {
					absentCount++;
				}

				currentStreak = checkinPoints === 30 ? currentStreak + 1 : 0;
				if (currentStreak > maxStreak) {
					maxStreak = currentStreak;
				}

				const clamped = Math.min(100, Math.max(0, totalPoints));
				if (clamped <= 20) scoreDistribution['0-20']++;
				else if (clamped <= 40) scoreDistribution['21-40']++;
				else if (clamped <= 60) scoreDistribution['41-60']++;
				else if (clamped <= 80) scoreDistribution['61-80']++;
				else scoreDistribution['81-100']++;

				return {
					date,
					totalPoints,
					checkinPoints,
					worshipPoints,
					exercisePoints,
					studyPoints,
					checkinAt: checkin?.checkedInAt ?? null,
					isLate: checkin?.isLate ?? false,
					worship: {
						tahajud: Boolean(coreByName.get('Salat Tahajud')),
						dhuha: Boolean(coreByName.get('Salat Dhuha')),
						qobliyahSubuh: Boolean(coreByName.get('Salat Qobliyah Subuh')),
						badiyahIsya: Boolean(coreByName.get("Salat Ba'diah Isya")),
						extraCount: worshipEntries.filter(
							(entry) => !entry.isCore && entry.completed,
						).length,
						points: worshipPoints,
					},
					exercise: journal?.exerciseEntry ?? null,
					study: journal?.studyEntry ?? null,
				};
			});

			const divisor = daysCount || 1;
			const averageScore = Math.round(sumTotal / divisor);
			const averageModules = {
				checkin: Math.round(sumCheckin / divisor),
				worship: Math.round(sumWorship / divisor),
				exercise: Math.round(sumExercise / divisor),
				study: Math.round(sumStudy / divisor),
			};

			totalClassAvg += averageScore;
			totalAvgCheckin += averageModules.checkin;
			totalAvgWorship += averageModules.worship;
			totalAvgExercise += averageModules.exercise;
			totalAvgStudy += averageModules.study;
			if (averageScore < 50) {
				needAttentionCount++;
			}

			return {
				user,
				averageScore,
				totalScore: sumTotal,
				totalModules: {
					checkin: sumCheckin,
					worship: sumWorship,
					exercise: sumExercise,
					study: sumStudy,
				},
				averageModules,
				perfectDays,
				lateCount,
				absentCount,
				maxStreak,
				days,
			};
		});

		const studentCount = students.length;
		const studentDivisor = studentCount || 1;

		return {
			from,
			to,
			daysCount,
			studentCount,
			summary: {
				averageScore: Math.round(totalClassAvg / studentDivisor),
				averageModules: {
					checkin: Math.round(totalAvgCheckin / studentDivisor),
					worship: Math.round(totalAvgWorship / studentDivisor),
					exercise: Math.round(totalAvgExercise / studentDivisor),
					study: Math.round(totalAvgStudy / studentDivisor),
				},
				completedDays,
				lateCount: totalLateCount,
				needAttentionCount,
				scoreDistribution,
			},
			students,
		};
	},

	/**
	 * Returns a single student's journal summary over a date range.
	 * Omits private daily entries when `includeDays` is false (peer aggregate view).
	 * @param userId Target student UUID.
	 * @param query Optional `from` and `to` bounds.
	 * @param includeDays Whether to include per-day rows and proof object keys.
	 */
	async getUserSummary(
		userId: string,
		query: { from?: string; to?: string },
		includeDays: boolean,
	) {
		const recap = await this.getRecap({
			from: query.from,
			to: query.to,
			userId,
		});
		const student = recap.students[0];
		if (!student) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		return {
			from: recap.from,
			to: recap.to,
			daysCount: recap.daysCount,
			user: student.user,
			averageScore: student.averageScore,
			totalScore: student.totalScore,
			totalModules: student.totalModules,
			averageModules: student.averageModules,
			perfectDays: student.perfectDays,
			lateCount: student.lateCount,
			absentCount: student.absentCount,
			maxStreak: student.maxStreak,
			...(includeDays ? { days: student.days } : {}),
		};
	},

	/**
	 * Generates an XLSX workbook download buffer for a date-range journal recap.
	 * @param query Optional `from`, `to`, and `userId` filters.
	 * @returns Download filename and XLSX binary buffer.
	 */
	async exportXlsx(query: JournalRecapQuery) {
		const recap = await this.getRecap(query);
		const buffer = renderJournalXlsx({
			from: recap.from,
			to: recap.to,
			daysCount: recap.daysCount,
			students: recap.students.map((student) => ({
				username: student.user.username,
				displayName: student.user.displayName,
				days: student.days.map((day) => ({
					dateLabel: day.date.slice(5),
					total: day.totalPoints,
					checkin: {
						timeFraction: day.checkinAt
							? getWibMinutes(day.checkinAt) / 1440
							: null,
						status: day.checkinAt ? (day.isLate ? 'Terlambat' : 'Tepat') : null,
						score: day.checkinPoints,
						isLate: day.isLate,
					},
					worship: {
						tahajud: day.worship.tahajud,
						dhuha: day.worship.dhuha,
						qobliyahSubuh: day.worship.qobliyahSubuh,
						badiyahIsya: day.worship.badiyahIsya,
						score: day.worshipPoints,
					},
					exercise: {
						state: !day.exercise
							? ('empty' as const)
							: day.exercise.performed
								? ('done' as const)
								: ('skipped' as const),
						typeLabel: day.exercise?.performed
							? [
									day.exercise.intensity
										? `[${JOURNAL_INTENSITY_LABELS[day.exercise.intensity]}]`
										: null,
									day.exercise.exerciseType,
								]
									.filter(Boolean)
									.join(' ') || null
							: null,
						durationLabel:
							day.exercise?.performed && day.exercise.durationMinutes
								? `${day.exercise.durationMinutes} mnt`
								: null,
						skipReason: day.exercise?.skipReason ?? null,
						score: day.exercisePoints,
					},
					study: {
						state: !day.study
							? ('empty' as const)
							: day.study.performed
								? ('done' as const)
								: ('skipped' as const),
						topic: day.study?.topic ?? null,
						media: day.study?.media ?? null,
						skipReason: day.study?.skipReason ?? null,
						score: day.studyPoints,
					},
				})),
			})),
		});

		return {
			filename: `journal-recap-${recap.from}-to-${recap.to}.xlsx`,
			buffer,
		};
	},

	/**
	 * Throws a 400 error if a date is invalid, in the future, or past the 03:00 WIB edit lock.
	 * @param date Target calendar date (`YYYY-MM-DD`).
	 */
	assertEditable(date: string) {
		if (!isValidDateString(date)) {
			throw new AppError('BAD_REQUEST', 'Invalid calendar date.');
		}
		const today = toWibDateString();
		if (date > today) {
			throw new AppError('BAD_REQUEST', 'Cannot edit a future journal date.');
		}
		if (!isEditableJournalDate(date)) {
			throw new AppError(
				'BAD_REQUEST',
				'Journal for this date is locked (read-only after 03:00 WIB next day).',
			);
		}
	},

	/**
	 * Creates the journal row with core worship defaults if absent and syncs check-in points.
	 * @param userId Authenticated user ID.
	 * @param date Target calendar date (`YYYY-MM-DD`).
	 * @param isEditable Whether edits are currently permitted.
	 * @returns Hydrated journal payload.
	 */
	async initializeAndSync(userId: string, date: string, isEditable: boolean) {
		const journalId = await db.transaction(async (tx) => {
			const id = await this.ensureJournalRow(tx, userId, date);
			await this.recomputeTotals(tx, userId, id, date);
			return id;
		});

		const hydrated = await db.query.journals.findFirst({
			where: { id: journalId },
			with: {
				checkin: true,
				worshipEntries: true,
				exerciseEntry: true,
				studyEntry: true,
			},
		});
		if (!hydrated) {
			throw new AppError('INTERNAL_SERVER_ERROR', 'Failed to load journal.');
		}

		return this.formatHydrated(hydrated, isEditable);
	},

	/**
	 * Inserts a habit journal row and default core worship entries if missing inside a transaction.
	 * @param tx Active Drizzle transaction.
	 * @param userId Authenticated user ID.
	 * @param date Target calendar date (`YYYY-MM-DD`).
	 * @returns Persisted journal UUID.
	 */
	async ensureJournalRow(
		tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
		userId: string,
		date: string,
	) {
		const [existing] = await tx
			.select({ id: journals.id })
			.from(journals)
			.where(
				and(
					eq(journals.userId, userId),
					eq(journals.date, date),
					eq(journals.type, 'habit'),
				),
			)
			.limit(1);

		if (existing) {
			return existing.id;
		}

		const [inserted] = await tx
			.insert(journals)
			.values({ userId, date, type: 'habit' })
			.onConflictDoNothing()
			.returning({ id: journals.id });

		if (inserted) {
			await tx.insert(journalWorshipEntries).values(
				JOURNAL_CORE_WORSHIP.map((item) => ({
					journalId: inserted.id,
					name: item.name,
					isCore: true,
					completed: false,
					points: 0,
				})),
			);
			return inserted.id;
		}

		const [reread] = await tx
			.select({ id: journals.id })
			.from(journals)
			.where(
				and(
					eq(journals.userId, userId),
					eq(journals.date, date),
					eq(journals.type, 'habit'),
				),
			)
			.limit(1);

		if (!reread) {
			throw new AppError(
				'INTERNAL_SERVER_ERROR',
				'Failed to initialize journal.',
			);
		}
		return reread.id;
	},

	/**
	 * Recomputes journal totals from check-in and module entries, applying delta XP to `xp_logs` and `users.xp`.
	 * @param tx Active Drizzle transaction.
	 * @param userId Owner user ID.
	 * @param journalId Target journal UUID.
	 * @param date Target calendar date (`YYYY-MM-DD`).
	 */
	async recomputeTotals(
		tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
		userId: string,
		journalId: string,
		date: string,
	) {
		const [[journal], [checkin], worshipRows, [exercise], [study]] =
			await Promise.all([
				tx
					.select({ xpEarned: journals.xpEarned })
					.from(journals)
					.where(eq(journals.id, journalId))
					.limit(1),
				tx
					.select({ id: checkins.id, points: checkins.points })
					.from(checkins)
					.where(and(eq(checkins.userId, userId), eq(checkins.date, date)))
					.limit(1),
				tx
					.select({ points: journalWorshipEntries.points })
					.from(journalWorshipEntries)
					.where(eq(journalWorshipEntries.journalId, journalId)),
				tx
					.select({ points: journalExerciseEntries.points })
					.from(journalExerciseEntries)
					.where(eq(journalExerciseEntries.journalId, journalId))
					.limit(1),
				tx
					.select({ points: journalStudyEntries.points })
					.from(journalStudyEntries)
					.where(eq(journalStudyEntries.journalId, journalId))
					.limit(1),
			]);

		const checkinPoints = checkin?.points ?? 0;
		const worshipPoints = worshipRows.reduce((sum, row) => sum + row.points, 0);
		const exercisePoints = exercise?.points ?? 0;
		const studyPoints = study?.points ?? 0;
		const totalPoints =
			checkinPoints + worshipPoints + exercisePoints + studyPoints;
		const multiplier = await getActiveMultiplier('journal');
		const xpEarned = applyEventMultiplier(
			computeJournalXp(totalPoints),
			multiplier,
		);
		const deltaXp = xpEarned - (journal?.xpEarned ?? 0);

		await tx
			.update(journals)
			.set({
				checkinId: checkin?.id ?? null,
				checkinPoints,
				totalPoints,
				xpEarned,
				multiplier: multiplier.toFixed(2),
				updatedAt: new Date(),
			})
			.where(eq(journals.id, journalId));

		if (deltaXp !== 0) {
			await tx.insert(xpLogs).values({
				userId,
				sourceType: 'journal',
				sourceId: journalId,
				amount: deltaXp,
				description: `Habit journal XP adjustment (${date})`,
			});
			await tx
				.update(users)
				.set({
					xp: sql`${users.xp} + ${deltaXp}`,
					updatedAt: new Date(),
				})
				.where(eq(users.id, userId));
		}
	},

	/**
	 * Formats a relational journal record with editability and module score breakdown.
	 * @param row Hydrated Drizzle journal record.
	 * @param isEditable Whether edits are currently permitted.
	 * @returns Response-ready journal payload.
	 */
	formatHydrated(row: HydratedJournalRow, isEditable: boolean) {
		const worship = row.worshipEntries.reduce(
			(sum, entry) => sum + entry.points,
			0,
		);
		const exercise = row.exerciseEntry?.points ?? 0;
		const study = row.studyEntry?.points ?? 0;

		return {
			id: row.id,
			userId: row.userId,
			date: row.date,
			type: row.type,
			checkinId: row.checkinId,
			checkinPoints: row.checkinPoints,
			totalPoints: row.totalPoints,
			xpEarned: row.xpEarned,
			multiplier: row.multiplier,
			createdAt: row.createdAt,
			updatedAt: row.updatedAt,
			isEditable,
			checkin: row.checkin,
			worshipEntries: row.worshipEntries,
			exerciseEntry: row.exerciseEntry,
			studyEntry: row.studyEntry,
			breakdown: {
				checkin: row.checkinPoints,
				worship,
				exercise,
				study,
			},
		};
	},
};

interface HydratedJournalRow extends Journal {
	checkin: Checkin | null;
	worshipEntries: JournalWorshipEntry[];
	exerciseEntry: JournalExerciseEntry | null;
	studyEntry: JournalStudyEntry | null;
}
