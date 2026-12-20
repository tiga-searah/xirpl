import {
	boolean,
	integer,
	snakeCase as pg,
	primaryKey,
	text,
	timestamp,
	uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';

export const announcements = pg.table('announcements', {
	id: uuid().defaultRandom().primaryKey(),
	title: text().notNull(),
	content: text().notNull(),
	reminderAt: timestamp({ withTimezone: true }),
	remindedAt: timestamp({ withTimezone: true }),
	rsvpEnabled: boolean().default(false).notNull(),
	createdBy: uuid().references(() => users.id, { onDelete: 'set null' }),
	createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const announcementTodos = pg.table('announcement_todos', {
	id: uuid().defaultRandom().primaryKey(),
	announcementId: uuid()
		.references(() => announcements.id, { onDelete: 'cascade' })
		.notNull(),
	label: text().notNull(),
	sortOrder: integer().default(0).notNull(),
});

export const announcementTodoChecks = pg.table(
	'announcement_todo_checks',
	{
		todoId: uuid()
			.references(() => announcementTodos.id, { onDelete: 'cascade' })
			.notNull(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
		checked: boolean().default(false).notNull(),
		checkedAt: timestamp({ withTimezone: true }),
	},
	(table) => [primaryKey({ columns: [table.todoId, table.userId] })],
);

export const announcementRsvps = pg.table(
	'announcement_rsvps',
	{
		announcementId: uuid()
			.references(() => announcements.id, { onDelete: 'cascade' })
			.notNull(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
		createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [primaryKey({ columns: [table.announcementId, table.userId] })],
);
