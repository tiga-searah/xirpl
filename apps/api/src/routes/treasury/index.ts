import { Elysia } from 'elysia';
import { authGuard } from '../../plugins/auth';
import { TreasuryModel } from './model';
import { Treasury } from './service';

export const treasury = new Elysia({ prefix: '/treasury', tags: ['Treasury'] })
	.use(authGuard())

	// GET /api/treasury/summary - Get balance, income, expenses, and weekly fee
	.get(
		'/summary',
		{
			permission: 'treasury.view',
			query: TreasuryModel.summaryQuery,
			response: {
				200: TreasuryModel.summaryResponse,
				400: TreasuryModel.errorResponse,
				401: TreasuryModel.errorResponse,
				403: TreasuryModel.errorResponse,
			},
			detail: {
				summary: 'Get treasury summary',
				description:
					'Returns total income, total expenses, net balance (`income - expenses`), and current weekly fee for an optional date range.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Treasury.getSummary(context.query),
		}),
	)

	// GET /api/treasury/transactions - List transparent ledger history
	.get(
		'/transactions',
		{
			permission: 'treasury.view',
			query: TreasuryModel.listTransactionsQuery,
			response: {
				200: TreasuryModel.listTransactionsResponse,
				400: TreasuryModel.errorResponse,
				401: TreasuryModel.errorResponse,
				403: TreasuryModel.errorResponse,
				422: TreasuryModel.errorResponse,
			},
			detail: {
				summary: 'List treasury transactions',
				description:
					'Returns paginated income and expense ledger entries filterable by `type`, `category`, `userId`, and date range.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const result = await Treasury.listTransactions(context.query);
			return { success: true as const, ...result };
		},
	)

	// POST /api/treasury/transactions - Record a new income or expense entry
	.post(
		'/transactions',
		{
			permission: 'treasury.create',
			body: TreasuryModel.createTransactionBody,
			response: {
				201: TreasuryModel.transactionResponse,
				400: TreasuryModel.errorResponse,
				401: TreasuryModel.errorResponse,
				403: TreasuryModel.errorResponse,
				404: TreasuryModel.errorResponse,
				422: TreasuryModel.errorResponse,
			},
			detail: {
				summary: 'Create treasury transaction',
				description:
					'Records a new income or expense entry in the class ledger.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const result = await Treasury.createTransaction(
				context.authUser.id,
				context.body,
			);
			context.set.status = 201;
			return {
				success: true as const,
				data: result.data,
				...(result.gamification ? { gamification: result.gamification } : {}),
			};
		},
	)

	// PATCH /api/treasury/transactions/:id - Edit a treasury transaction
	.patch(
		'/transactions/:id',
		{
			permission: 'treasury.edit',
			params: TreasuryModel.idParam,
			body: TreasuryModel.updateTransactionBody,
			response: {
				200: TreasuryModel.transactionResponse,
				400: TreasuryModel.errorResponse,
				401: TreasuryModel.errorResponse,
				403: TreasuryModel.errorResponse,
				404: TreasuryModel.errorResponse,
				422: TreasuryModel.errorResponse,
			},
			detail: {
				summary: 'Update treasury transaction',
				description: 'Updates fields on an existing income or expense entry.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Treasury.updateTransaction(context.params.id, context.body),
		}),
	)

	// DELETE /api/treasury/transactions/:id - Delete transaction and revert linked due
	.delete(
		'/transactions/:id',
		{
			permission: 'treasury.delete',
			params: TreasuryModel.idParam,
			response: {
				200: TreasuryModel.deleteTransactionResponse,
				401: TreasuryModel.errorResponse,
				403: TreasuryModel.errorResponse,
				404: TreasuryModel.errorResponse,
				422: TreasuryModel.errorResponse,
			},
			detail: {
				summary: 'Delete treasury transaction',
				description:
					'Deletes a ledger entry. If linked to a weekly dues payment, reverts the due to `unpaid` and reverses its awarded XP in `xp_logs`.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Treasury.deleteTransaction(context.params.id),
		}),
	)

	// GET /api/treasury/dues - List weekly dues (lazily provisioned for active students)
	.get(
		'/dues',
		{
			permission: 'treasury.view',
			query: TreasuryModel.listDuesQuery,
			response: {
				200: TreasuryModel.listDuesResponse,
				400: TreasuryModel.errorResponse,
				401: TreasuryModel.errorResponse,
				403: TreasuryModel.errorResponse,
				422: TreasuryModel.errorResponse,
			},
			detail: {
				summary: 'List weekly treasury dues',
				description:
					'Returns weekly dues for the given ISO `year`/`week` (defaults to current WIB ISO week), lazily creating missing unpaid rows for active students.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Treasury.listDues(context.query),
		}),
	)

	// POST /api/treasury/dues/:id/pay - Mark due paid, record income, and award XP
	.post(
		'/dues/:id/pay',
		{
			permission: 'treasury.manage',
			params: TreasuryModel.idParam,
			response: {
				200: TreasuryModel.payDueResponse,
				401: TreasuryModel.errorResponse,
				403: TreasuryModel.errorResponse,
				404: TreasuryModel.errorResponse,
				409: TreasuryModel.errorResponse,
				422: TreasuryModel.errorResponse,
			},
			detail: {
				summary: 'Mark weekly due as paid',
				description:
					'Atomically marks an unpaid due as paid, creates a linked `Kas Mingguan` income transaction, and awards `+15 XP` (on time through Sunday `23:59 WIB`) or `+5 XP` (overdue).',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const result = await Treasury.payDue(
				context.authUser.id,
				context.params.id,
			);
			return {
				success: true as const,
				data: result.data,
				...(result.gamification ? { gamification: result.gamification } : {}),
			};
		},
	)

	// PATCH /api/treasury/settings - Update weekly dues fee
	.patch(
		'/settings',
		{
			permission: 'treasury.manage',
			body: TreasuryModel.updateSettingsBody,
			response: {
				200: TreasuryModel.settingsResponse,
				401: TreasuryModel.errorResponse,
				403: TreasuryModel.errorResponse,
				422: TreasuryModel.errorResponse,
			},
			detail: {
				summary: 'Update treasury settings',
				description:
					'Updates the singleton `weeklyFee` amount used when provisioning new weekly dues rows.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Treasury.updateSettings(
				context.authUser.id,
				context.body.weeklyFee,
			),
		}),
	)

	// GET /api/treasury/export - Export treasury recap as XLSX
	.get(
		'/export',
		{
			permission: 'treasury.view',
			query: TreasuryModel.exportQuery,
			detail: {
				summary: 'Export treasury recap (XLSX)',
				description:
					'Generates a zero-dependency OOXML `.xlsx` workbook with `Summary` and `Transactions` sheets. PDF printing is rendered on the frontend from JSON endpoints.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		(context) => Treasury.exportRecap(context.query),
	);
