import { sql } from 'drizzle-orm';
import {
	boolean,
	date,
	index,
	integer,
	numeric,
	snakeCase as pg,
	text,
	timestamp,
	unique,
	uniqueIndex,
	uuid,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import {
	decorationTypeEnum,
	leaderboardCategoryEnum,
	questStatusEnum,
} from './enums';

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
		seenAt: timestamp({ withTimezone: true }),
	},
	(table) => [
		unique().on(table.userId, table.decorationSlug),
		uniqueIndex('user_decorations_one_equipped_idx')
			.on(table.userId, table.decorationType)
			.where(sql`${table.isEquipped} = true`),
	],
);

export const userBadges = pg.table(
	'user_badges',
	{
		id: uuid().defaultRandom().primaryKey(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
		badgeSlug: text().notNull(),
		periodMonth: text(),
		awardedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
		seenAt: timestamp({ withTimezone: true }),
	},
	(table) => [
		uniqueIndex('user_badges_permanent_unique_idx')
			.on(table.userId, table.badgeSlug)
			.where(sql`${table.periodMonth} IS NULL`),
		uniqueIndex('user_badges_monthly_unique_idx')
			.on(table.userId, table.badgeSlug, table.periodMonth)
			.where(sql`${table.periodMonth} IS NOT NULL`),
	],
);

export const userAchievements = pg.table(
	'user_achievements',
	{
		id: uuid().defaultRandom().primaryKey(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
		achievementSlug: text().notNull(),
		progress: integer().default(0).notNull(),
		unlockedAt: timestamp({ withTimezone: true }),
		seenAt: timestamp({ withTimezone: true }),
	},
	(table) => [unique().on(table.userId, table.achievementSlug)],
);

export const userQuests = pg.table(
	'user_quests',
	{
		id: uuid().defaultRandom().primaryKey(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
		questSlug: text().notNull(),
		assignedDate: date().notNull(),
		expiresAt: timestamp({ withTimezone: true }).notNull(),
		progress: integer().default(0).notNull(),
		status: questStatusEnum().default('active').notNull(),
		completedAt: timestamp({ withTimezone: true }),
	},
	(table) => [unique().on(table.userId, table.questSlug, table.assignedDate)],
);

export const userStats = pg.table('user_stats', {
	userId: uuid()
		.primaryKey()
		.references(() => users.id, { onDelete: 'cascade' }),
	onTimeCheckins: integer().default(0).notNull(),
	freezeUsedCount: integer().default(0).notNull(),
	totalJournalPoints: integer().default(0).notNull(),
	perfectJournalDays: integer().default(0).notNull(),
	fullCoreWorshipDays: integer().default(0).notNull(),
	extraSunnahCount: integer().default(0).notNull(),
	verifiedWorkouts: integer().default(0).notNull(),
	totalStudyMinutes: integer().default(0).notNull(),
	completedAssignments: integer().default(0).notNull(),
	earlyAssignments: integer().default(0).notNull(),
	paidDuesCount: integer().default(0).notNull(),
	onTimeDuesCount: integer().default(0).notNull(),
	recordedTxCount: integer().default(0).notNull(),
	completedChecklistsBeforeH0: integer().default(0).notNull(),
	completedQuestsCount: integer().default(0).notNull(),
	updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const events = pg.table('events', {
	id: uuid().defaultRandom().primaryKey(),
	name: text().notNull(),
	description: text(),
	multiplier: numeric({ precision: 4, scale: 2 }).default('1.00').notNull(),
	targetModule: text().notNull(),
	startsAt: timestamp({ withTimezone: true }).notNull(),
	endsAt: timestamp({ withTimezone: true }).notNull(),
	createdBy: uuid().references(() => users.id, { onDelete: 'set null' }),
	createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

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

export const leaderboardSnapshots = pg.table(
	'leaderboard_snapshots',
	{
		id: uuid().defaultRandom().primaryKey(),
		periodMonth: text().notNull(),
		category: leaderboardCategoryEnum().notNull(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
		score: integer().notNull(),
		tieBreakerTs: timestamp({ withTimezone: true }).notNull(),
		rank: integer().notNull(),
		createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		unique().on(table.periodMonth, table.category, table.userId),
		index('leaderboard_snapshots_month_cat_rank_idx').on(
			table.periodMonth,
			table.category,
			table.rank,
		),
	],
);
