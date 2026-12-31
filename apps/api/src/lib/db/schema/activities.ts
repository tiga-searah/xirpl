import {
	boolean,
	index,
	integer,
	snakeCase as pg,
	text,
	timestamp,
	uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';

export const bazaarOrders = pg.table(
	'bazaar_orders',
	{
		id: uuid().defaultRandom().primaryKey(),
		buyerName: text().notNull(),
		sellerName: text().notNull(),
		foodQty: integer().default(0).notNull(),
		drinkQty: integer().default(0).notNull(),
		foodFlavors: text().array().default([]).notNull(),
		price: integer().default(0).notNull(),
		location: text(),
		notes: text(),
		done: boolean().default(false).notNull(),
		recordedBy: uuid().references(() => users.id, { onDelete: 'set null' }),
		createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [index('bazaar_orders_created_at_idx').on(table.createdAt)],
);
