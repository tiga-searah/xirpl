import { Elysia } from 'elysia';
import { authGuard } from '#/plugins/auth';
import { resolveTargetUser } from '#lib/utils/user-scope';
import { TreasuryModel } from './model';
import { Treasury } from './service';

export const treasury = new Elysia({ tags: ['Treasury'] })
	.use(authGuard())

	.group('/treasury', (app) =>
		app
			// GET /api/treasury/summary - Get balance, income breakdown, expenses, and current-week counts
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
							'Returns total income (`duesIncome` + `otherIncome`), total expenses, net balance, settings, and current-week paid/partial/unpaid counts.',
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
							'Returns paginated income and expense ledger entries filterable by `type`, `incomeSource`, `userId`, and date range.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => {
					const result = await Treasury.listTransactions(context.query);
					return { success: true as const, ...result };
				},
			)

			// POST /api/treasury/transactions - Record a new income, expense, or Kas Mingguan payment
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
							'Records a new income or expense entry. For `type: "income"` and `incomeSource: "dues"`, `userId` is required, `title` is auto-generated, `description` is set to `null`, and the amount is allocated FIFO across weekly dues.',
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
						...(result.gamification
							? { gamification: result.gamification }
							: {}),
					};
				},
			)

			// PATCH /api/treasury/transactions/:id - Update transaction and recompute FIFO allocations
			.patch(
				'/transactions/:id',
				{
					permission: 'treasury.update',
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
						description:
							'Updates fields on an existing entry and recomputes FIFO weekly dues allocations and delta XP when Kas Mingguan payments change.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => ({
					success: true as const,
					data: await Treasury.updateTransaction(
						context.params.id,
						context.body,
					),
				}),
			)

			// DELETE /api/treasury/transactions/:id - Delete transaction and recompute FIFO allocations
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
							'Deletes a ledger entry and recomputes FIFO allocations/delta XP for the affected student if it was a Kas Mingguan payment.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => ({
					success: true as const,
					data: await Treasury.deleteTransaction(context.params.id),
				}),
			)

			// GET /api/treasury/dues - Read-only monthly dues matrix
			.get(
				'/dues',
				{
					permission: 'treasury.view',
					query: TreasuryModel.listDuesQuery,
					response: {
						200: TreasuryModel.duesMatrixResponse,
						400: TreasuryModel.errorResponse,
						401: TreasuryModel.errorResponse,
						403: TreasuryModel.errorResponse,
						422: TreasuryModel.errorResponse,
					},
					detail: {
						summary: 'Get monthly treasury dues matrix',
						description:
							'Returns the read-only student × ISO-week dues matrix for `?month=YYYY-MM` (defaults to current WIB month) with effective `kasDate`, FIFO allocations, and `creditBalance`.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => ({
					success: true as const,
					data: await Treasury.getDuesMatrix(context.query),
				}),
			)

			// PUT /api/treasury/weeks/:year/:week - Set or update custom kasDate override for a week
			.put(
				'/weeks/:year/:week',
				{
					permission: 'treasury.manage',
					params: TreasuryModel.weekParams,
					body: TreasuryModel.upsertWeekOverrideBody,
					response: {
						200: TreasuryModel.weekOverrideResponse,
						400: TreasuryModel.errorResponse,
						401: TreasuryModel.errorResponse,
						403: TreasuryModel.errorResponse,
						422: TreasuryModel.errorResponse,
					},
					detail: {
						summary: 'Set custom kas date override',
						description:
							'Reschedules ideal collection day (`kasDate`) for a specific ISO week. May extend past Sunday (on-time XP cutoff extends to `max(weekSunday, kasDate)`).',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => ({
					success: true as const,
					data: await Treasury.upsertWeekOverride(
						context.authUser.id,
						context.params.year,
						context.params.week,
						context.body,
					),
				}),
			)

			// DELETE /api/treasury/weeks/:year/:week - Reset custom kasDate override to kasDay
			.delete(
				'/weeks/:year/:week',
				{
					permission: 'treasury.manage',
					params: TreasuryModel.weekParams,
					response: {
						200: TreasuryModel.deleteWeekOverrideResponse,
						400: TreasuryModel.errorResponse,
						401: TreasuryModel.errorResponse,
						403: TreasuryModel.errorResponse,
						422: TreasuryModel.errorResponse,
					},
					detail: {
						summary: 'Reset custom kas date override',
						description:
							'Deletes any custom `kasDate` override for the ISO week so it reverts to `treasury_settings.kasDay`.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => ({
					success: true as const,
					data: await Treasury.deleteWeekOverride(
						context.params.year,
						context.params.week,
					),
				}),
			)

			// PATCH /api/treasury/settings - Update weekly fee, startDate, or kasDay
			.patch(
				'/settings',
				{
					permission: 'treasury.manage',
					body: TreasuryModel.updateSettingsBody,
					response: {
						200: TreasuryModel.settingsResponse,
						400: TreasuryModel.errorResponse,
						401: TreasuryModel.errorResponse,
						403: TreasuryModel.errorResponse,
						422: TreasuryModel.errorResponse,
					},
					detail: {
						summary: 'Update treasury settings',
						description:
							'Updates `weeklyFee`, `startDate`, and/or `kasDay` (default `friday`) used for dues provisioning and the `lunasi-kas` quest.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => ({
					success: true as const,
					data: await Treasury.updateSettings(
						context.authUser.id,
						context.body,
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
			),
	)

	.group('/users/:id/treasury', (app) =>
		app
			// GET /api/users/:id/treasury/dues - Transparent user treasury dues history & creditBalance
			.get(
				'/dues',
				{
					permission: 'treasury.view',
					params: TreasuryModel.userTargetParams,
					response: {
						200: TreasuryModel.userDuesResponse,
						401: TreasuryModel.errorResponse,
						403: TreasuryModel.errorResponse,
						404: TreasuryModel.errorResponse,
					},
					detail: {
						summary: 'Get user treasury dues',
						description:
							'Returns a student’s full weekly dues history, FIFO allocations, unpaidWeeks, totalOwed, and creditBalance.',
						security: [{ bearerAuth: [] }, { cookieAuth: [] }],
					},
				},
				async (context) => {
					const resolved = await resolveTargetUser(
						context.params.id,
						context.authUser.id,
					);
					return {
						success: true as const,
						data: await Treasury.getUserDues(resolved.userId),
					};
				},
			),
	);
