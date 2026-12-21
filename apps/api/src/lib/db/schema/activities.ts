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
import { activityStatusEnum } from './enums';

export const activities = pg.table('activities', {
	id: uuid().defaultRandom().primaryKey(),
	slug: text().unique().notNull(),
	name: text().notNull(),
	status: activityStatusEnum().default('active').notNull(),
	createdBy: uuid().references(() => users.id, { onDelete: 'set null' }),
	createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const bazaarOrders = pg.table(
	'bazaar_orders',
	{
		id: uuid().defaultRandom().primaryKey(),
		activityId: uuid()
			.references(() => activities.id, { onDelete: 'cascade' })
			.notNull(),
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
	(table) => [
		index('bazaar_orders_activity_created_at_idx').on(
			table.activityId,
			table.createdAt,
		),
	],
);
