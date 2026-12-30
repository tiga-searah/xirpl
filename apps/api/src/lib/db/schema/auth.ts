import {
	type AnyPgColumn,
	boolean,
	index,
	integer,
	jsonb,
	snakeCase as pg,
	text,
	timestamp,
	unique,
	uuid,
} from 'drizzle-orm/pg-core';
import { userGenderEnum, userRoleEnum } from './enums';

export const users = pg.table('users', {
	id: uuid().defaultRandom().primaryKey(),
	email: text().unique().notNull(),
	username: text().unique().notNull(),
	displayName: text().notNull(),
	nis: text().unique(),
	passwordHash: text(),
	role: userRoleEnum().default('student').notNull(),
	gender: userGenderEnum(),
	avatarUrl: text(),
	bannerUrl: text(),
	bio: text(),
	profileColor: text(),
	featuredAchievements: jsonb().$type<(string | null)[] | null>(),
	featuredBadges: jsonb().$type<(string | null)[] | null>(),
	profileVisibility: jsonb()
		.$type<{
			featuredMedals: boolean;
			featuredBadges: boolean;
			recentlyEarned: boolean;
			journals: boolean;
			assignments: boolean;
		}>()
		.notNull()
		.default({
			featuredMedals: true,
			featuredBadges: true,
			recentlyEarned: true,
			journals: true,
			assignments: true,
		}),
	xp: integer().default(0).notNull(),
	streakCount: integer().default(0).notNull(),
	streakUpdatedAt: timestamp({ withTimezone: true }),
	streakFreezes: integer().default(2).notNull(),
	lastClassroomSyncAt: timestamp({ withTimezone: true }),
	lastSeenAt: timestamp({ withTimezone: true }),
	lastSignedInAt: timestamp({ withTimezone: true }),
	rfidUid: text().unique(),
	deletedAt: timestamp({ withTimezone: true }),
	createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const userPermissions = pg.table(
	'user_permissions',
	{
		id: uuid().defaultRandom().primaryKey(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
		scope: text().notNull(),
		allowed: boolean().default(true).notNull(),
		createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [unique().on(table.userId, table.scope)],
);

export const oauthAccounts = pg.table(
	'oauth_accounts',
	{
		id: uuid().defaultRandom().primaryKey(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
		provider: text().notNull(),
		providerAccountId: text().notNull(),
		accessToken: text().notNull(),
		refreshToken: text(),
		scope: text(),
		classroomSyncEnabled: boolean().default(false).notNull(),
		expiresAt: timestamp({ withTimezone: true }),
		updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [unique().on(table.provider, table.providerAccountId)],
);

export const sessions = pg.table(
	'sessions',
	{
		id: uuid().defaultRandom().primaryKey(),
		userId: uuid()
			.references(() => users.id, { onDelete: 'cascade' })
			.notNull(),
		refreshTokenHash: text().unique().notNull(),
		ip: text(),
		userAgent: text(),
		expiresAt: timestamp({ withTimezone: true }).notNull(),
		refreshedAt: timestamp({ withTimezone: true }),
		revokedAt: timestamp({ withTimezone: true }),
		lastUsedAt: timestamp({ withTimezone: true }),
		createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [index('sessions_user_id_idx').on(table.userId)],
);

export const classPositions = pg.table(
	'class_positions',
	{
		id: uuid().defaultRandom().primaryKey(),
		title: text().notNull(),
		userId: uuid().references(() => users.id, { onDelete: 'set null' }),
		parentId: uuid().references((): AnyPgColumn => classPositions.id, {
			onDelete: 'set null',
		}),
		order: integer().default(0).notNull(),
		createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [index('class_positions_parent_id_idx').on(table.parentId)],
);

export const userSettings = pg.table('user_settings', {
	userId: uuid()
		.primaryKey()
		.references(() => users.id, { onDelete: 'cascade' }),
	pushCheckinReminder: boolean().default(true).notNull(),
	pushJournalReminder: boolean().default(true).notNull(),
	pushAnnouncements: boolean().default(true).notNull(),
	emailAnnouncements: boolean().default(true).notNull(),
	pushAwards: boolean().default(true).notNull(),
	updatedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});
