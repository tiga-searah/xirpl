import { t, type UnwrapSchema } from 'elysia';
import {
	userDecorationSelectSchema,
	userSelectSchema,
} from '../../lib/db/types';
import { GamificationModel } from '../gamification/model';

export const UsersModel = {
	listQuery: t.Object({
		page: t.Optional(t.Numeric({ minimum: 1 })),
		limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
		search: t.Optional(t.String()),
		role: t.Optional(
			t.Union([t.Literal('student'), t.Literal('teacher'), t.Literal('admin')]),
		),
		includeDeleted: t.Optional(t.Boolean()),
	}),
	updateMeBody: t.Object({
		username: t.Optional(
			t.String({
				pattern: '^[a-zA-Z0-9._-]{3,32}$',
				description: 'Unique username (3-32 chars, letters/numbers/._-).',
			}),
		),
		avatarUrl: t.Optional(t.Nullable(t.String({ minLength: 1 }))),
		bio: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
		profileColor: t.Optional(
			t.Nullable(
				t.String({
					pattern: '^#[0-9a-fA-F]{6}$',
					description: 'Hex color (#RRGGBB).',
				}),
			),
		),
	}),
	createUserBody: t.Object({
		email: t.String({ format: 'email' }),
		username: t.String({ pattern: '^[a-zA-Z0-9._-]{3,32}$' }),
		displayName: t.String({ minLength: 1, maxLength: 120 }),
		password: t.Optional(t.String({ minLength: 8 })),
		role: t.Optional(
			t.Union([t.Literal('student'), t.Literal('teacher'), t.Literal('admin')]),
		),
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
		password: t.Optional(t.String({ minLength: 8 })),
		role: t.Optional(
			t.Union([t.Literal('student'), t.Literal('teacher'), t.Literal('admin')]),
		),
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
	usernameParams: t.Object({
		username: t.String({ minLength: 1 }),
	}),
	userIdParams: t.Object({
		id: t.String({ format: 'uuid' }),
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
			description: 'Permission scope or <resource>.* wildcard.',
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
				'role',
				'avatarUrl',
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
				'role',
				'avatarUrl',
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
				'role',
				'avatarUrl',
				'bio',
				'profileColor',
				'xp',
				'streakCount',
			]),
			t.Object({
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
		data: t.Array(t.Omit(userSelectSchema, ['passwordHash'])),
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
	permissionsResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			userId: t.String({ format: 'uuid' }),
			role: t.Union([
				t.Literal('student'),
				t.Literal('teacher'),
				t.Literal('admin'),
			]),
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
export type UpdateMeInput = UnwrapSchema<typeof UsersModel.updateMeBody>;
export type CreateUserInput = UnwrapSchema<typeof UsersModel.createUserBody>;
export type UpdateUserInput = UnwrapSchema<typeof UsersModel.updateUserBody>;
