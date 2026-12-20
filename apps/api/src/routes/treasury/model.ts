import { t, type UnwrapSchema } from 'elysia';

const userSummary = t.Object({
	id: t.String({ format: 'uuid' }),
	username: t.String(),
	displayName: t.String(),
	avatarUrl: t.Nullable(t.String()),
});

const txType = t.Union([t.Literal('income'), t.Literal('expense')]);
const dueStatus = t.Union([t.Literal('unpaid'), t.Literal('paid')]);

const transactionItem = t.Object({
	id: t.String({ format: 'uuid' }),
	type: txType,
	amount: t.Integer(),
	category: t.String(),
	description: t.Nullable(t.String()),
	userId: t.Nullable(t.String({ format: 'uuid' })),
	student: t.Nullable(userSummary),
	transactionDate: t.String(),
	recordedBy: t.Nullable(t.String({ format: 'uuid' })),
	recorder: t.Nullable(userSummary),
	createdAt: t.Date(),
});

const dueItem = t.Object({
	id: t.String({ format: 'uuid' }),
	userId: t.String({ format: 'uuid' }),
	user: t.Nullable(userSummary),
	periodYear: t.Integer(),
	periodWeek: t.Integer(),
	amountDue: t.Integer(),
	status: dueStatus,
	paidAt: t.Nullable(t.Date()),
	transactionId: t.Nullable(t.String({ format: 'uuid' })),
	xpEarned: t.Integer(),
});

const errorResponse = t.Object({
	success: t.Literal(false),
	error: t.Object({
		code: t.String(),
		message: t.String(),
		details: t.Unknown(),
	}),
});

export const TreasuryModel = {
	idParam: t.Object({
		id: t.String({ format: 'uuid' }),
	}),
	summaryQuery: t.Object({
		from: t.Optional(t.String({ description: 'Start date (YYYY-MM-DD).' })),
		to: t.Optional(t.String({ description: 'End date (YYYY-MM-DD).' })),
	}),
	listTransactionsQuery: t.Object({
		page: t.Optional(t.Numeric({ minimum: 1 })),
		limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
		type: t.Optional(txType),
		category: t.Optional(t.String({ maxLength: 100 })),
		userId: t.Optional(t.String({ format: 'uuid' })),
		from: t.Optional(t.String({ description: 'Start date (YYYY-MM-DD).' })),
		to: t.Optional(t.String({ description: 'End date (YYYY-MM-DD).' })),
	}),
	createTransactionBody: t.Object({
		type: txType,
		amount: t.Integer({ minimum: 1 }),
		category: t.String({ minLength: 1, maxLength: 100 }),
		description: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
		userId: t.Optional(t.Nullable(t.String({ format: 'uuid' }))),
		transactionDate: t.String({ description: 'Ledger date (YYYY-MM-DD).' }),
	}),
	updateTransactionBody: t.Object({
		type: t.Optional(txType),
		amount: t.Optional(t.Integer({ minimum: 1 })),
		category: t.Optional(t.String({ minLength: 1, maxLength: 100 })),
		description: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
		userId: t.Optional(t.Nullable(t.String({ format: 'uuid' }))),
		transactionDate: t.Optional(
			t.String({ description: 'Ledger date (YYYY-MM-DD).' }),
		),
	}),
	listDuesQuery: t.Object({
		year: t.Optional(t.Numeric({ minimum: 2000, maximum: 2100 })),
		week: t.Optional(t.Numeric({ minimum: 1, maximum: 53 })),
		status: t.Optional(dueStatus),
		userId: t.Optional(t.String({ format: 'uuid' })),
	}),
	updateSettingsBody: t.Object({
		weeklyFee: t.Integer({ minimum: 0 }),
	}),
	exportQuery: t.Object({
		format: t.Literal('xlsx'),
		from: t.Optional(t.String({ description: 'Start date (YYYY-MM-DD).' })),
		to: t.Optional(t.String({ description: 'End date (YYYY-MM-DD).' })),
	}),
	summaryResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			balance: t.Integer(),
			totalIncome: t.Integer(),
			totalExpenses: t.Integer(),
			weeklyFee: t.Integer(),
			period: t.Object({
				from: t.Nullable(t.String()),
				to: t.Nullable(t.String()),
			}),
		}),
	}),
	listTransactionsResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(transactionItem),
		meta: t.Object({
			page: t.Integer(),
			limit: t.Integer(),
			total: t.Integer(),
			totalPages: t.Integer(),
		}),
	}),
	transactionResponse: t.Object({
		success: t.Literal(true),
		data: transactionItem,
	}),
	deleteTransactionResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			revertedDueId: t.Nullable(t.String({ format: 'uuid' })),
			reversedXp: t.Integer(),
		}),
	}),
	listDuesResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			year: t.Integer(),
			week: t.Integer(),
			weekEndDate: t.String(),
			weeklyFee: t.Integer(),
			paidCount: t.Integer(),
			unpaidCount: t.Integer(),
			totalCollected: t.Integer(),
			totalDue: t.Integer(),
			items: t.Array(dueItem),
		}),
	}),
	payDueResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			due: t.Object({
				id: t.String({ format: 'uuid' }),
				userId: t.String({ format: 'uuid' }),
				periodYear: t.Integer(),
				periodWeek: t.Integer(),
				amountDue: t.Integer(),
				status: dueStatus,
				paidAt: t.Nullable(t.Date()),
				transactionId: t.Nullable(t.String({ format: 'uuid' })),
				xpEarned: t.Integer(),
			}),
			transaction: t.Object({
				id: t.String({ format: 'uuid' }),
				type: txType,
				amount: t.Integer(),
				category: t.String(),
				description: t.Nullable(t.String()),
				userId: t.Nullable(t.String({ format: 'uuid' })),
				transactionDate: t.String(),
				recordedBy: t.Nullable(t.String({ format: 'uuid' })),
				createdAt: t.Date(),
			}),
			xpEarned: t.Integer(),
			isOnTime: t.Boolean(),
		}),
	}),
	settingsResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.Integer(),
			weeklyFee: t.Integer(),
			updatedBy: t.Nullable(t.String({ format: 'uuid' })),
			updatedAt: t.Nullable(t.Date()),
		}),
	}),
	errorResponse,
};

export type SummaryQuery = UnwrapSchema<typeof TreasuryModel.summaryQuery>;
export type ListTransactionsQuery = UnwrapSchema<
	typeof TreasuryModel.listTransactionsQuery
>;
export type CreateTransactionInput = UnwrapSchema<
	typeof TreasuryModel.createTransactionBody
>;
export type UpdateTransactionInput = UnwrapSchema<
	typeof TreasuryModel.updateTransactionBody
>;
export type ListDuesQuery = UnwrapSchema<typeof TreasuryModel.listDuesQuery>;
export type ExportTreasuryQuery = UnwrapSchema<
	typeof TreasuryModel.exportQuery
>;
