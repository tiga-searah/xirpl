import { snakeCase as pg, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { users } from './auth';
import { pushPlatformEnum } from './enums';

export const pushTokens = pg.table('push_tokens', {
	id: uuid().defaultRandom().primaryKey(),
	userId: uuid()
		.references(() => users.id, { onDelete: 'cascade' })
		.notNull(),
	token: text().unique().notNull(),
	platform: pushPlatformEnum().notNull(),
	updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});
