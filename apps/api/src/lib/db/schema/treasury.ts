import {
	date,
	integer,
	snakeCase as pg,
	text,
	timestamp,
	unique,
	uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { dueStatusEnum, treasuryTxTypeEnum } from './enums';

export const treasurySettings = pg.table('treasury_settings', {
	id: integer().primaryKey().default(1),
	weeklyFee: integer().default(5_000).notNull(),
	updatedBy: uuid().references(() => users.id, { onDelete: 'set null' }),
	updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const treasuryTransactions = pg.table('treasury_transactions', {
	id: uuid().defaultRandom().primaryKey(),
	type: treasuryTxTypeEnum().notNull(),
	amount: integer().notNull(),
	category: text().notNull(),
	description: text(),
	userId: uuid().references(() => users.id, { onDelete: 'set null' }),
	transactionDate: date().notNull(),
	recordedBy: uuid().references(() => users.id, { onDelete: 'set null' }),
	createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const treasuryDues = pg.table(
	'treasury_dues',
	{
		id: uuid().defaultRandom().primaryKey(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
		periodYear: integer().notNull(),
		periodWeek: integer().notNull(),
		amountDue: integer().notNull(),
		status: dueStatusEnum().default('unpaid').notNull(),
		paidAt: timestamp({ withTimezone: true }),
		transactionId: uuid().references(() => treasuryTransactions.id, {
			onDelete: 'set null',
		}),
		xpEarned: integer().default(0).notNull(),
	},
	(table) => [unique().on(table.userId, table.periodYear, table.periodWeek)],
);
