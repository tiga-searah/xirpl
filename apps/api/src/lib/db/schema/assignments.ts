import { sql } from 'drizzle-orm';
import {
	integer,
	jsonb,
	snakeCase as pg,
	primaryKey,
	text,
	timestamp,
	unique,
	uniqueIndex,
	uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { assignmentSourceEnum, submissionStatusEnum } from './enums';

export const assignments = pg.table(
	'assignments',
	{
		id: uuid().defaultRandom().primaryKey(),
		title: text().notNull(),
		description: text(),
		topic: text(),
		maxPoints: integer(),
		deadline: timestamp({ withTimezone: true }),
		source: assignmentSourceEnum().default('internal').notNull(),
		classroomCourseId: text(),
		classroomItemId: text(),
		classroomUrl: text(),
		attachments: jsonb().$type<AssignmentAttachment[]>().default([]).notNull(),
		createdBy: uuid().references(() => users.id, { onDelete: 'set null' }),
		createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		uniqueIndex('assignments_classroom_item_unique_idx')
			.on(table.classroomCourseId, table.classroomItemId)
			.where(
				sql`${table.classroomCourseId} IS NOT NULL AND ${table.classroomItemId} IS NOT NULL`,
			),
	],
);

export const assignmentSubmissions = pg.table(
	'assignment_submissions',
	{
		id: uuid().defaultRandom().primaryKey(),
		assignmentId: uuid()
			.references(() => assignments.id, { onDelete: 'cascade' })
			.notNull(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
		status: submissionStatusEnum().default('pending').notNull(),
		completedAt: timestamp({ withTimezone: true }),
		xpEarned: integer().default(0).notNull(),
	},
	(table) => [unique().on(table.assignmentId, table.userId)],
);

export const assignmentRecipients = pg.table(
	'assignment_recipients',
	{
		assignmentId: uuid()
			.references(() => assignments.id, { onDelete: 'cascade' })
			.notNull(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
	},
	(table) => [primaryKey({ columns: [table.assignmentId, table.userId] })],
);

export interface AssignmentAttachment {
	title: string;
	url: string;
	type?: 'link' | 'file' | 'drive' | 'youtube' | 'form';
}
