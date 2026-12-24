import type { Treaty } from '@elysia/eden';
import type { api } from '#lib/api/client.js';

export type TreasurySummary = Treaty.Data<
	typeof api.treasury.summary.get
>['data'];

export type DayOfWeek = TreasurySummary['kasDay'];

export type TreasuryTransaction = Treaty.Data<
	typeof api.treasury.transactions.get
>['data'][number];

export type TreasuryDuesMatrix = Treaty.Data<
	typeof api.treasury.dues.get
>['data'];

export type TreasuryMatrixWeek = TreasuryDuesMatrix['weeks'][number];

export type TreasuryMatrixStudent = TreasuryDuesMatrix['students'][number];

export type TreasuryDueEntry = TreasuryMatrixStudent['dues'][number];

export type SimpleStudent = Pick<
	TreasuryMatrixStudent['user'],
	'id' | 'username' | 'displayName' | 'avatarUrl'
>;
