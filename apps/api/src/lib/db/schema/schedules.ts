import { sql } from 'drizzle-orm';
import {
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
import { dayOfWeekEnum, scheduleSlotTypeEnum } from './enums';

export const scheduleSlots = pg.table(
	'schedule_slots',
	{
		id: uuid().defaultRandom().primaryKey(),
		day: dayOfWeekEnum().notNull(),
		slotType: scheduleSlotTypeEnum().notNull(),
		periodNumber: integer(),
		label: text().notNull(),
		startTime: text().notNull(),
		endTime: text().notNull(),
		note: text(),
		sortOrder: integer().default(0).notNull(),
		updatedBy: uuid().references(() => users.id, { onDelete: 'set null' }),
		updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		unique().on(table.day, table.sortOrder),
		uniqueIndex('schedule_slots_day_period_idx')
			.on(table.day, table.periodNumber)
			.where(sql`${table.periodNumber} IS NOT NULL`),
	],
);

export const lessonSchedules = pg.table(
	'lesson_schedules',
	{
		id: uuid().defaultRandom().primaryKey(),
		day: dayOfWeekEnum().notNull(),
		startPeriod: integer().notNull(),
		endPeriod: integer().notNull(),
		subject: text().notNull(),
		color: text(),
		teacherId: uuid().references(() => users.id, { onDelete: 'set null' }),
		room: text(),
		updatedBy: uuid().references(() => users.id, { onDelete: 'set null' }),
		updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index('lesson_schedules_day_period_idx').on(table.day, table.startPeriod),
	],
);

export const dutySchedules = pg.table(
	'duty_schedules',
	{
		id: uuid().defaultRandom().primaryKey(),
		day: dayOfWeekEnum().notNull(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
		notes: text(),
		updatedBy: uuid().references(() => users.id, { onDelete: 'set null' }),
		createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [unique().on(table.day, table.userId)],
);
