import { sql } from 'drizzle-orm';
import {
	boolean,
	index,
	integer,
	snakeCase as pg,
	text,
	timestamp,
	unique,
	uniqueIndex,
	uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { decorationTypeEnum } from './enums';

export const userDecorations = pg.table(
	'user_decorations',
	{
		id: uuid().defaultRandom().primaryKey(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
		decorationSlug: text().notNull(),
		decorationType: decorationTypeEnum().notNull(),
		isEquipped: boolean().default(false).notNull(),
		unlockedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		unique().on(table.userId, table.decorationSlug),
		uniqueIndex('user_decorations_one_equipped_idx')
			.on(table.userId, table.decorationType)
			.where(sql`${table.isEquipped} = true`),
	],
);

export const xpLogs = pg.table(
	'xp_logs',
	{
		id: uuid().defaultRandom().primaryKey(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
		sourceType: text().notNull(),
		sourceId: uuid(),
		amount: integer().notNull(),
		description: text(),
		createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index('xp_logs_user_created_at_idx').on(table.userId, table.createdAt),
	],
);
