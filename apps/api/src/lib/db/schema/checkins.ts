import {
	boolean,
	date,
	integer,
	snakeCase as pg,
	text,
	timestamp,
	unique,
	uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { checkinMethodEnum, checkinModeEnum, holidaySourceEnum } from './enums';

export const holidays = pg.table(
	'holidays',
	{
		id: uuid().defaultRandom().primaryKey(),
		date: date().notNull(),
		name: text().notNull(),
		source: holidaySourceEnum().default('manual').notNull(),
		createdBy: uuid().references(() => users.id, { onDelete: 'set null' }),
		createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [unique().on(table.date, table.name)],
);

export const checkins = pg.table(
	'checkins',
	{
		id: uuid().defaultRandom().primaryKey(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
		date: date().notNull(),
		mode: checkinModeEnum().notNull(),
		method: checkinMethodEnum().default('app').notNull(),
		checkedInAt: timestamp({ withTimezone: true }).notNull(),
		isLate: boolean().default(false).notNull(),
		points: integer().default(0).notNull(),
		xpEarned: integer().default(0).notNull(),
		freezeUsed: boolean().default(false).notNull(),
		createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [unique().on(table.userId, table.date)],
);
