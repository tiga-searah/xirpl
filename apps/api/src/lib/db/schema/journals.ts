import {
	boolean,
	date,
	integer,
	numeric,
	snakeCase as pg,
	text,
	timestamp,
	unique,
	uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { checkins } from './checkins';
import { exerciseIntensityEnum, journalTypeEnum } from './enums';

export const journals = pg.table(
	'journals',
	{
		id: uuid().defaultRandom().primaryKey(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
		date: date().notNull(),
		type: journalTypeEnum().default('habit').notNull(),
		checkinId: uuid().references(() => checkins.id, { onDelete: 'set null' }),
		checkinPoints: integer().default(0).notNull(),
		totalPoints: integer().default(0).notNull(),
		xpEarned: integer().default(0).notNull(),
		multiplier: numeric({ precision: 4, scale: 2 }).default('1.00').notNull(),
		createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [unique().on(table.userId, table.date, table.type)],
);

export const journalWorshipEntries = pg.table('journal_worship_entries', {
	id: uuid().defaultRandom().primaryKey(),
	journalId: uuid()
		.references(() => journals.id, { onDelete: 'cascade' })
		.notNull(),
	name: text().notNull(),
	isCore: boolean().default(false).notNull(),
	completed: boolean().default(false).notNull(),
	points: integer().default(0).notNull(),
});

export const journalExerciseEntries = pg.table('journal_exercise_entries', {
	id: uuid().defaultRandom().primaryKey(),
	journalId: uuid()
		.references(() => journals.id, { onDelete: 'cascade' })
		.unique()
		.notNull(),
	performed: boolean().notNull(),
	skipReason: text(),
	exerciseType: text(),
	intensity: exerciseIntensityEnum(),
	durationMinutes: integer(),
	proofUrl: text(),
	points: integer().default(0).notNull(),
});

export const journalStudyEntries = pg.table('journal_study_entries', {
	id: uuid().defaultRandom().primaryKey(),
	journalId: uuid()
		.references(() => journals.id, { onDelete: 'cascade' })
		.unique()
		.notNull(),
	performed: boolean().notNull(),
	skipReason: text(),
	topic: text(),
	media: text(),
	durationMinutes: integer(),
	startProofUrl: text(),
	finishProofUrl: text(),
	points: integer().default(0).notNull(),
});
