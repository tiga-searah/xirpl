import { sql } from 'drizzle-orm';
import {
	date,
	integer,
	snakeCase as pg,
	primaryKey,
	text,
	timestamp,
	unique,
	uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import {
	dayOfWeekEnum,
	dueStatusEnum,
	treasuryIncomeSourceEnum,
	treasuryTxTypeEnum,
} from './enums';

export const treasurySettings = pg.table('treasury_settings', {
	id: integer().primaryKey().default(1),
	weeklyFee: integer().default(5_000).notNull(),
	startDate: date().default(sql`CURRENT_DATE`).notNull(),
	kasDay: dayOfWeekEnum().default('friday').notNull(),
	updatedBy: uuid().references(() => users.id, { onDelete: 'set null' }),
	updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const treasuryWeekOverrides = pg.table(
	'treasury_week_overrides',
	{
		periodYear: integer().notNull(),
		periodWeek: integer().notNull(),
		kasDate: date().notNull(),
		reason: text(),
		updatedBy: uuid().references(() => users.id, { onDelete: 'set null' }),
		updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [primaryKey({ columns: [table.periodYear, table.periodWeek] })],
);

export const treasuryTransactions = pg.table('treasury_transactions', {
	id: uuid().defaultRandom().primaryKey(),
	type: treasuryTxTypeEnum().notNull(),
	incomeSource: treasuryIncomeSourceEnum(),
	amount: integer().notNull(),
	title: text().notNull(),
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
		amountPaid: integer().default(0).notNull(),
		status: dueStatusEnum().default('unpaid').notNull(),
		paidAt: timestamp({ withTimezone: true }),
		xpEarned: integer().default(0).notNull(),
	},
	(table) => [unique().on(table.userId, table.periodYear, table.periodWeek)],
);

export const treasuryDueAllocations = pg.table(
	'treasury_due_allocations',
	{
		id: uuid().defaultRandom().primaryKey(),
		transactionId: uuid()
			.references(() => treasuryTransactions.id, { onDelete: 'cascade' })
			.notNull(),
		dueId: uuid()
			.references(() => treasuryDues.id, { onDelete: 'cascade' })
			.notNull(),
		amount: integer().notNull(),
		createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [unique().on(table.transactionId, table.dueId)],
);
