import {
	index,
	jsonb,
	snakeCase as pg,
	text,
	timestamp,
	uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { notificationTypeEnum, pushPlatformEnum } from './enums';

export const pushTokens = pg.table('push_tokens', {
	id: uuid().defaultRandom().primaryKey(),
	userId: uuid()
		.references(() => users.id, { onDelete: 'cascade' })
		.notNull(),
	token: text().unique().notNull(),
	platform: pushPlatformEnum().notNull(),
	updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const notifications = pg.table(
	'notifications',
	{
		id: uuid().defaultRandom().primaryKey(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
		type: notificationTypeEnum().notNull(),
		title: text().notNull(),
		body: text().notNull(),
		data: jsonb().$type<Record<string, unknown>>().default({}).notNull(),
		readAt: timestamp({ withTimezone: true }),
		createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index('notifications_user_created_at_idx').on(
			table.userId,
			table.createdAt,
		),
		index('notifications_user_read_at_idx').on(table.userId, table.readAt),
	],
);
