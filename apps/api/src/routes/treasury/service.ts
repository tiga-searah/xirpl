import { and, count, eq, gte, isNull, lte, type SQL, sql } from 'drizzle-orm';
import { TREASURY_DEFAULT_WEEKLY_FEE } from '../../lib/constants';
import { db } from '../../lib/db';
import { users } from '../../lib/db/schema/auth';
import { xpLogs } from '../../lib/db/schema/gamification';
import {
	treasuryDues,
	treasurySettings,
	treasuryTransactions,
} from '../../lib/db/schema/treasury';
import {
	adjustUserStats,
	evaluateGamification,
} from '../../lib/gamification/engine';
import { AppError } from '../../lib/utils/errors';
import { isValidDateString, toWibDateString } from '../../lib/utils/time';
import {
	computeDuesXp,
	getIsoWeek,
	getIsoWeekEndDate,
	isDuesPaymentOnTime,
	isValidIsoWeek,
} from '../../lib/utils/treasury';
import type {
	CreateTransactionInput,
	ExportTreasuryQuery,
	ListDuesQuery,
	ListTransactionsQuery,
	SummaryQuery,
	UpdateTransactionInput,
} from './model';
import { buildTreasuryWorkbook } from './xlsx/treasury-recap';

export const Treasury = {
	/**
	 * Reads the singleton treasury settings row without mutating the database.
	 */
	async getSettings() {
		const [row] = await db
			.select()
			.from(treasurySettings)
			.where(eq(treasurySettings.id, 1))
			.limit(1);

		return (
			row ?? {
				id: 1,
				weeklyFee: TREASURY_DEFAULT_WEEKLY_FEE,
				updatedBy: null,
				updatedAt: null,
			}
		);
	},

	/**
	 * Updates the singleton weekly dues fee (`treasury_settings.id = 1`).
	 * @param actorId Authenticated manager UUID.
	 * @param weeklyFee Non-negative weekly fee amount in IDR.
	 */
	async updateSettings(actorId: string, weeklyFee: number) {
		const now = new Date();
		const [saved] = await db
			.insert(treasurySettings)
			.values({
				id: 1,
				weeklyFee,
				updatedBy: actorId,
				updatedAt: now,
			})
			.onConflictDoUpdate({
				target: treasurySettings.id,
				set: {
					weeklyFee,
					updatedBy: actorId,
					updatedAt: now,
				},
			})
			.returning();

		if (!saved) {
			throw new AppError(
				'INTERNAL_SERVER_ERROR',
				'Failed to save treasury settings.',
			);
		}

		return saved;
	},

	/**
	 * Computes total income, expenses, and net balance for an optional date range.
	 * @param query Optional `from` and `to` calendar dates (`YYYY-MM-DD`).
	 */
	async getSummary(query: SummaryQuery) {
		this.validateDateRange(query.from, query.to);
		const conditions = this.buildDateConditions(query.from, query.to);

		const [totals] = await db
			.select({
				totalIncome: sql<number>`COALESCE(SUM(CASE WHEN ${treasuryTransactions.type} = 'income' THEN ${treasuryTransactions.amount} ELSE 0 END), 0)::int`,
				totalExpenses: sql<number>`COALESCE(SUM(CASE WHEN ${treasuryTransactions.type} = 'expense' THEN ${treasuryTransactions.amount} ELSE 0 END), 0)::int`,
			})
			.from(treasuryTransactions)
			.where(conditions.length > 0 ? and(...conditions) : undefined);

		const settings = await this.getSettings();
		const totalIncome = Number(totals?.totalIncome ?? 0);
		const totalExpenses = Number(totals?.totalExpenses ?? 0);

		return {
			balance: totalIncome - totalExpenses,
			totalIncome,
			totalExpenses,
			weeklyFee: settings.weeklyFee,
			period: {
				from: query.from ?? null,
				to: query.to ?? null,
			},
		};
	},

	/**
	 * Lists paginated treasury transactions with optional filters and linked users.
	 * @param query Pagination, type, category, userId, and date-range filters.
	 */
	async listTransactions(query: ListTransactionsQuery) {
		this.validateDateRange(query.from, query.to);
		const page = query.page ?? 1;
		const limit = query.limit ?? 20;
		const offset = (page - 1) * limit;

		const conditions = this.buildDateConditions(query.from, query.to);
		if (query.type) {
			conditions.push(eq(treasuryTransactions.type, query.type));
		}
		if (query.category?.trim()) {
			conditions.push(eq(treasuryTransactions.category, query.category.trim()));
		}
		if (query.userId) {
			conditions.push(eq(treasuryTransactions.userId, query.userId));
		}

		const whereSql = conditions.length > 0 ? and(...conditions) : undefined;
		const [totalRow] = await db
			.select({ total: count() })
			.from(treasuryTransactions)
			.where(whereSql);
		const total = totalRow?.total ?? 0;

		const queryWhere = {
			...(query.type ? { type: query.type } : {}),
			...(query.category?.trim() ? { category: query.category.trim() } : {}),
			...(query.userId ? { userId: query.userId } : {}),
			...(query.from || query.to
				? {
						transactionDate: {
							...(query.from ? { gte: query.from } : {}),
							...(query.to ? { lte: query.to } : {}),
						},
					}
				: {}),
		};

		const rows = await db.query.treasuryTransactions.findMany({
			...(Object.keys(queryWhere).length > 0 ? { where: queryWhere } : {}),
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
					columns: {
						id: true,
						username: true,
						displayName: true,
						avatarUrl: true,
					},
				},
			},
			orderBy: {
				transactionDate: 'desc',
				createdAt: 'desc',
			},
			limit,
			offset,
		});

		const totalCount = Number(total);
		return {
			data: rows,
			meta: {
				page,
				limit,
				total: totalCount,
				totalPages: Math.max(1, Math.ceil(totalCount / limit)),
			},
		};
	},

	/**
	 * Records a new income or expense ledger entry.
	 * @param actorId Authenticated recorder UUID.
	 * @param input Validated transaction payload.
	 */
	async createTransaction(actorId: string, input: CreateTransactionInput) {
		if (!isValidDateString(input.transactionDate)) {
			throw new AppError('BAD_REQUEST', 'Invalid transactionDate.');
		}
		if (input.userId) {
			await this.assertUserExists(input.userId);
		}

		const [created] = await db
			.insert(treasuryTransactions)
			.values({
				type: input.type,
				amount: input.amount,
				category: input.category.trim(),
				description: input.description?.trim() || null,
				userId: input.userId ?? null,
				transactionDate: input.transactionDate,
				recordedBy: actorId,
			})
			.returning({ id: treasuryTransactions.id });

		if (!created) {
			throw new AppError(
				'INTERNAL_SERVER_ERROR',
				'Failed to create transaction.',
			);
		}

		const txRow = await this.getTransactionById(created.id);
		const gamification = await evaluateGamification({
			type: 'treasury.transaction_recorded',
			userId: actorId,
			now: new Date(),
		});
		return { data: txRow, gamification };
	},

	/**
	 * Updates an existing treasury ledger transaction.
	 * @param id Transaction UUID.
	 * @param input Partial validated transaction fields.
	 */
	async updateTransaction(id: string, input: UpdateTransactionInput) {
		if (
			input.transactionDate !== undefined &&
			!isValidDateString(input.transactionDate)
		) {
			throw new AppError('BAD_REQUEST', 'Invalid transactionDate.');
		}
		if (input.userId) {
			await this.assertUserExists(input.userId);
		}

		const patch: Partial<typeof treasuryTransactions.$inferInsert> = {};
		if (input.type !== undefined) patch.type = input.type;
		if (input.amount !== undefined) patch.amount = input.amount;
		if (input.category !== undefined) patch.category = input.category.trim();
		if (input.description !== undefined) {
			patch.description = input.description?.trim() || null;
		}
		if (input.userId !== undefined) patch.userId = input.userId;
		if (input.transactionDate !== undefined) {
			patch.transactionDate = input.transactionDate;
		}

		if (Object.keys(patch).length > 0) {
			const [updated] = await db
				.update(treasuryTransactions)
				.set(patch)
				.where(eq(treasuryTransactions.id, id))
				.returning({ id: treasuryTransactions.id });

			if (!updated) {
				throw new AppError('NOT_FOUND', 'Transaction not found.');
			}
		}

		return this.getTransactionById(id);
	},

	/**
	 * Deletes a transaction and atomically reverts any linked paid weekly due and its XP.
	 * @param id Transaction UUID.
	 */
	async deleteTransaction(id: string) {
		return db.transaction(async (tx) => {
			// Query linked due BEFORE deleting because FK is ON DELETE SET NULL.
			const [linkedDue] = await tx
				.select()
				.from(treasuryDues)
				.where(eq(treasuryDues.transactionId, id))
				.limit(1);

			const [deleted] = await tx
				.delete(treasuryTransactions)
				.where(eq(treasuryTransactions.id, id))
				.returning({ id: treasuryTransactions.id });

			if (!deleted) {
				throw new AppError('NOT_FOUND', 'Transaction not found.');
			}

			let revertedDueId: string | null = null;
			let reversedXp = 0;

			if (linkedDue) {
				revertedDueId = linkedDue.id;
				await tx
					.update(treasuryDues)
					.set({
						status: 'unpaid',
						paidAt: null,
						transactionId: null,
						xpEarned: 0,
					})
					.where(eq(treasuryDues.id, linkedDue.id));

				await adjustUserStats(
					linkedDue.userId,
					{
						paidDuesCount: -1,
						...(linkedDue.xpEarned >= 15 ? { onTimeDuesCount: -1 } : {}),
					},
					tx,
				);

				if (linkedDue.xpEarned > 0) {
					reversedXp = linkedDue.xpEarned;
					await tx.insert(xpLogs).values({
						userId: linkedDue.userId,
						sourceType: 'treasury',
						sourceId: linkedDue.id,
						amount: -reversedXp,
						description: `Reverted dues payment W${linkedDue.periodWeek}/${linkedDue.periodYear}`,
					});
					await tx
						.update(users)
						.set({
							xp: sql`GREATEST(0, ${users.xp} - ${reversedXp})`,
						})
						.where(eq(users.id, linkedDue.userId));
				}
			}

			return {
				id: deleted.id,
				revertedDueId,
				reversedXp,
			};
		});
	},

	/**
	 * Lists weekly dues for an ISO week, lazily provisioning missing rows for active students.
	 * @param query Optional ISO `year`, `week`, `status`, and `userId` filters.
	 */
	async listDues(query: ListDuesQuery) {
		const currentWeek = getIsoWeek(toWibDateString());
		const year = query.year ?? currentWeek.year;
		const week = query.week ?? currentWeek.week;

		if (!isValidIsoWeek(year, week)) {
			throw new AppError('BAD_REQUEST', 'Invalid ISO year/week pair.');
		}

		const settings = await this.getSettings();
		const activeStudents = await db
			.select({ id: users.id })
			.from(users)
			.where(and(eq(users.role, 'student'), isNull(users.deletedAt)));

		if (activeStudents.length > 0) {
			await db
				.insert(treasuryDues)
				.values(
					activeStudents.map((student) => ({
						userId: student.id,
						periodYear: year,
						periodWeek: week,
						amountDue: settings.weeklyFee,
					})),
				)
				.onConflictDoNothing();
		}

		const rows = await db.query.treasuryDues.findMany({
			where: {
				periodYear: year,
				periodWeek: week,
				...(query.status ? { status: query.status } : {}),
				...(query.userId ? { userId: query.userId } : {}),
			},
			with: {
				user: {
					columns: {
						id: true,
						username: true,
						displayName: true,
						avatarUrl: true,
					},
				},
			},
		});

		rows.sort((a, b) =>
			(a.user?.displayName ?? '').localeCompare(b.user?.displayName ?? ''),
		);

		let paidCount = 0;
		let unpaidCount = 0;
		let totalCollected = 0;
		let totalDue = 0;
		for (const row of rows) {
			totalDue += row.amountDue;
			if (row.status === 'paid') {
				paidCount += 1;
				totalCollected += row.amountDue;
			} else {
				unpaidCount += 1;
			}
		}

		return {
			year,
			week,
			weekEndDate: getIsoWeekEndDate(year, week),
			weeklyFee: settings.weeklyFee,
			paidCount,
			unpaidCount,
			totalCollected,
			totalDue,
			items: rows,
		};
	},

	/**
	 * Marks a weekly due as paid atomically, inserts an income transaction, and awards XP
	 * (`+15` on time through Sunday `23:59 WIB`, `+5` overdue).
	 * @param actorId Authenticated manager UUID recording the payment.
	 * @param dueId Treasury due UUID.
	 * @param now Optional clock override for deterministic tests.
	 */
	async payDue(actorId: string, dueId: string, now = new Date()) {
		const result = await db.transaction(async (tx) => {
			const [existing] = await tx
				.select()
				.from(treasuryDues)
				.where(eq(treasuryDues.id, dueId))
				.limit(1);

			if (!existing) {
				throw new AppError('NOT_FOUND', 'Treasury due not found.');
			}

			const [claimed] = await tx
				.update(treasuryDues)
				.set({ status: 'paid' })
				.where(
					and(eq(treasuryDues.id, dueId), eq(treasuryDues.status, 'unpaid')),
				)
				.returning();

			if (!claimed) {
				throw new AppError('CONFLICT', 'Treasury due is already paid.');
			}

			const isOnTime = isDuesPaymentOnTime(
				claimed.periodYear,
				claimed.periodWeek,
				now,
			);
			const xpEarned = computeDuesXp(
				claimed.periodYear,
				claimed.periodWeek,
				now,
			);

			const [transaction] = await tx
				.insert(treasuryTransactions)
				.values({
					type: 'income',
					amount: claimed.amountDue,
					category: 'Kas Mingguan',
					description: `Kas minggu ${claimed.periodWeek}/${claimed.periodYear}`,
					userId: claimed.userId,
					transactionDate: toWibDateString(now),
					recordedBy: actorId,
				})
				.returning();

			if (!transaction) {
				throw new AppError(
					'INTERNAL_SERVER_ERROR',
					'Failed to record dues transaction.',
				);
			}

			const [due] = await tx
				.update(treasuryDues)
				.set({
					paidAt: now,
					transactionId: transaction.id,
					xpEarned,
				})
				.where(eq(treasuryDues.id, dueId))
				.returning();

			if (!due) {
				throw new AppError(
					'INTERNAL_SERVER_ERROR',
					'Failed to finalize dues payment.',
				);
			}

			await tx.insert(xpLogs).values({
				userId: due.userId,
				sourceType: 'treasury',
				sourceId: due.id,
				amount: xpEarned,
				description: isOnTime
					? `Paid treasury dues W${due.periodWeek}/${due.periodYear} on time`
					: `Paid overdue treasury dues W${due.periodWeek}/${due.periodYear}`,
			});
			await tx
				.update(users)
				.set({ xp: sql`${users.xp} + ${xpEarned}` })
				.where(eq(users.id, due.userId));

			return {
				due,
				transaction,
				xpEarned,
				isOnTime,
			};
		});

		const gamification = await evaluateGamification({
			type: 'treasury.due_paid',
			userId: result.due.userId,
			now,
			periodYear: result.due.periodYear,
			periodWeek: result.due.periodWeek,
			isOnTime: result.isOnTime,
		});
		return { data: result, gamification };
	},

	/**
	 * Exports the filtered treasury summary and ledger as a zero-dependency `.xlsx` workbook.
	 * @param query Format (`xlsx` only) and optional `from`/`to` calendar dates.
	 */
	async exportRecap(query: ExportTreasuryQuery) {
		this.validateDateRange(query.from, query.to);
		const summary = await this.getSummary({ from: query.from, to: query.to });

		const rows = await db.query.treasuryTransactions.findMany({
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
			orderBy: {
				transactionDate: 'asc',
				createdAt: 'asc',
			},
		});

		const workbook = buildTreasuryWorkbook({
			from: query.from ?? null,
			to: query.to ?? null,
			weeklyFee: summary.weeklyFee,
			totalIncome: summary.totalIncome,
			totalExpenses: summary.totalExpenses,
			balance: summary.balance,
			transactions: rows.map((row) => ({
				transactionDate: row.transactionDate,
				type: row.type,
				category: row.category,
				description: row.description,
				studentName: row.student?.displayName ?? null,
				amount: row.amount,
				recordedByName: row.recorder?.displayName ?? null,
			})),
		});

		const suffix =
			query.from && query.to
				? `${query.from}_${query.to}`
				: (query.from ?? query.to ?? 'all');
		return new Response(new Uint8Array(workbook), {
			headers: {
				'Content-Type':
					'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
				'Content-Disposition': `attachment; filename="treasury-recap-${suffix}.xlsx"`,
			},
		});
	},

	/**
	 * Fetches a single transaction hydrated with student and recorder summaries.
	 * @param id Transaction UUID.
	 */
	async getTransactionById(id: string) {
		const row = await db.query.treasuryTransactions.findFirst({
			where: { id },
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
					columns: {
						id: true,
						username: true,
						displayName: true,
						avatarUrl: true,
					},
				},
			},
		});
		if (!row) {
			throw new AppError('NOT_FOUND', 'Transaction not found.');
		}
		return row;
	},

	/**
	 * Validates optional `from`/`to` calendar dates and ordering.
	 * @param from Optional start date (`YYYY-MM-DD`).
	 * @param to Optional end date (`YYYY-MM-DD`).
	 */
	validateDateRange(from?: string, to?: string) {
		if (from && !isValidDateString(from)) {
			throw new AppError('BAD_REQUEST', 'Invalid from date.');
		}
		if (to && !isValidDateString(to)) {
			throw new AppError('BAD_REQUEST', 'Invalid to date.');
		}
		if (from && to && from > to) {
			throw new AppError('BAD_REQUEST', 'from date must not exceed to date.');
		}
	},

	/**
	 * Builds Drizzle SQL filter conditions for optional `transactionDate` bounds.
	 * @param from Optional inclusive start date (`YYYY-MM-DD`).
	 * @param to Optional inclusive end date (`YYYY-MM-DD`).
	 */
	buildDateConditions(from?: string, to?: string) {
		const conditions: SQL[] = [];
		if (from) conditions.push(gte(treasuryTransactions.transactionDate, from));
		if (to) conditions.push(lte(treasuryTransactions.transactionDate, to));
		return conditions;
	},

	/**
	 * Ensures a referenced user UUID exists before linking a transaction.
	 * @param userId User UUID to verify.
	 */
	async assertUserExists(userId: string) {
		const [user] = await db
			.select({ id: users.id })
			.from(users)
			.where(eq(users.id, userId))
			.limit(1);
		if (!user) {
			throw new AppError('NOT_FOUND', 'Referenced user not found.');
		}
	},
};
