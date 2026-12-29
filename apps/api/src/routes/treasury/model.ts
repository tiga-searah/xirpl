import { t, type UnwrapSchema } from 'elysia';
import { GamificationModel } from '#/routes/gamification/model';

const enums = {
	txType: t.UnionEnum(['income', 'expense']),
	incomeSource: t.UnionEnum(['dues', 'external']),
	dueStatus: t.UnionEnum(['unpaid', 'partial', 'paid']),
	dayOfWeek: t.UnionEnum([
		'monday',
		'tuesday',
		'wednesday',
		'thursday',
		'friday',
		'saturday',
		'sunday',
	]),
};

export const TreasuryModel = {
	enums,
	idParam: t.Object({
		id: t.String({ format: 'uuid' }),
	}),
	userTargetParams: t.Object({
		id: t.String({
			minLength: 1,
			description: 'Target user UUID, username, or "me".',
		}),
	}),
	weekParams: t.Object({
		year: t.Numeric({ minimum: 2000, maximum: 2100 }),
		week: t.Numeric({ minimum: 1, maximum: 53 }),
	}),
	summaryQuery: t.Object({
		from: t.Optional(
			t.String({
				pattern: '^\\d{4}-\\d{2}-\\d{2}$',
				description: 'Optional inclusive start date (YYYY-MM-DD).',
			}),
		),
		to: t.Optional(
			t.String({
				pattern: '^\\d{4}-\\d{2}-\\d{2}$',
				description: 'Optional inclusive end date (YYYY-MM-DD).',
			}),
		),
	}),
	listTransactionsQuery: t.Object({
		page: t.Optional(t.Numeric({ minimum: 1 })),
		limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
		type: t.Optional(enums.txType),
		incomeSource: t.Optional(enums.incomeSource),
		userId: t.Optional(t.String({ format: 'uuid' })),
		from: t.Optional(t.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}$' })),
		to: t.Optional(t.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}$' })),
	}),
	createTransactionBody: t.Object({
		type: enums.txType,
		incomeSource: t.Optional(t.Nullable(enums.incomeSource)),
		amount: t.Integer({ minimum: 1 }),
		title: t.Optional(t.Nullable(t.String({ maxLength: 160 }))),
		description: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
		userId: t.Optional(t.Nullable(t.String({ format: 'uuid' }))),
		transactionDate: t.Optional(
			t.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}$' }),
		),
	}),
	updateTransactionBody: t.Object({
		type: t.Optional(enums.txType),
		incomeSource: t.Optional(t.Nullable(enums.incomeSource)),
		amount: t.Optional(t.Integer({ minimum: 1 })),
		title: t.Optional(t.Nullable(t.String({ maxLength: 160 }))),
		description: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
		userId: t.Optional(t.Nullable(t.String({ format: 'uuid' }))),
		transactionDate: t.Optional(
			t.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}$' }),
		),
	}),
	listDuesQuery: t.Object({
		month: t.Optional(
			t.String({
				pattern: '^\\d{4}-(0[1-9]|1[0-2])$',
				description:
					'Target month in YYYY-MM format (defaults to current WIB month).',
			}),
		),
		search: t.Optional(t.String({ maxLength: 100 })),
		status: t.Optional(enums.dueStatus),
	}),
	updateSettingsBody: t.Object({
		weeklyFee: t.Optional(t.Integer({ minimum: 0 })),
		startDate: t.Optional(t.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}$' })),
		kasDay: t.Optional(enums.dayOfWeek),
	}),
	upsertWeekOverrideBody: t.Object({
		kasDate: t.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}$' }),
		reason: t.Optional(t.Nullable(t.String({ maxLength: 300 }))),
	}),
	exportQuery: t.Object({
		from: t.Optional(t.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}$' })),
		to: t.Optional(t.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}$' })),
	}),
	summaryResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			totalIncome: t.Integer(),
			duesIncome: t.Integer(),
			otherIncome: t.Integer(),
			totalExpense: t.Integer(),
			balance: t.Integer(),
			weeklyFee: t.Integer(),
			startDate: t.String(),
			kasDay: enums.dayOfWeek,
			currentWeek: t.Object({
				year: t.Integer(),
				week: t.Integer(),
				kasDate: t.String(),
				deadlineDate: t.String(),
				paidCount: t.Integer(),
				partialCount: t.Integer(),
				unpaidCount: t.Integer(),
			}),
			from: t.Nullable(t.String()),
			to: t.Nullable(t.String()),
		}),
	}),
	listTransactionsResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(
			t.Object({
				id: t.String({ format: 'uuid' }),
				type: enums.txType,
				incomeSource: t.Nullable(enums.incomeSource),
				amount: t.Integer(),
				title: t.String(),
				description: t.Nullable(t.String()),
				userId: t.Nullable(t.String({ format: 'uuid' })),
				transactionDate: t.String(),
				recordedBy: t.Nullable(t.String({ format: 'uuid' })),
				createdAt: t.Date(),
				student: t.Nullable(
					t.Object({
						id: t.String({ format: 'uuid' }),
						username: t.String(),
						displayName: t.String(),
						avatarUrl: t.Nullable(t.String()),
					}),
				),
				recorder: t.Nullable(
					t.Object({
						id: t.String({ format: 'uuid' }),
						username: t.String(),
						displayName: t.String(),
					}),
				),
			}),
		),
		meta: t.Object({
			page: t.Integer(),
			limit: t.Integer(),
			total: t.Integer(),
			totalPages: t.Integer(),
		}),
	}),
	transactionResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			type: enums.txType,
			incomeSource: t.Nullable(enums.incomeSource),
			amount: t.Integer(),
			title: t.String(),
			description: t.Nullable(t.String()),
			userId: t.Nullable(t.String({ format: 'uuid' })),
			transactionDate: t.String(),
			recordedBy: t.Nullable(t.String({ format: 'uuid' })),
			createdAt: t.Date(),
			allocations: t.Optional(
				t.Array(
					t.Object({
						dueId: t.String({ format: 'uuid' }),
						periodYear: t.Integer(),
						periodWeek: t.Integer(),
						amount: t.Integer(),
						status: enums.dueStatus,
					}),
				),
			),
			creditBalance: t.Optional(t.Integer()),
		}),
		gamification: t.Optional(GamificationModel.payloadSchema),
	}),
	deleteTransactionResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			recomputedUserIds: t.Array(t.String({ format: 'uuid' })),
		}),
	}),
	duesMatrixResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			month: t.String(),
			startDate: t.String(),
			weeklyFee: t.Integer(),
			kasDay: enums.dayOfWeek,
			weeks: t.Array(
				t.Object({
					year: t.Integer(),
					week: t.Integer(),
					kasDate: t.String(),
					deadlineDate: t.String(),
					isOverride: t.Boolean(),
					isNoKasWeek: t.Boolean(),
					reason: t.Nullable(t.String()),
				}),
			),
			students: t.Array(
				t.Object({
					user: t.Object({
						id: t.String({ format: 'uuid' }),
						username: t.String(),
						displayName: t.String(),
						nis: t.Nullable(t.String()),
						avatarUrl: t.Nullable(t.String()),
					}),
					creditBalance: t.Integer(),
					unpaidWeeks: t.Integer(),
					totalOwed: t.Integer(),
					dues: t.Array(
						t.Object({
							id: t.String({ format: 'uuid' }),
							periodYear: t.Integer(),
							periodWeek: t.Integer(),
							amountDue: t.Integer(),
							amountPaid: t.Integer(),
							status: enums.dueStatus,
							paidAt: t.Nullable(t.Date()),
							xpEarned: t.Integer(),
							allocations: t.Array(
								t.Object({
									transactionId: t.String({ format: 'uuid' }),
									amount: t.Integer(),
									transactionDate: t.String(),
								}),
							),
						}),
					),
				}),
			),
		}),
	}),
	userDuesResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			startDate: t.String(),
			weeklyFee: t.Integer(),
			kasDay: enums.dayOfWeek,
			creditBalance: t.Integer(),
			unpaidWeeks: t.Integer(),
			totalOwed: t.Integer(),
			dues: t.Array(
				t.Object({
					id: t.String({ format: 'uuid' }),
					periodYear: t.Integer(),
					periodWeek: t.Integer(),
					kasDate: t.String(),
					deadlineDate: t.String(),
					amountDue: t.Integer(),
					amountPaid: t.Integer(),
					status: enums.dueStatus,
					paidAt: t.Nullable(t.Date()),
					xpEarned: t.Integer(),
					allocations: t.Array(
						t.Object({
							transactionId: t.String({ format: 'uuid' }),
							amount: t.Integer(),
							transactionDate: t.String(),
						}),
					),
				}),
			),
		}),
	}),
	weekOverrideResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			periodYear: t.Integer(),
			periodWeek: t.Integer(),
			kasDate: t.String(),
			deadlineDate: t.String(),
			reason: t.Nullable(t.String()),
			updatedBy: t.Nullable(t.String({ format: 'uuid' })),
			updatedAt: t.Date(),
		}),
	}),
	deleteWeekOverrideResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			periodYear: t.Integer(),
			periodWeek: t.Integer(),
			kasDate: t.String(),
			deadlineDate: t.String(),
			reset: t.Literal(true),
		}),
	}),
	settingsResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.Integer(),
			weeklyFee: t.Integer(),
			startDate: t.String(),
			kasDay: enums.dayOfWeek,
			updatedBy: t.Nullable(t.String({ format: 'uuid' })),
			updatedAt: t.Date(),
		}),
	}),
	errorResponse: t.Object({
		success: t.Literal(false),
		error: t.Object({
			code: t.String(),
			message: t.String(),
			details: t.Unknown(),
		}),
	}),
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
export type UpdateSettingsInput = UnwrapSchema<
	typeof TreasuryModel.updateSettingsBody
>;
export type UpsertWeekOverrideInput = UnwrapSchema<
	typeof TreasuryModel.upsertWeekOverrideBody
>;
export type ExportTreasuryQuery = UnwrapSchema<
	typeof TreasuryModel.exportQuery
>;
