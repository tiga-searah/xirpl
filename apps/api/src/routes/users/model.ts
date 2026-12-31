import { t, type UnwrapSchema } from 'elysia';
import { GamificationModel } from '#/routes/gamification/model';
import {
	sessionSelectSchema,
	userDecorationSelectSchema,
	userSelectSchema,
} from '#lib/db/types';

const enums = {
	role: t.UnionEnum(['student', 'teacher', 'admin']),
	gender: t.UnionEnum(['male', 'female']),
	sortBy: t.UnionEnum(['displayName', 'username', 'nis', 'createdAt']),
	sortDir: t.UnionEnum(['asc', 'desc']),
};

export const UsersModel = {
	enums,
	listQuery: t.Object({
		page: t.Optional(t.Numeric({ minimum: 1 })),
		limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
		search: t.Optional(t.String()),
		role: t.Optional(enums.role),
		position: t.Optional(t.String({ maxLength: 100 })),
		hasPosition: t.Optional(t.BooleanString()),
		sortBy: t.Optional(enums.sortBy),
		sortDir: t.Optional(enums.sortDir),
		includeDeleted: t.Optional(t.BooleanString()),
	}),
	updateMeBody: t.Object({
		username: t.Optional(
			t.String({
				pattern: '^[a-zA-Z0-9._-]{3,32}$',
				description: 'Unique username (3-32 chars, letters/numbers/._-).',
			}),
		),
		avatarUrl: t.Optional(t.Nullable(t.String({ minLength: 1 }))),
		bannerUrl: t.Optional(t.Nullable(t.String({ minLength: 1 }))),
		bio: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
		profileColor: t.Optional(
			t.Nullable(
				t.String({
					pattern: '^#[0-9a-fA-F]{6}$',
					description: 'Hex color (#RRGGBB).',
				}),
			),
		),
		featuredAchievements: t.Optional(
			t.Nullable(t.Array(t.Nullable(t.String({ minLength: 1 })))),
		),
		featuredBadges: t.Optional(
			t.Nullable(t.Array(t.Nullable(t.String({ minLength: 1 })))),
		),
		profileVisibility: t.Optional(
			t.Object({
				featuredMedals: t.Optional(t.Boolean()),
				featuredBadges: t.Optional(t.Boolean()),
				recentlyEarned: t.Optional(t.Boolean()),
				journals: t.Optional(t.Boolean()),
				assignments: t.Optional(t.Boolean()),
			}),
		),
	}),
	createUserBody: t.Object({
		email: t.String({ format: 'email' }),
		username: t.String({ pattern: '^[a-zA-Z0-9._-]{3,32}$' }),
		displayName: t.String({ minLength: 1, maxLength: 120 }),
		nis: t.Optional(t.Nullable(t.String({ minLength: 1, maxLength: 32 }))),
		password: t.Optional(t.String({ minLength: 8 })),
		role: t.Optional(enums.role),
		gender: t.Optional(t.Nullable(enums.gender)),
		avatarUrl: t.Optional(t.Nullable(t.String({ minLength: 1 }))),
		bio: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
		profileColor: t.Optional(
			t.Nullable(t.String({ pattern: '^#[0-9a-fA-F]{6}$' })),
		),
		rfidUid: t.Optional(t.Nullable(t.String({ minLength: 1 }))),
	}),
	updateUserBody: t.Object({
		email: t.Optional(t.String({ format: 'email' })),
		username: t.Optional(t.String({ pattern: '^[a-zA-Z0-9._-]{3,32}$' })),
		displayName: t.Optional(t.String({ minLength: 1, maxLength: 120 })),
		nis: t.Optional(t.Nullable(t.String({ minLength: 1, maxLength: 32 }))),
		password: t.Optional(t.String({ minLength: 8 })),
		role: t.Optional(enums.role),
		gender: t.Optional(t.Nullable(enums.gender)),
		avatarUrl: t.Optional(t.Nullable(t.String({ minLength: 1 }))),
		bio: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
		profileColor: t.Optional(
			t.Nullable(t.String({ pattern: '^#[0-9a-fA-F]{6}$' })),
		),
		rfidUid: t.Optional(t.Nullable(t.String({ minLength: 1 }))),
		deletedAt: t.Optional(
			t.Nullable(
				t.String({
					format: 'date-time',
					description: 'ISO timestamp to soft-deactivate, or null to restore.',
				}),
			),
		),
	}),
	createPositionBody: t.Object({
		title: t.String({ minLength: 1, maxLength: 120 }),
		userId: t.Optional(t.Nullable(t.String({ format: 'uuid' }))),
		parentId: t.Optional(t.Nullable(t.String({ format: 'uuid' }))),
		order: t.Optional(t.Integer({ minimum: 0, maximum: 1000 })),
	}),
	updatePositionBody: t.Object({
		title: t.Optional(t.String({ minLength: 1, maxLength: 120 })),
		userId: t.Optional(t.Nullable(t.String({ format: 'uuid' }))),
		parentId: t.Optional(t.Nullable(t.String({ format: 'uuid' }))),
		order: t.Optional(t.Integer({ minimum: 0, maximum: 1000 })),
	}),
	userTargetParams: t.Object({
		id: t.String({
			minLength: 1,
			description: 'Target user UUID, username, or "me".',
		}),
	}),
	userIdParams: t.Object({
		id: t.String({ format: 'uuid' }),
	}),
	userSessionParams: t.Object({
		id: t.String({ format: 'uuid' }),
		sessionId: t.String({ format: 'uuid' }),
	}),
	deleteQuery: t.Object({
		hard: t.Optional(
			t.Boolean({
				description: 'When true, permanently deletes the user row (CASCADE).',
			}),
		),
	}),
	permissionParams: t.Object({
		id: t.String({ format: 'uuid' }),
		scope: t.String({
			minLength: 1,
			description: 'Permission scope or <prefix>.* wildcard.',
		}),
	}),
	setPermissionBody: t.Object({
		allowed: t.Boolean(),
	}),
	meResponse: t.Object({
		success: t.Literal(true),
		data: t.Intersect([
			t.Pick(userSelectSchema, [
				'id',
				'email',
				'username',
				'displayName',
				'nis',
				'role',
				'gender',
				'avatarUrl',
				'bannerUrl',
				'bio',
				'profileColor',
				'xp',
				'streakCount',
				'streakUpdatedAt',
				'streakFreezes',
				'lastClassroomSyncAt',
				'lastSeenAt',
				'lastSignedInAt',
				'createdAt',
				'updatedAt',
			]),
			t.Object({
				featuredAchievements: t.Nullable(t.Array(t.Nullable(t.String()))),
				featuredBadges: t.Nullable(t.Array(t.Nullable(t.String()))),
				profileVisibility: t.Object({
					featuredMedals: t.Boolean(),
					featuredBadges: t.Boolean(),
					recentlyEarned: t.Boolean(),
					journals: t.Boolean(),
					assignments: t.Boolean(),
				}),
				equippedDecorations: t.Array(
					t.Pick(userDecorationSelectSchema, [
						'decorationSlug',
						'decorationType',
						'unlockedAt',
					]),
				),
				effectivePermissions: t.Array(t.String()),
			}),
		]),
	}),
	updateMeResponse: t.Object({
		success: t.Literal(true),
		data: t.Intersect([
			t.Pick(userSelectSchema, [
				'id',
				'email',
				'username',
				'displayName',
				'nis',
				'role',
				'gender',
				'avatarUrl',
				'bannerUrl',
				'bio',
				'profileColor',
				'xp',
				'streakCount',
				'streakUpdatedAt',
				'streakFreezes',
				'lastClassroomSyncAt',
				'lastSeenAt',
				'lastSignedInAt',
				'createdAt',
				'updatedAt',
			]),
			t.Object({
				featuredAchievements: t.Nullable(t.Array(t.Nullable(t.String()))),
				featuredBadges: t.Nullable(t.Array(t.Nullable(t.String()))),
				profileVisibility: t.Object({
					featuredMedals: t.Boolean(),
					featuredBadges: t.Boolean(),
					recentlyEarned: t.Boolean(),
					journals: t.Boolean(),
					assignments: t.Boolean(),
				}),
				equippedDecorations: t.Array(
					t.Pick(userDecorationSelectSchema, [
						'decorationSlug',
						'decorationType',
						'unlockedAt',
					]),
				),
				effectivePermissions: t.Array(t.String()),
			}),
		]),
		gamification: t.Optional(GamificationModel.payloadSchema),
	}),
	publicProfileResponse: t.Object({
		success: t.Literal(true),
		data: t.Intersect([
			t.Pick(userSelectSchema, [
				'id',
				'username',
				'displayName',
				'nis',
				'role',
				'gender',
				'avatarUrl',
				'bannerUrl',
				'bio',
				'profileColor',
				'xp',
				'streakCount',
			]),
			t.Object({
				featuredAchievements: t.Nullable(t.Array(t.Nullable(t.String()))),
				featuredBadges: t.Nullable(t.Array(t.Nullable(t.String()))),
				profileVisibility: t.Object({
					featuredMedals: t.Boolean(),
					featuredBadges: t.Boolean(),
					recentlyEarned: t.Boolean(),
					journals: t.Boolean(),
					assignments: t.Boolean(),
				}),
				equippedDecorations: t.Array(
					t.Pick(userDecorationSelectSchema, [
						'decorationSlug',
						'decorationType',
						'unlockedAt',
					]),
				),
			}),
		]),
	}),
	listResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(
			t.Object({
				id: t.String({ format: 'uuid' }),
				username: t.String(),
				displayName: t.String(),
				nis: t.Nullable(t.String()),
				role: enums.role,
				gender: t.Nullable(enums.gender),
				avatarUrl: t.Nullable(t.String()),
				profileColor: t.Nullable(t.String()),
				positions: t.Array(
					t.Object({
						id: t.String({ format: 'uuid' }),
						title: t.String(),
					}),
				),
				email: t.Optional(t.String()),
				bio: t.Optional(t.Nullable(t.String())),
				xp: t.Optional(t.Integer()),
				streakCount: t.Optional(t.Integer()),
				streakUpdatedAt: t.Optional(t.Nullable(t.Date())),
				streakFreezes: t.Optional(t.Integer()),
				lastClassroomSyncAt: t.Optional(t.Nullable(t.Date())),
				lastSeenAt: t.Optional(t.Nullable(t.Date())),
				lastSignedInAt: t.Optional(t.Nullable(t.Date())),
				rfidUid: t.Optional(t.Nullable(t.String())),
				deletedAt: t.Optional(t.Nullable(t.Date())),
				createdAt: t.Optional(t.Date()),
				updatedAt: t.Optional(t.Date()),
			}),
		),
		meta: t.Object({
			page: t.Number(),
			limit: t.Number(),
			total: t.Number(),
		}),
	}),
	userResponse: t.Object({
		success: t.Literal(true),
		data: t.Omit(userSelectSchema, ['passwordHash']),
	}),
	deleteResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			deleted: t.Boolean(),
			hard: t.Boolean(),
		}),
	}),
	structureResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(t.Any()),
	}),
	positionResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			title: t.String(),
			userId: t.Nullable(t.String({ format: 'uuid' })),
			parentId: t.Nullable(t.String({ format: 'uuid' })),
			order: t.Integer(),
			createdAt: t.Date(),
			updatedAt: t.Date(),
		}),
	}),
	deletePositionResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			deleted: t.Literal(true),
		}),
	}),
	permissionsResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			userId: t.String({ format: 'uuid' }),
			role: enums.role,
			isAdmin: t.Boolean(),
			overrides: t.Array(
				t.Object({
					id: t.String({ format: 'uuid' }),
					scope: t.String(),
					allowed: t.Boolean(),
					createdAt: t.Date(),
				}),
			),
			effectivePermissions: t.Array(t.String()),
		}),
	}),
	setPermissionResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			override: t.Object({
				id: t.String({ format: 'uuid' }),
				scope: t.String(),
				allowed: t.Boolean(),
				createdAt: t.Date(),
			}),
			effectivePermissions: t.Array(t.String()),
		}),
	}),
	deletePermissionResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			deleted: t.Literal(true),
			scope: t.String(),
			effectivePermissions: t.Array(t.String()),
		}),
	}),
	userSessionsResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(
			t.Intersect([
				t.Pick(sessionSelectSchema, [
					'id',
					'ip',
					'userAgent',
					'expiresAt',
					'refreshedAt',
					'lastUsedAt',
					'createdAt',
				]),
				t.Object({
					isCurrent: t.Boolean(),
				}),
			]),
		),
	}),
	revokeUserSessionResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			revoked: t.Boolean(),
		}),
	}),
	revokeAllUserSessionsResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			revokedCount: t.Number(),
		}),
	}),
	updateSettingsBody: t.Object({
		pushCheckinReminder: t.Optional(t.Boolean()),
		pushJournalReminder: t.Optional(t.Boolean()),
		pushAnnouncements: t.Optional(t.Boolean()),
		emailAnnouncements: t.Optional(t.Boolean()),
		pushAwards: t.Optional(t.Boolean()),
	}),
	settingsResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			pushCheckinReminder: t.Boolean(),
			pushJournalReminder: t.Boolean(),
			pushAnnouncements: t.Boolean(),
			emailAnnouncements: t.Boolean(),
			pushAwards: t.Boolean(),
			updatedAt: t.Nullable(t.Date()),
		}),
	}),
	errorResponse: t.Object({
		success: t.Literal(false),
		error: t.Object({
			code: t.String(),
			message: t.String(),
			details: t.Unknown(),
		}),
	}),
};

export type ListUsersQuery = UnwrapSchema<typeof UsersModel.listQuery>;
export type UpdateSettingsInput = UnwrapSchema<
	typeof UsersModel.updateSettingsBody
>;
export type UpdateMeInput = UnwrapSchema<typeof UsersModel.updateMeBody>;
export type CreateUserInput = UnwrapSchema<typeof UsersModel.createUserBody>;
export type UpdateUserInput = UnwrapSchema<typeof UsersModel.updateUserBody>;
export type CreatePositionInput = UnwrapSchema<
	typeof UsersModel.createPositionBody
>;
export type UpdatePositionInput = UnwrapSchema<
	typeof UsersModel.updatePositionBody
>;
