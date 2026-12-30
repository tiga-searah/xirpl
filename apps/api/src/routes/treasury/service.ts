import {
	and,
	asc,
	count,
	eq,
	gte,
	inArray,
	isNull,
	lte,
	type SQL,
	sql,
} from 'drizzle-orm';
import {
	TREASURY_DEFAULT_KAS_DAY,
	TREASURY_DEFAULT_WEEKLY_FEE,
} from '#lib/constants';
import { db } from '#lib/db/index';
import { users } from '#lib/db/schema/auth';
import { holidays } from '#lib/db/schema/checkins';
import { xpLogs } from '#lib/db/schema/gamification';
import {
	treasuryDueAllocations,
	treasuryDues,
	treasurySettings,
	treasuryTransactions,
	treasuryWeekOverrides,
} from '#lib/db/schema/treasury';
import {
	adjustUserStats,
	evaluateGamification,
} from '#lib/gamification/engine';
import { AppError } from '#lib/utils/errors';
import {
	isValidDateString,
	isWeekendDate,
	toWibDateString,
} from '#lib/utils/time';
import {
	compareIsoWeek,
	computeDuesXp,
	getDateForDayInIsoWeek,
	getDueDeadlineDate,
	getIsoWeek,
	getIsoWeekEndDate,
	getIsoWeekStartDate,
	isDuesPaymentOnTime,
	isNoKasWeek,
	isValidIsoWeek,
	listIsoWeeksInMonth,
	listIsoWeeksInRange,
} from '#lib/utils/treasury';
import { buildTreasuryWorkbook } from '#lib/utils/xlsx/treasury-recap';
import type {
	CreateTransactionInput,
	ExportTreasuryQuery,
	ListDuesQuery,
	ListTransactionsQuery,
	SummaryQuery,
	UpdateSettingsInput,
	UpdateTransactionInput,
	UpsertWeekOverrideInput,
} from './model';

