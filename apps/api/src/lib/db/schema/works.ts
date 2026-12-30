import {
	integer,
	jsonb,
	snakeCase as pg,
	primaryKey,
	text,
	timestamp,
	unique,
	uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { submissionStatusEnum, workTypeEnum } from './enums';

export const works = pg.table('works', {
	id: uuid().defaultRandom().primaryKey(),
	type: workTypeEnum().default('assignment').notNull(),
	title: text().notNull(),
	description: text(),
	topic: text(),
	maxPoints: integer(),
	deadline: timestamp({ withTimezone: true }),
	attachments: jsonb().$type<WorkAttachment[]>().default([]).notNull(),
	createdBy: uuid().references(() => users.id, { onDelete: 'set null' }),
	createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const workSubmissions = pg.table(
	'work_submissions',
	{
		id: uuid().defaultRandom().primaryKey(),
		workId: uuid()
			.references(() => works.id, { onDelete: 'cascade' })
			.notNull(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
		status: submissionStatusEnum().default('pending').notNull(),
		completedAt: timestamp({ withTimezone: true }),
		xpEarned: integer().default(0).notNull(),
	},
	(table) => [unique().on(table.workId, table.userId)],
);

export const workRecipients = pg.table(
	'work_recipients',
	{
		workId: uuid()
			.references(() => works.id, { onDelete: 'cascade' })
			.notNull(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
	},
	(table) => [primaryKey({ columns: [table.workId, table.userId] })],
);

export interface WorkAttachment {
	title: string;
	url: string;
	type?: 'link' | 'file' | 'drive' | 'youtube' | 'form';
	thumbnailUrl?: string;
}