export const Treasury = {
	/**
	 * Fetches or lazily initializes the singleton `treasury_settings` row.
	 * @param tx Optional Drizzle transaction or root `db`.
	 */
	async getOrInitSettings(
		tx: typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0] = db,
	) {
		const [existing] = await tx
			.select()
			.from(treasurySettings)
			.where(eq(treasurySettings.id, 1))
			.limit(1);
		if (existing) {
			return existing;
		}

		const [created] = await tx
			.insert(treasurySettings)
			.values({
				id: 1,
				weeklyFee: TREASURY_DEFAULT_WEEKLY_FEE,
				startDate: toWibDateString(),
				kasDay: TREASURY_DEFAULT_KAS_DAY,
			})
			.onConflictDoNothing()
			.returning();

		if (created) {
			return created;
		}

		const [refetched] = await tx
			.select()
			.from(treasurySettings)
			.where(eq(treasurySettings.id, 1))
			.limit(1);
		if (!refetched) {
			throw new AppError(
				'INTERNAL_SERVER_ERROR',
				'Failed to initialize treasury settings.',
			);
		}
		return refetched;
	},

	/**
	 * Checks whether a transaction qualifies as a student weekly dues payment.
	 * @param type Transaction type.
	 * @param incomeSource Optional income source enum (`dues` or `external`).
	 * @param userId Optional linked student UUID.
	 */
	isDuesTransaction(
		type: 'income' | 'expense',
		incomeSource: 'dues' | 'external' | null | undefined,
		userId: string | null | undefined,
	) {
		return type === 'income' && incomeSource === 'dues' && Boolean(userId);
	},

	/**
	 * Ensures weekly due rows exist for a student from `max(settings.startDate, user.createdAt)`
	 * through `throughDate`, then deterministically allocates all `Kas Mingguan` income
	 * transactions FIFO across chronological dues, syncing statuses, `paidAt`, and delta XP.
	 * @param tx Active Drizzle transaction.
	 * @param userId Target student UUID.
	 * @param throughDate Upper bound WIB date (`YYYY-MM-DD`) to materialize dues through.
	 */
	async recomputeStudentDues(
		tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
		userId: string,
		throughDate = toWibDateString(),
	) {
		const [settings, [student], overrides] = await Promise.all([
			this.getOrInitSettings(tx),
			tx
				.select({ id: users.id, createdAt: users.createdAt })
				.from(users)
				.where(eq(users.id, userId))
				.limit(1),
			tx.select().from(treasuryWeekOverrides),
		]);

		if (!student) {
			throw new AppError('NOT_FOUND', 'Student not found.');
		}

		const joinedDate = toWibDateString(student.createdAt);
		const startDate =
			settings.startDate > joinedDate ? settings.startDate : joinedDate;
		const candidateWeeks = listIsoWeeksInRange(startDate, throughDate);
		const firstCandidate = candidateWeeks[0];
		const lastCandidate = candidateWeeks.at(-1);
		const rangeStart = firstCandidate
			? getIsoWeekStartDate(firstCandidate.year, firstCandidate.week)
			: startDate;
		const rangeEnd = lastCandidate
			? getIsoWeekEndDate(lastCandidate.year, lastCandidate.week)
			: throughDate;

		const holidayRows =
			candidateWeeks.length > 0
				? await tx
						.select({ date: holidays.date })
						.from(holidays)
						.where(
							and(gte(holidays.date, rangeStart), lte(holidays.date, rangeEnd)),
						)
				: [];
		const holidayDates = new Set(holidayRows.map((row) => row.date));
		const requiredWeeks = candidateWeeks.filter(
			(w) => !isNoKasWeek(w.year, w.week, holidayDates),
		);

		if (requiredWeeks.length > 0) {
			await tx
				.insert(treasuryDues)
				.values(
					requiredWeeks.map((item) => ({
						userId,
						periodYear: item.year,
						periodWeek: item.week,
						amountDue: settings.weeklyFee,
						amountPaid: 0,
						status: 'unpaid' as const,
						paidAt: null,
						xpEarned: 0,
					})),
				)
				.onConflictDoNothing({
					target: [
						treasuryDues.userId,
						treasuryDues.periodYear,
						treasuryDues.periodWeek,
					],
				});
		}

		const [rawDues, duesTxs] = await Promise.all([
			tx.select().from(treasuryDues).where(eq(treasuryDues.userId, userId)),
			tx
				.select()
				.from(treasuryTransactions)
				.where(
					and(
						eq(treasuryTransactions.userId, userId),
						eq(treasuryTransactions.type, 'income'),
						eq(treasuryTransactions.incomeSource, 'dues'),
					),
				)
				.orderBy(
					asc(treasuryTransactions.transactionDate),
					asc(treasuryTransactions.createdAt),
				),
		]);

		// Remove dues rows belonging to weeks that became automatic "No Kas Weeks".
		const noKasDues = rawDues.filter((d) =>
			isNoKasWeek(d.periodYear, d.periodWeek, holidayDates),
		);
		if (noKasDues.length > 0) {
			const noKasDueIds = noKasDues.map((d) => d.id);
			let revokedXp = 0;
			let revokedPaid = 0;
			let revokedOnTime = 0;
			for (const due of noKasDues) {
				if (due.xpEarned !== 0) {
					revokedXp -= due.xpEarned;
					await tx.insert(xpLogs).values({
						userId,
						sourceType: 'treasury_due',
						sourceId: due.id,
						amount: -due.xpEarned,
						description: `Adjusted kas XP for holiday week ${due.periodYear}-W${String(due.periodWeek).padStart(2, '0')}`,
					});
				}
				if (due.status === 'paid') {
					revokedPaid -= 1;
					if (due.xpEarned > 5) revokedOnTime -= 1;
				}
			}
			await tx
				.delete(treasuryDueAllocations)
				.where(inArray(treasuryDueAllocations.dueId, noKasDueIds));
			await tx
				.delete(treasuryDues)
				.where(inArray(treasuryDues.id, noKasDueIds));
			if (revokedXp !== 0) {
				await tx
					.update(users)
					.set({ xp: sql`greatest(0, ${users.xp} + ${revokedXp})` })
					.where(eq(users.id, userId));
			}
			if (revokedPaid !== 0 || revokedOnTime !== 0) {
				await adjustUserStats(
					userId,
					{ paidDuesCount: revokedPaid, onTimeDuesCount: revokedOnTime },
					tx,
				);
			}
		}

		const allDues =
			noKasDues.length > 0
				? rawDues.filter(
						(d) => !isNoKasWeek(d.periodYear, d.periodWeek, holidayDates),
					)
				: rawDues;

		const sortedDues = [...allDues].sort((a, b) =>
			compareIsoWeek(
				{ year: a.periodYear, week: a.periodWeek },
				{ year: b.periodYear, week: b.periodWeek },
			),
		);
		const overrideByKey = new Map(
			overrides.map((o) => [`${o.periodYear}-W${o.periodWeek}`, o.kasDate]),
		);

		const dueIds = sortedDues.map((d) => d.id);
		if (dueIds.length > 0) {
			await tx
				.delete(treasuryDueAllocations)
				.where(inArray(treasuryDueAllocations.dueId, dueIds));
		}

		const remainingDueById = new Map(
			sortedDues.map((d) => [d.id, d.amountDue]),
		);
		const paidByDueId = new Map<string, number>();
		const coveringTxByDueId = new Map<
			string,
			{ transactionDate: string; createdAt: Date }
		>();
		const allocationValues: Array<{
			transactionId: string;
			dueId: string;
			amount: number;
		}> = [];

		let creditBalance = 0;
		let dueIndex = 0;

		for (const payment of duesTxs) {
			let remainingPayment = payment.amount;
			while (remainingPayment > 0 && dueIndex < sortedDues.length) {
				const target = sortedDues[dueIndex];
				if (!target) break;
				const needed = remainingDueById.get(target.id) ?? 0;
				if (needed <= 0) {
					dueIndex += 1;
					continue;
				}
				const applied = Math.min(remainingPayment, needed);
				allocationValues.push({
					transactionId: payment.id,
					dueId: target.id,
					amount: applied,
				});
				remainingPayment -= applied;
				remainingDueById.set(target.id, needed - applied);
				paidByDueId.set(target.id, (paidByDueId.get(target.id) ?? 0) + applied);
				if (needed - applied === 0) {
					coveringTxByDueId.set(target.id, {
						transactionDate: payment.transactionDate,
						createdAt: payment.createdAt,
					});
					dueIndex += 1;
				}
			}
			creditBalance += remainingPayment;
		}

		if (allocationValues.length > 0) {
			await tx.insert(treasuryDueAllocations).values(allocationValues);
		}

		let totalXpDelta = 0;
		let newlyPaidCount = 0;
		let newlyOnTimeCount = 0;
		let paidDelta = 0;
		let onTimeDelta = 0;

		for (const due of sortedDues) {
			const newAmountPaid = paidByDueId.get(due.id) ?? 0;
			const newStatus =
				newAmountPaid >= due.amountDue
					? ('paid' as const)
					: newAmountPaid > 0
						? ('partial' as const)
						: ('unpaid' as const);
			const coveringTx = coveringTxByDueId.get(due.id);
			const overrideKasDate =
				overrideByKey.get(`${due.periodYear}-W${due.periodWeek}`) ?? null;
			const newPaidAt =
				newStatus === 'paid'
					? new Date(
							`${coveringTx?.transactionDate ?? throughDate}T12:00:00.000+07:00`,
						)
					: null;
			const newXp =
				newStatus === 'paid' && coveringTx
					? computeDuesXp(
							due.periodYear,
							due.periodWeek,
							coveringTx.transactionDate,
							overrideKasDate,
						)
					: 0;
			const wasOnTime = due.status === 'paid' && due.xpEarned > 5;
			const isNowOnTime =
				newStatus === 'paid' &&
				Boolean(
					coveringTx &&
						isDuesPaymentOnTime(
							due.periodYear,
							due.periodWeek,
							coveringTx.transactionDate,
							overrideKasDate,
						),
				);

			if (due.status !== 'paid' && newStatus === 'paid') {
				newlyPaidCount += 1;
				paidDelta += 1;
				if (isNowOnTime) {
					newlyOnTimeCount += 1;
					onTimeDelta += 1;
				}
			} else if (due.status === 'paid' && newStatus !== 'paid') {
				paidDelta -= 1;
				if (wasOnTime) onTimeDelta -= 1;
			} else if (due.status === 'paid' && newStatus === 'paid') {
				if (!wasOnTime && isNowOnTime) onTimeDelta += 1;
				if (wasOnTime && !isNowOnTime) onTimeDelta -= 1;
			}

			const xpDelta = newXp - due.xpEarned;
			if (
				due.amountPaid !== newAmountPaid ||
				due.status !== newStatus ||
				due.xpEarned !== newXp ||
				(due.paidAt?.getTime() ?? null) !== (newPaidAt?.getTime() ?? null)
			) {
				await tx
					.update(treasuryDues)
					.set({
						amountPaid: newAmountPaid,
						status: newStatus,
						paidAt: newPaidAt,
						xpEarned: newXp,
					})
					.where(eq(treasuryDues.id, due.id));
			}

			if (xpDelta !== 0) {
				totalXpDelta += xpDelta;
				await tx.insert(xpLogs).values({
					userId,
					sourceType: 'treasury_due',
					sourceId: due.id,
					amount: xpDelta,
					description:
						xpDelta > 0
							? `Paid kas ${due.periodYear}-W${String(due.periodWeek).padStart(2, '0')} (${isNowOnTime ? 'on time' : 'late'})`
							: `Adjusted kas XP for ${due.periodYear}-W${String(due.periodWeek).padStart(2, '0')}`,
				});
			}
		}

		if (totalXpDelta !== 0) {
			await tx
				.update(users)
				.set({ xp: sql`greatest(0, ${users.xp} + ${totalXpDelta})` })
				.where(eq(users.id, userId));
		}

		if (paidDelta !== 0 || onTimeDelta !== 0) {
			await adjustUserStats(
				userId,
				{
					paidDuesCount: paidDelta,
					onTimeDuesCount: onTimeDelta,
				},
				tx,
			);
		}

		return {
			creditBalance,
			newlyPaidCount,
			newlyOnTimeCount,
			newlyPaidWeeks: sortedDues
				.filter((d) => {
					const paid = paidByDueId.get(d.id) ?? 0;
					return d.status !== 'paid' && paid >= d.amountDue;
				})
				.map((d) => ({
					periodYear: d.periodYear,
					periodWeek: d.periodWeek,
					isOnTime: Boolean(
						coveringTxByDueId.get(d.id) &&
							isDuesPaymentOnTime(
								d.periodYear,
								d.periodWeek,
								coveringTxByDueId.get(d.id)?.transactionDate ?? throughDate,
								overrideByKey.get(`${d.periodYear}-W${d.periodWeek}`) ?? null,
							),
					),
				})),
			allocations: allocationValues.map((alloc) => {
				const due = sortedDues.find((d) => d.id === alloc.dueId);
				const paid = due ? (paidByDueId.get(due.id) ?? 0) : 0;
				const status =
					due && paid >= due.amountDue
						? ('paid' as const)
						: paid > 0
							? ('partial' as const)
							: ('unpaid' as const);
				return {
					transactionId: alloc.transactionId,
					dueId: alloc.dueId,
					periodYear: due?.periodYear ?? 0,
					periodWeek: due?.periodWeek ?? 0,
					amount: alloc.amount,
					status,
				};
			}),
		};
	},

	/**
	 * Computes treasury summary totals, dues vs other income, and current-week payment counts.
	 * @param query Optional inclusive `from` and `to` date bounds.
	 */
	async getSummary(query: SummaryQuery) {
		this.validateDateRange(query.from, query.to);

		const conditions: SQL[] = [];
		if (query.from) {
			conditions.push(gte(treasuryTransactions.transactionDate, query.from));
		}
		if (query.to) {
			conditions.push(lte(treasuryTransactions.transactionDate, query.to));
		}
		const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
		const today = toWibDateString();
		const currentWeek = getIsoWeek(today);

		const [rows, settings, [override], [studentCountRow], currentDues] =
			await Promise.all([
				db
					.select({
						type: treasuryTransactions.type,
						incomeSource: treasuryTransactions.incomeSource,
						userId: treasuryTransactions.userId,
						amount: treasuryTransactions.amount,
					})
					.from(treasuryTransactions)
					.where(whereClause),
				this.getOrInitSettings(),
				db
					.select()
					.from(treasuryWeekOverrides)
					.where(
						and(
							eq(treasuryWeekOverrides.periodYear, currentWeek.year),
							eq(treasuryWeekOverrides.periodWeek, currentWeek.week),
						),
					)
					.limit(1),
				db
					.select({ total: count() })
					.from(users)
					.where(and(eq(users.role, 'student'), isNull(users.deletedAt))),
				db
					.select({ status: treasuryDues.status })
					.from(treasuryDues)
					.where(
						and(
							eq(treasuryDues.periodYear, currentWeek.year),
							eq(treasuryDues.periodWeek, currentWeek.week),
						),
					),
			]);

		let duesIncome = 0;
		let otherIncome = 0;
		let totalExpense = 0;
		for (const row of rows) {
			if (row.type === 'expense') {
				totalExpense += row.amount;
			} else if (
				this.isDuesTransaction(row.type, row.incomeSource, row.userId)
			) {
				duesIncome += row.amount;
			} else {
				otherIncome += row.amount;
			}
		}

		const totalIncome = duesIncome + otherIncome;
		const activeStudents = Number(studentCountRow?.total ?? 0);
		const paidCount = currentDues.filter((d) => d.status === 'paid').length;
		const partialCount = currentDues.filter(
			(d) => d.status === 'partial',
		).length;
		const kasDate =
			override?.kasDate ??
			getDateForDayInIsoWeek(
				currentWeek.year,
				currentWeek.week,
				settings.kasDay,
			);
		const deadlineDate = getDueDeadlineDate(
			currentWeek.year,
			currentWeek.week,
			kasDate,
		);

		return {
			totalIncome,
			duesIncome,
			otherIncome,
			totalExpense,
			balance: totalIncome - totalExpense,
			weeklyFee: settings.weeklyFee,
			startDate: settings.startDate,
			kasDay: settings.kasDay,
			currentWeek: {
				year: currentWeek.year,
				week: currentWeek.week,
				kasDate,
				deadlineDate,
				paidCount,
				partialCount,
				unpaidCount: Math.max(0, activeStudents - paidCount - partialCount),
			},
			from: query.from ?? null,
			to: query.to ?? null,
		};
	},

	/**
	 * Lists paginated treasury ledger entries with optional filters and user summaries.
	 * @param query Pagination and filter parameters.
	 */
	async listTransactions(query: ListTransactionsQuery) {
		this.validateDateRange(query.from, query.to);

		const page = query.page ?? 1;
		const limit = query.limit ?? 20;
		const offset = (page - 1) * limit;

		const conditions: SQL[] = [];
		if (query.type) conditions.push(eq(treasuryTransactions.type, query.type));
		if (query.incomeSource) {
			conditions.push(
				eq(treasuryTransactions.incomeSource, query.incomeSource),
			);
		}
		if (query.userId) {
			conditions.push(eq(treasuryTransactions.userId, query.userId));
		}
		if (query.from) {
			conditions.push(gte(treasuryTransactions.transactionDate, query.from));
		}
		if (query.to) {
			conditions.push(lte(treasuryTransactions.transactionDate, query.to));
		}
		const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

		const [[countRow], rows] = await Promise.all([
			db
				.select({ total: count() })
				.from(treasuryTransactions)
				.where(whereClause),
			db.query.treasuryTransactions.findMany({
				...(query.type ||
				query.incomeSource ||
				query.userId ||
				query.from ||
				query.to
					? {
							where: {
								...(query.type ? { type: query.type } : {}),
								...(query.incomeSource
									? { incomeSource: query.incomeSource }
									: {}),
								...(query.userId ? { userId: query.userId } : {}),
								...(query.from || query.to
									? {
											transactionDate: {
												...(query.from ? { gte: query.from } : {}),
												...(query.to ? { lte: query.to } : {}),
											},
										}
									: {}),
							},
						}
					: {}),
				with: {
					student: {
						columns: {
							id: true,
							username: true,
							displayName: true,
							avatarUrl: true,
						},
					},
					recorder: {
						columns: { id: true, username: true, displayName: true },
					},
				},
				orderBy: { transactionDate: 'desc', createdAt: 'desc' },
				limit,
				offset,
			}),
		]);

		const total = Number(countRow?.total ?? 0);
		return {
			data: rows.map((row) => ({
				id: row.id,
				type: row.type,
				incomeSource: row.incomeSource,
				amount: row.amount,
				title: row.title,
				description: row.description,
				userId: row.userId,
				transactionDate: row.transactionDate,
				recordedBy: row.recordedBy,
				createdAt: row.createdAt,
				student: row.student,
				recorder: row.recorder,
			})),
			meta: {
				page,
				limit,
				total,
				totalPages: Math.max(1, Math.ceil(total / limit)),
			},
		};
	},

	/**
	 * Records a new income or expense entry. When `type = 'income'` and `incomeSource = 'dues'`,
	 * requires `userId`, auto-generates `title`, sets `description = null`, and allocates FIFO across dues.
	 * @param recordedBy Authenticated user UUID recording the entry.
	 * @param input Validated transaction payload.
	 */
	async createTransaction(recordedBy: string, input: CreateTransactionInput) {
		const txDate = input.transactionDate ?? toWibDateString();
		if (!isValidDateString(txDate)) {
			throw new AppError('BAD_REQUEST', 'Invalid transaction date.');
		}

		const incomeSource =
			input.type === 'income' ? (input.incomeSource ?? null) : null;
		if (input.type === 'income' && !incomeSource) {
			throw new AppError(
				'BAD_REQUEST',
				'incomeSource is required for income transactions.',
			);
		}

		const isDues = input.type === 'income' && incomeSource === 'dues';
		if (isDues && !input.userId) {
			throw new AppError(
				'BAD_REQUEST',
				'userId is required for Dari Kas income transactions.',
			);
		}

		let studentDisplayName: string | null = null;
		if (input.userId) {
			const [student] = await db
				.select({ id: users.id, displayName: users.displayName })
				.from(users)
				.where(and(eq(users.id, input.userId), isNull(users.deletedAt)))
				.limit(1);
			if (!student) {
				throw new AppError('NOT_FOUND', 'Referenced user not found.');
			}
			studentDisplayName = student.displayName;
		}

		const title = isDues
			? `Kas Mingguan oleh ${studentDisplayName ?? 'Siswa'}`
			: (input.title?.trim() ?? '');
		if (!isDues && !title) {
			throw new AppError('BAD_REQUEST', 'title is required.');
		}
		const description = isDues ? null : input.description?.trim() || null;

		const result = await db.transaction(async (tx) => {
			const [created] = await tx
				.insert(treasuryTransactions)
				.values({
					type: input.type,
					incomeSource,
					amount: input.amount,
					title,
					description,
					userId: input.type === 'income' ? (input.userId ?? null) : null,
					transactionDate: txDate,
					recordedBy,
				})
				.returning();

			if (!created) {
				throw new AppError(
					'INTERNAL_SERVER_ERROR',
					'Failed to create transaction.',
				);
			}

			await adjustUserStats(recordedBy, { recordedTxCount: 1 }, tx);

			if (isDues && input.userId) {
				const recomputed = await this.recomputeStudentDues(
					tx,
					input.userId,
					toWibDateString(),
				);
				return {
					created,
					recomputed,
				};
			}

			return { created, recomputed: null };
		});

		const now = new Date();
		const recorderGamification = await evaluateGamification({
			type: 'treasury.transaction_recorded',
			userId: recordedBy,
			now,
		});

		if (
			result.recomputed &&
			result.recomputed.newlyPaidWeeks.length > 0 &&
			input.userId
		) {
			const latestPaidWeek = result.recomputed.newlyPaidWeeks.at(-1);
			const studentGamification = latestPaidWeek
				? await evaluateGamification({
						type: 'treasury.due_paid',
						userId: input.userId,
						periodYear: latestPaidWeek.periodYear,
						periodWeek: latestPaidWeek.periodWeek,
						isOnTime: latestPaidWeek.isOnTime,
						now,
					})
				: undefined;
			const gamification =
				input.userId === recordedBy
					? (studentGamification ?? recorderGamification)
					: recorderGamification;

			return {
				data: {
					...result.created,
					allocations: result.recomputed.allocations
						.filter((a) => a.transactionId === result.created.id)
						.map((a) => ({
							dueId: a.dueId,
							periodYear: a.periodYear,
							periodWeek: a.periodWeek,
							amount: a.amount,
							status: a.status,
						})),
					creditBalance: result.recomputed.creditBalance,
				},
				gamification,
			};
		}

		return {
			data: {
				...result.created,
				...(result.recomputed
					? {
							allocations: result.recomputed.allocations
								.filter((a) => a.transactionId === result.created.id)
								.map((a) => ({
									dueId: a.dueId,
									periodYear: a.periodYear,
									periodWeek: a.periodWeek,
									amount: a.amount,
									status: a.status,
								})),
							creditBalance: result.recomputed.creditBalance,
						}
					: {}),
			},
			gamification: recorderGamification,
		};
	},

	/**
	 * Updates an existing treasury transaction and recomputes FIFO allocations for affected students.
	 * @param id Target transaction UUID.
	 * @param input Partial update payload.
	 */
	async updateTransaction(id: string, input: UpdateTransactionInput) {
		if (
			input.transactionDate !== undefined &&
			!isValidDateString(input.transactionDate)
		) {
			throw new AppError('BAD_REQUEST', 'Invalid transaction date.');
		}

		if (input.userId) {
			const [student] = await db
				.select({ id: users.id })
				.from(users)
				.where(and(eq(users.id, input.userId), isNull(users.deletedAt)))
				.limit(1);
			if (!student) {
				throw new AppError('NOT_FOUND', 'Referenced user not found.');
			}
		}

		return db.transaction(async (tx) => {
			const [existing] = await tx
				.select()
				.from(treasuryTransactions)
				.where(eq(treasuryTransactions.id, id))
				.limit(1);

			if (!existing) {
				throw new AppError('NOT_FOUND', 'Transaction not found.');
			}

			const nextType = input.type ?? existing.type;
			const nextIncomeSource =
				nextType === 'expense'
					? null
					: input.incomeSource !== undefined
						? input.incomeSource
						: existing.incomeSource;
			if (nextType === 'income' && !nextIncomeSource) {
				throw new AppError(
					'BAD_REQUEST',
					'incomeSource is required for income transactions.',
				);
			}
			const nextUserId =
				nextType === 'expense'
					? null
					: input.userId !== undefined
						? input.userId
						: existing.userId;

			const nextIsDues = nextType === 'income' && nextIncomeSource === 'dues';
			if (nextIsDues && !nextUserId) {
				throw new AppError(
					'BAD_REQUEST',
					'userId is required for Dari Kas income transactions.',
				);
			}

			let nextTitle =
				input.title !== undefined
					? (input.title?.trim() ?? '')
					: existing.title;
			let nextDescription =
				input.description !== undefined
					? input.description?.trim() || null
					: existing.description;

			if (nextIsDues && nextUserId) {
				const [student] = await tx
					.select({ displayName: users.displayName })
					.from(users)
					.where(eq(users.id, nextUserId))
					.limit(1);
				if (!student) {
					throw new AppError('NOT_FOUND', 'Referenced user not found.');
				}
				nextTitle = `Kas Mingguan oleh ${student.displayName}`;
				nextDescription = null;
			} else if (!nextTitle) {
				throw new AppError('BAD_REQUEST', 'title is required.');
			}

			const [updated] = await tx
				.update(treasuryTransactions)
				.set({
					type: nextType,
					incomeSource: nextIncomeSource,
					...(input.amount !== undefined ? { amount: input.amount } : {}),
					title: nextTitle,
					description: nextDescription,
					userId: nextUserId,
					...(input.transactionDate !== undefined
						? { transactionDate: input.transactionDate }
						: {}),
				})
				.where(eq(treasuryTransactions.id, id))
				.returning();

			if (!updated) {
				throw new AppError('NOT_FOUND', 'Transaction not found.');
			}

			const affectedUserIds = new Set<string>();
			if (
				this.isDuesTransaction(
					existing.type,
					existing.incomeSource,
					existing.userId,
				) &&
				existing.userId
			) {
				affectedUserIds.add(existing.userId);
			}
			if (nextIsDues && nextUserId) {
				affectedUserIds.add(nextUserId);
			}

			const today = toWibDateString();
			let latestRecompute: Awaited<
				ReturnType<typeof this.recomputeStudentDues>
			> | null = null;
			for (const uid of affectedUserIds) {
				const rec = await this.recomputeStudentDues(tx, uid, today);
				if (uid === nextUserId) {
					latestRecompute = rec;
				}
			}

			return {
				...updated,
				...(latestRecompute
					? {
							allocations: latestRecompute.allocations
								.filter((a) => a.transactionId === updated.id)
								.map((a) => ({
									dueId: a.dueId,
									periodYear: a.periodYear,
									periodWeek: a.periodWeek,
									amount: a.amount,
									status: a.status,
								})),
							creditBalance: latestRecompute.creditBalance,
						}
					: {}),
			};
		});
	},

	/**
	 * Deletes a transaction and recomputes FIFO allocations/XP if it was a student dues payment.
	 * @param id Target transaction UUID.
	 */
	async deleteTransaction(id: string) {
		return db.transaction(async (tx) => {
			const [existing] = await tx
				.delete(treasuryTransactions)
				.where(eq(treasuryTransactions.id, id))
				.returning();

			if (!existing) {
				throw new AppError('NOT_FOUND', 'Transaction not found.');
			}

			const recomputedUserIds: string[] = [];
			if (
				this.isDuesTransaction(
					existing.type,
					existing.incomeSource,
					existing.userId,
				) &&
				existing.userId
			) {
				await this.recomputeStudentDues(tx, existing.userId, toWibDateString());
				recomputedUserIds.push(existing.userId);
			}

			return { id: existing.id, recomputedUserIds };
		});
	},

	/**
	 * Returns the read-only monthly dues matrix across active students with effective `kasDate`,
	 * allocation breakdown, and credit balance.
	 * @param query Optional `month` (`YYYY-MM`), `search`, and `status` filters.
	 */
	async getDuesMatrix(query: ListDuesQuery) {
		const today = toWibDateString();
		const targetMonth = query.month ?? today.slice(0, 7);
		const monthWeeks = listIsoWeeksInMonth(targetMonth);
		const settings = await this.getOrInitSettings();
		const startIsoWeek = getIsoWeek(settings.startDate);

		const activeStudents = await db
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

		const trimmedSearch = query.search?.trim().toLowerCase();
		const filteredStudents = trimmedSearch
			? activeStudents.filter(
					(s) =>
						s.displayName.toLowerCase().includes(trimmedSearch) ||
						s.username.toLowerCase().includes(trimmedSearch) ||
						(s.nis?.toLowerCase().includes(trimmedSearch) ?? false),
				)
			: activeStudents;

		const firstMonthWeek = monthWeeks[0];
		const lastMonthWeek = monthWeeks.at(-1);
		const monthRangeStart = firstMonthWeek
			? getIsoWeekStartDate(firstMonthWeek.year, firstMonthWeek.week)
			: `${targetMonth}-01`;
		const monthRangeEnd = lastMonthWeek
			? getIsoWeekEndDate(lastMonthWeek.year, lastMonthWeek.week)
			: `${targetMonth}-28`;

		const [overrides, allDuesRows, allKasTxs, monthHolidayRows] =
			await Promise.all([
				db.select().from(treasuryWeekOverrides),
				db.query.treasuryDues.findMany({
					with: {
						allocations: {
							with: {
								transaction: {
									columns: {
										id: true,
										transactionDate: true,
									},
								},
							},
						},
					},
				}),
				db
					.select({
						userId: treasuryTransactions.userId,
						amount: treasuryTransactions.amount,
					})
					.from(treasuryTransactions)
					.where(
						and(
							eq(treasuryTransactions.type, 'income'),
							eq(treasuryTransactions.incomeSource, 'dues'),
						),
					),
				db
					.select({ date: holidays.date })
					.from(holidays)
					.where(
						and(
							gte(holidays.date, monthRangeStart),
							lte(holidays.date, monthRangeEnd),
						),
					),
			]);
		const holidayDates = new Set(monthHolidayRows.map((row) => row.date));
		const noKasWeekKeys = new Set(
			monthWeeks
				.filter((w) => isNoKasWeek(w.year, w.week, holidayDates))
				.map((w) => `${w.year}-W${w.week}`),
		);

		const overrideMap = new Map(
			overrides.map((o) => [`${o.periodYear}-W${o.periodWeek}`, o]),
		);

		const duesByUser = new Map<string, typeof allDuesRows>();
		for (const row of allDuesRows) {
			const list = duesByUser.get(row.userId) ?? [];
			list.push(row);
			duesByUser.set(row.userId, list);
		}

		const totalPaidTxByUser = new Map<string, number>();
		for (const tx of allKasTxs) {
			if (!tx.userId) continue;
			totalPaidTxByUser.set(
				tx.userId,
				(totalPaidTxByUser.get(tx.userId) ?? 0) + tx.amount,
			);
		}

		// Lazily ensure rows for requested weeks exist (when week >= startDate and <= today)
		const missingRows: Array<{
			userId: string;
			periodYear: number;
			periodWeek: number;
			amountDue: number;
		}> = [];
		const currentWeek = getIsoWeek(today);
		for (const student of filteredStudents) {
			const joinedWeek = getIsoWeek(toWibDateString(student.createdAt));
			const minWeek =
				compareIsoWeek(startIsoWeek, joinedWeek) >= 0
					? startIsoWeek
					: joinedWeek;
			const userDues = duesByUser.get(student.id) ?? [];
			const existingKeys = new Set(
				userDues.map((d) => `${d.periodYear}-W${d.periodWeek}`),
			);
			for (const w of monthWeeks) {
				if (
					compareIsoWeek(w, minWeek) < 0 ||
					compareIsoWeek(w, currentWeek) > 0
				) {
					continue;
				}
				const key = `${w.year}-W${w.week}`;
				if (noKasWeekKeys.has(key)) continue;
				if (!existingKeys.has(key)) {
					missingRows.push({
						userId: student.id,
						periodYear: w.year,
						periodWeek: w.week,
						amountDue: settings.weeklyFee,
					});
				}
			}
		}

		if (missingRows.length > 0) {
			await db
				.insert(treasuryDues)
				.values(
					missingRows.map((m) => ({
						userId: m.userId,
						periodYear: m.periodYear,
						periodWeek: m.periodWeek,
						amountDue: m.amountDue,
						amountPaid: 0,
						status: 'unpaid' as const,
						xpEarned: 0,
					})),
				)
				.onConflictDoNothing({
					target: [
						treasuryDues.userId,
						treasuryDues.periodYear,
						treasuryDues.periodWeek,
					],
				});

			const affectedIds = [...new Set(missingRows.map((m) => m.userId))];
			await db.transaction(async (tx) => {
				for (const uid of affectedIds) {
					await this.recomputeStudentDues(tx, uid, today);
				}
			});

			const refreshed = await db.query.treasuryDues.findMany({
				where: { userId: { in: affectedIds } },
				with: {
					allocations: {
						with: {
							transaction: {
								columns: {
									id: true,
									transactionDate: true,
								},
							},
						},
					},
				},
			});
			for (const uid of affectedIds) {
				duesByUser.set(
					uid,
					refreshed.filter((r) => r.userId === uid),
				);
			}
		}

		const weeksMeta = monthWeeks
			.map((w) => {
				const key = `${w.year}-W${w.week}`;
				const ov = overrideMap.get(key);
				const kasDate =
					ov?.kasDate ??
					getDateForDayInIsoWeek(w.year, w.week, settings.kasDay);
				return {
					year: w.year,
					week: w.week,
					kasDate,
					deadlineDate: getDueDeadlineDate(w.year, w.week, kasDate),
					isOverride: Boolean(ov),
					isNoKasWeek: noKasWeekKeys.has(key),
					reason: ov?.reason ?? null,
				};
			})
			.filter((w) => w.kasDate.startsWith(targetMonth));
		const monthWeekKeys = new Set(weeksMeta.map((w) => `${w.year}-W${w.week}`));

		const students = filteredStudents
			.sort((a, b) => a.displayName.localeCompare(b.displayName))
			.map((student) => {
				const allUserDues = duesByUser.get(student.id) ?? [];
				const allocatedSum = allUserDues.reduce(
					(sum, d) => sum + d.amountPaid,
					0,
				);
				const totalTxSum = totalPaidTxByUser.get(student.id) ?? 0;
				const creditBalance = Math.max(0, totalTxSum - allocatedSum);
				const overdueUnpaid = allUserDues.filter((d) => {
					if (d.status === 'paid') return false;
					const kasDate =
						overrideMap.get(`${d.periodYear}-W${d.periodWeek}`)?.kasDate ??
						getDateForDayInIsoWeek(d.periodYear, d.periodWeek, settings.kasDay);
					return kasDate < today;
				});
				const unpaidWeeks = overdueUnpaid.length;
				const totalOwed = overdueUnpaid.reduce(
					(sum, d) => sum + Math.max(0, d.amountDue - d.amountPaid),
					0,
				);

				const monthDues = allUserDues
					.filter((d) => monthWeekKeys.has(`${d.periodYear}-W${d.periodWeek}`))
					.filter((d) => (query.status ? d.status === query.status : true))
					.sort((a, b) =>
						compareIsoWeek(
							{ year: a.periodYear, week: a.periodWeek },
							{ year: b.periodYear, week: b.periodWeek },
						),
					)
					.map((d) => ({
						id: d.id,
						periodYear: d.periodYear,
						periodWeek: d.periodWeek,
						amountDue: d.amountDue,
						amountPaid: d.amountPaid,
						status: d.status,
						paidAt: d.paidAt,
						xpEarned: d.xpEarned,
						allocations: d.allocations.map((a) => ({
							transactionId: a.transactionId,
							amount: a.amount,
							transactionDate: a.transaction?.transactionDate ?? '',
						})),
					}));

				return {
					user: {
						id: student.id,
						username: student.username,
						displayName: student.displayName,
						nis: student.nis,
						avatarUrl: student.avatarUrl,
					},
					creditBalance,
					unpaidWeeks,
					totalOwed,
					dues: monthDues,
				};
			})
			.filter((entry) => (query.status ? entry.dues.length > 0 : true));

		return {
			month: targetMonth,
			startDate: settings.startDate,
			weeklyFee: settings.weeklyFee,
			kasDay: settings.kasDay,
			weeks: weeksMeta,
			students,
		};
	},

	/**
	 * Fetches full weekly dues history and credit balance for a single student.
	 * @param userId Target student UUID.
	 */
	async getUserDues(userId: string) {
		const today = toWibDateString();
		const [settings, [student], overrides, duesRows, kasTxs] =
			await Promise.all([
				this.getOrInitSettings(),
				db
					.select({ id: users.id })
					.from(users)
					.where(and(eq(users.id, userId), isNull(users.deletedAt)))
					.limit(1),
				db.select().from(treasuryWeekOverrides),
				db.query.treasuryDues.findMany({
					where: { userId },
					with: {
						allocations: {
							with: {
								transaction: {
									columns: { id: true, transactionDate: true },
								},
							},
						},
					},
				}),
				db
					.select({ amount: treasuryTransactions.amount })
					.from(treasuryTransactions)
					.where(
						and(
							eq(treasuryTransactions.userId, userId),
							eq(treasuryTransactions.type, 'income'),
							eq(treasuryTransactions.incomeSource, 'dues'),
						),
					),
			]);

		if (!student) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		// Ensure dues rows are materialized through today for this student
		if (duesRows.length === 0) {
			await db.transaction((tx) =>
				this.recomputeStudentDues(tx, userId, today),
			);
		}

		const freshDues =
			duesRows.length === 0
				? await db.query.treasuryDues.findMany({
						where: { userId },
						with: {
							allocations: {
								with: {
									transaction: {
										columns: { id: true, transactionDate: true },
									},
								},
							},
						},
					})
				: duesRows;

		const overrideMap = new Map(
			overrides.map((o) => [`${o.periodYear}-W${o.periodWeek}`, o.kasDate]),
		);
		const sorted = [...freshDues].sort((a, b) =>
			compareIsoWeek(
				{ year: a.periodYear, week: a.periodWeek },
				{ year: b.periodYear, week: b.periodWeek },
			),
		);
		const allocatedSum = sorted.reduce((sum, d) => sum + d.amountPaid, 0);
		const totalPaid = kasTxs.reduce((sum, t) => sum + t.amount, 0);

		const overdueUnpaid = sorted.filter((d) => {
			if (d.status === 'paid') return false;
			const kasDate =
				overrideMap.get(`${d.periodYear}-W${d.periodWeek}`) ??
				getDateForDayInIsoWeek(d.periodYear, d.periodWeek, settings.kasDay);
			return kasDate < today;
		});

		return {
			startDate: settings.startDate,
			weeklyFee: settings.weeklyFee,
			kasDay: settings.kasDay,
			creditBalance: Math.max(0, totalPaid - allocatedSum),
			unpaidWeeks: overdueUnpaid.length,
			totalOwed: overdueUnpaid.reduce(
				(sum, d) => sum + Math.max(0, d.amountDue - d.amountPaid),
				0,
			),
			dues: sorted.map((d) => {
				const kasDate =
					overrideMap.get(`${d.periodYear}-W${d.periodWeek}`) ??
					getDateForDayInIsoWeek(d.periodYear, d.periodWeek, settings.kasDay);
				return {
					id: d.id,
					periodYear: d.periodYear,
					periodWeek: d.periodWeek,
					kasDate,
					deadlineDate: getDueDeadlineDate(d.periodYear, d.periodWeek, kasDate),
					amountDue: d.amountDue,
					amountPaid: d.amountPaid,
					status: d.status,
					paidAt: d.paidAt,
					xpEarned: d.xpEarned,
					allocations: d.allocations.map((a) => ({
						transactionId: a.transactionId,
						amount: a.amount,
						transactionDate: a.transaction?.transactionDate ?? '',
					})),
				};
			}),
		};
	},

	/**
	 * Sets or updates a custom `kasDate` override for an ISO week (may cross past Sunday).
	 * Recomputes on-time XP for students who already have payments allocated to that week.
	 * @param updatedBy Authenticated manager UUID.
	 * @param year ISO week year.
	 * @param week ISO week number.
	 * @param input Override `kasDate` and optional `reason`.
	 */
	async upsertWeekOverride(
		updatedBy: string,
		year: number,
		week: number,
		input: UpsertWeekOverrideInput,
	) {
		if (!isValidIsoWeek(year, week)) {
			throw new AppError('BAD_REQUEST', 'Invalid ISO week.');
		}
		if (!isValidDateString(input.kasDate)) {
			throw new AppError('BAD_REQUEST', 'Invalid kasDate.');
		}
		if (input.kasDate < getIsoWeekStartDate(year, week)) {
			throw new AppError(
				'BAD_REQUEST',
				'kasDate cannot be earlier than the Monday of that ISO week.',
			);
		}
		if (isWeekendDate(input.kasDate)) {
			throw new AppError(
				'BAD_REQUEST',
				'Hari kas tidak boleh jatuh pada hari Sabtu atau Minggu.',
			);
		}
		const [holidayHit] = await db
			.select({ name: holidays.name })
			.from(holidays)
			.where(eq(holidays.date, input.kasDate))
			.limit(1);
		if (holidayHit) {
			throw new AppError(
				'BAD_REQUEST',
				`Hari kas tidak boleh jatuh pada hari libur (${holidayHit.name}).`,
			);
		}

		const now = new Date();
		return db.transaction(async (tx) => {
			const [saved] = await tx
				.insert(treasuryWeekOverrides)
				.values({
					periodYear: year,
					periodWeek: week,
					kasDate: input.kasDate,
					reason: input.reason?.trim() ?? null,
					updatedBy,
					updatedAt: now,
				})
				.onConflictDoUpdate({
					target: [
						treasuryWeekOverrides.periodYear,
						treasuryWeekOverrides.periodWeek,
					],
					set: {
						kasDate: input.kasDate,
						reason: input.reason?.trim() ?? null,
						updatedBy,
						updatedAt: now,
					},
				})
				.returning();

			if (!saved) {
				throw new AppError(
					'INTERNAL_SERVER_ERROR',
					'Failed to save week override.',
				);
			}

			const affectedDues = await tx
				.select({ userId: treasuryDues.userId })
				.from(treasuryDues)
				.where(
					and(
						eq(treasuryDues.periodYear, year),
						eq(treasuryDues.periodWeek, week),
						eq(treasuryDues.status, 'paid'),
					),
				);
			const today = toWibDateString();
			for (const uid of new Set(affectedDues.map((d) => d.userId))) {
				await this.recomputeStudentDues(tx, uid, today);
			}

			return {
				periodYear: saved.periodYear,
				periodWeek: saved.periodWeek,
				kasDate: saved.kasDate,
				deadlineDate: getDueDeadlineDate(year, week, saved.kasDate),
				reason: saved.reason,
				updatedBy: saved.updatedBy,
				updatedAt: saved.updatedAt,
			};
		});
	},

	/**
	 * Deletes a custom `kasDate` override for an ISO week, reverting to `treasury_settings.kasDay`.
	 * @param year ISO week year.
	 * @param week ISO week number.
	 */
	async deleteWeekOverride(year: number, week: number) {
		if (!isValidIsoWeek(year, week)) {
			throw new AppError('BAD_REQUEST', 'Invalid ISO week.');
		}

		return db.transaction(async (tx) => {
			await tx
				.delete(treasuryWeekOverrides)
				.where(
					and(
						eq(treasuryWeekOverrides.periodYear, year),
						eq(treasuryWeekOverrides.periodWeek, week),
					),
				);

			const settings = await this.getOrInitSettings(tx);
			const affectedDues = await tx
				.select({ userId: treasuryDues.userId })
				.from(treasuryDues)
				.where(
					and(
						eq(treasuryDues.periodYear, year),
						eq(treasuryDues.periodWeek, week),
						eq(treasuryDues.status, 'paid'),
					),
				);
			const today = toWibDateString();
			for (const uid of new Set(affectedDues.map((d) => d.userId))) {
				await this.recomputeStudentDues(tx, uid, today);
			}

			const kasDate = getDateForDayInIsoWeek(year, week, settings.kasDay);
			return {
				periodYear: year,
				periodWeek: week,
				kasDate,
				deadlineDate: getDueDeadlineDate(year, week, kasDate),
				reset: true as const,
			};
		});
	},

	/**
	 * Updates singleton treasury settings (`weeklyFee`, `startDate`, `kasDay`).
	 * @param updatedBy Authenticated manager UUID.
	 * @param input Partial settings payload.
	 */
	async updateSettings(updatedBy: string, input: UpdateSettingsInput) {
		if (input.startDate !== undefined && !isValidDateString(input.startDate)) {
			throw new AppError('BAD_REQUEST', 'Invalid startDate.');
		}
		if (input.kasDay === 'saturday' || input.kasDay === 'sunday') {
			throw new AppError(
				'BAD_REQUEST',
				'Hari kas rutin tidak boleh hari Sabtu atau Minggu.',
			);
		}

		const current = await this.getOrInitSettings();
		const [updated] = await db
			.insert(treasurySettings)
			.values({
				id: 1,
				weeklyFee: input.weeklyFee ?? current.weeklyFee,
				startDate: input.startDate ?? current.startDate,
				kasDay: input.kasDay ?? current.kasDay,
				updatedBy,
				updatedAt: new Date(),
			})
			.onConflictDoUpdate({
				target: treasurySettings.id,
				set: {
					...(input.weeklyFee !== undefined
						? { weeklyFee: input.weeklyFee }
						: {}),
					...(input.startDate !== undefined
						? { startDate: input.startDate }
						: {}),
					...(input.kasDay !== undefined ? { kasDay: input.kasDay } : {}),
					updatedBy,
					updatedAt: new Date(),
				},
			})
			.returning();

		if (!updated) {
			throw new AppError(
				'INTERNAL_SERVER_ERROR',
				'Failed to update treasury settings.',
			);
		}
		return updated;
	},

	/**
	 * Builds and returns an OOXML `.xlsx` treasury recap response.
	 * @param query Optional inclusive `from` and `to` date bounds.
	 */
	async exportRecap(query: ExportTreasuryQuery) {
		this.validateDateRange(query.from, query.to);

		const [summary, txRows] = await Promise.all([
			this.getSummary(query),
			db.query.treasuryTransactions.findMany({
				...(query.from || query.to
					? {
							where: {
								transactionDate: {
									...(query.from ? { gte: query.from } : {}),
									...(query.to ? { lte: query.to } : {}),
								},
							},
						}
					: {}),
				with: {
					student: { columns: { displayName: true } },
					recorder: { columns: { displayName: true } },
				},
				orderBy: { transactionDate: 'asc', createdAt: 'asc' },
			}),
		]);

		const buffer = buildTreasuryWorkbook({
			from: query.from ?? null,
			to: query.to ?? null,
			totalIncome: summary.totalIncome,
			totalExpenses: summary.totalExpense,
			balance: summary.balance,
			weeklyFee: summary.weeklyFee,
			transactions: txRows.map((row) => ({
				transactionDate: row.transactionDate,
				type: row.type,
				incomeSource: row.incomeSource,
				amount: row.amount,
				title: row.title,
				description: row.description,
				studentName: row.student?.displayName ?? null,
				recordedByName: row.recorder?.displayName ?? null,
			})),
		});

		const suffix =
			query.from && query.to
				? `${query.from}-to-${query.to}`
				: (query.from ?? query.to ?? 'all');

		return new Response(new Uint8Array(buffer), {
			headers: {
				'content-type':
					'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
				'content-disposition': `attachment; filename="treasury-recap-${suffix}.xlsx"`,
			},
		});
	},

	/**
	 * Recomputes weekly dues for all active students (used when holidays change No Kas Weeks).
	 * @param throughDate Upper bound WIB date (`YYYY-MM-DD`).
	 */
	async recomputeAllActiveStudentsDues(throughDate = toWibDateString()) {
		const activeStudents = await db
			.select({ id: users.id })
			.from(users)
			.where(and(eq(users.role, 'student'), isNull(users.deletedAt)));
		if (activeStudents.length === 0) return;
		await db.transaction(async (tx) => {
			for (const student of activeStudents) {
				await this.recomputeStudentDues(tx, student.id, throughDate);
			}
		});
	},

	/**
	 * Validates optional `from`/`to` YYYY-MM-DD query bounds.
	 * @param from Optional start date.
	 * @param to Optional end date.
	 */
	validateDateRange(from?: string, to?: string) {
		if (from && !isValidDateString(from)) {
			throw new AppError('BAD_REQUEST', 'Invalid from date.');
		}
		if (to && !isValidDateString(to)) {
			throw new AppError('BAD_REQUEST', 'Invalid to date.');
		}
		if (from && to && from > to) {
			throw new AppError('BAD_REQUEST', 'from date cannot be after to date.');
		}
	},
};
