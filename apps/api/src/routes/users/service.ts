import { and, asc, count, eq, ilike, isNull, or } from 'drizzle-orm';
import { db } from '../../lib/db';
import { sessions, userPermissions, users } from '../../lib/db/schema/auth';
import { evaluateGamification } from '../../lib/gamification/engine';
import { AppError, isUniqueViolation } from '../../lib/utils/errors';
import {
	computeEffectivePermissions,
	isValidPermissionScope,
} from '../../lib/utils/permissions';
import type {
	CreateUserInput,
	ListUsersQuery,
	UpdateMeInput,
	UpdateUserInput,
} from './model';

export const Users = {
	/**
	 * Fetches the authenticated user's profile with equipped decorations and effective permissions.
	 * @param userId Authenticated user ID.
	 * @returns User profile, equipped decorations, and computed permission scopes.
	 */
	async getMe(userId: string) {
		const user = await db.query.users.findFirst({
			where: {
				id: userId,
				deletedAt: { isNull: true },
			},
			columns: {
				id: true,
				email: true,
				username: true,
				displayName: true,
				role: true,
				avatarUrl: true,
				bio: true,
				profileColor: true,
				xp: true,
				streakCount: true,
				streakUpdatedAt: true,
				streakFreezes: true,
				lastClassroomSyncAt: true,
				lastSeenAt: true,
				lastSignedInAt: true,
				createdAt: true,
				updatedAt: true,
			},
			with: {
				decorations: {
					where: { isEquipped: true },
					columns: {
						decorationSlug: true,
						decorationType: true,
						unlockedAt: true,
					},
				},
				permissions: {
					columns: {
						scope: true,
						allowed: true,
					},
				},
			},
		});

		if (!user) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		return {
			id: user.id,
			email: user.email,
			username: user.username,
			displayName: user.displayName,
			role: user.role,
			avatarUrl: user.avatarUrl,
			bio: user.bio,
			profileColor: user.profileColor,
			xp: user.xp,
			streakCount: user.streakCount,
			streakUpdatedAt: user.streakUpdatedAt,
			streakFreezes: user.streakFreezes,
			lastClassroomSyncAt: user.lastClassroomSyncAt,
			lastSeenAt: user.lastSeenAt,
			lastSignedInAt: user.lastSignedInAt,
			createdAt: user.createdAt,
			updatedAt: user.updatedAt,
			equippedDecorations: user.decorations,
			effectivePermissions: computeEffectivePermissions(
				user.role,
				user.permissions,
			),
		};
	},

	/**
	 * Updates editable self-service profile fields for the authenticated user.
	 * @param userId Authenticated user ID.
	 * @param input Validated editable profile payload.
	 * @returns Refreshed user profile with decorations and effective permissions.
	 */
	async updateMe(userId: string, input: UpdateMeInput) {
		const updates: {
			username?: string;
			avatarUrl?: string | null;
			bio?: string | null;
			profileColor?: string | null;
			updatedAt?: Date;
		} = {};

		if (input.username !== undefined) {
			const normalized = input.username.trim().toLowerCase();
			if (normalized === 'me') {
				throw new AppError('BAD_REQUEST', 'Username "me" is reserved.');
			}
			updates.username = normalized;
		}
		if (input.avatarUrl !== undefined) updates.avatarUrl = input.avatarUrl;
		if (input.bio !== undefined) updates.bio = input.bio;
		if (input.profileColor !== undefined) {
			updates.profileColor = input.profileColor;
		}

		if (Object.keys(updates).length === 0) {
			return { data: await this.getMe(userId), gamification: undefined };
		}

		updates.updatedAt = new Date();

		try {
			const [updated] = await db
				.update(users)
				.set(updates)
				.where(and(eq(users.id, userId), isNull(users.deletedAt)))
				.returning({ id: users.id });

			if (!updated) {
				throw new AppError('NOT_FOUND', 'User not found.');
			}
		} catch (error) {
			if (isUniqueViolation(error)) {
				throw new AppError('CONFLICT', 'Username is already in use.');
			}
			throw error;
		}

		const gamification = await evaluateGamification({
			type: 'profile.updated',
			userId,
			now: new Date(),
		});
		return { data: await this.getMe(userId), gamification };
	},

	/**
	 * Fetches a public profile and equipped decorations for an active user by username.
	 * @param username Target username (case-insensitive).
	 * @returns Public profile fields and equipped decorations.
	 */
	async getByUsername(username: string) {
		const user = await db.query.users.findFirst({
			where: {
				username: username.trim().toLowerCase(),
				deletedAt: { isNull: true },
			},
			columns: {
				id: true,
				username: true,
				displayName: true,
				role: true,
				avatarUrl: true,
				bio: true,
				profileColor: true,
				xp: true,
				streakCount: true,
			},
			with: {
				decorations: {
					where: { isEquipped: true },
					columns: {
						decorationSlug: true,
						decorationType: true,
						unlockedAt: true,
					},
				},
			},
		});

		if (!user) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		return {
			id: user.id,
			username: user.username,
			displayName: user.displayName,
			role: user.role,
			avatarUrl: user.avatarUrl,
			bio: user.bio,
			profileColor: user.profileColor,
			xp: user.xp,
			streakCount: user.streakCount,
			equippedDecorations: user.decorations,
		};
	},

	/**
	 * Lists users with pagination, search, role, and soft-delete filters.
	 * @param query Pagination and filter parameters.
	 * @returns Matching users (without passwordHash) and pagination metadata.
	 */
	async list(query: ListUsersQuery) {
		const page = query.page ?? 1;
		const limit = query.limit ?? 20;
		const offset = (page - 1) * limit;

		const conditions = [];
		if (!query.includeDeleted) {
			conditions.push(isNull(users.deletedAt));
		}
		if (query.role) {
			conditions.push(eq(users.role, query.role));
		}
		const trimmedSearch = query.search?.trim();
		if (trimmedSearch) {
			const pattern = `%${trimmedSearch}%`;
			conditions.push(
				or(
					ilike(users.email, pattern),
					ilike(users.username, pattern),
					ilike(users.displayName, pattern),
				),
			);
		}

		const where = conditions.length > 0 ? and(...conditions) : undefined;

		const [rows, [countRow]] = await Promise.all([
			db
				.select({
					id: users.id,
					email: users.email,
					username: users.username,
					displayName: users.displayName,
					role: users.role,
					avatarUrl: users.avatarUrl,
					bio: users.bio,
					profileColor: users.profileColor,
					xp: users.xp,
					streakCount: users.streakCount,
					streakUpdatedAt: users.streakUpdatedAt,
					streakFreezes: users.streakFreezes,
					lastClassroomSyncAt: users.lastClassroomSyncAt,
					lastSeenAt: users.lastSeenAt,
					lastSignedInAt: users.lastSignedInAt,
					rfidUid: users.rfidUid,
					deletedAt: users.deletedAt,
					createdAt: users.createdAt,
					updatedAt: users.updatedAt,
				})
				.from(users)
				.where(where)
				.orderBy(asc(users.displayName))
				.limit(limit)
				.offset(offset),
			db.select({ total: count() }).from(users).where(where),
		]);

		return {
			data: rows,
			meta: {
				page,
				limit,
				total: Number(countRow?.total ?? 0),
			},
		};
	},

	/**
	 * Provisions a new user account with optional password hashing for OAuth-only users.
	 * @param input Validated user creation payload.
	 * @returns Created user record without passwordHash.
	 */
	async create(input: CreateUserInput) {
		const username = input.username.trim().toLowerCase();
		if (username === 'me') {
			throw new AppError('BAD_REQUEST', 'Username "me" is reserved.');
		}

		const passwordHash = input.password
			? await Bun.password.hash(input.password)
			: null;

		try {
			const [created] = await db
				.insert(users)
				.values({
					email: input.email.trim().toLowerCase(),
					username,
					displayName: input.displayName.trim(),
					passwordHash,
					role: input.role ?? 'student',
					avatarUrl: input.avatarUrl ?? null,
					bio: input.bio ?? null,
					profileColor: input.profileColor ?? null,
					rfidUid: input.rfidUid ?? null,
				})
				.returning({
					id: users.id,
					email: users.email,
					username: users.username,
					displayName: users.displayName,
					role: users.role,
					avatarUrl: users.avatarUrl,
					bio: users.bio,
					profileColor: users.profileColor,
					xp: users.xp,
					streakCount: users.streakCount,
					streakUpdatedAt: users.streakUpdatedAt,
					streakFreezes: users.streakFreezes,
					lastClassroomSyncAt: users.lastClassroomSyncAt,
					lastSeenAt: users.lastSeenAt,
					lastSignedInAt: users.lastSignedInAt,
					rfidUid: users.rfidUid,
					deletedAt: users.deletedAt,
					createdAt: users.createdAt,
					updatedAt: users.updatedAt,
				});

			if (!created) {
				throw new AppError('INTERNAL_SERVER_ERROR', 'Failed to create user.');
			}

			return created;
		} catch (error) {
			if (isUniqueViolation(error)) {
				throw new AppError(
					'CONFLICT',
					'Email, username, or RFID UID is already in use.',
				);
			}
			throw error;
		}
	},

	/**
	 * Updates user account fields and revokes active sessions when soft-deactivating.
	 * @param actorId Authenticated admin performing the update.
	 * @param userId Target user ID.
	 * @param input Partial user update payload.
	 * @returns Updated user record without passwordHash.
	 */
	async update(actorId: string, userId: string, input: UpdateUserInput) {
		const updates: {
			email?: string;
			username?: string;
			displayName?: string;
			passwordHash?: string;
			role?: 'student' | 'teacher' | 'admin';
			avatarUrl?: string | null;
			bio?: string | null;
			profileColor?: string | null;
			rfidUid?: string | null;
			deletedAt?: Date | null;
			updatedAt?: Date;
		} = {};

		if (input.email !== undefined) {
			updates.email = input.email.trim().toLowerCase();
		}
		if (input.username !== undefined) {
			const normalized = input.username.trim().toLowerCase();
			if (normalized === 'me') {
				throw new AppError('BAD_REQUEST', 'Username "me" is reserved.');
			}
			updates.username = normalized;
		}
		if (input.displayName !== undefined) {
			updates.displayName = input.displayName.trim();
		}
		if (input.password !== undefined) {
			updates.passwordHash = await Bun.password.hash(input.password);
		}
		if (input.role !== undefined) updates.role = input.role;
		if (input.avatarUrl !== undefined) updates.avatarUrl = input.avatarUrl;
		if (input.bio !== undefined) updates.bio = input.bio;
		if (input.profileColor !== undefined) {
			updates.profileColor = input.profileColor;
		}
		if (input.rfidUid !== undefined) updates.rfidUid = input.rfidUid;
		if (input.deletedAt !== undefined) {
			if (input.deletedAt !== null) {
				if (userId === actorId) {
					throw new AppError(
						'BAD_REQUEST',
						'You cannot deactivate your own account.',
					);
				}
				updates.deletedAt = new Date(input.deletedAt);
			} else {
				updates.deletedAt = null;
			}
		}

		if (Object.keys(updates).length === 0) {
			const [existing] = await db
				.select({
					id: users.id,
					email: users.email,
					username: users.username,
					displayName: users.displayName,
					role: users.role,
					avatarUrl: users.avatarUrl,
					bio: users.bio,
					profileColor: users.profileColor,
					xp: users.xp,
					streakCount: users.streakCount,
					streakUpdatedAt: users.streakUpdatedAt,
					streakFreezes: users.streakFreezes,
					lastClassroomSyncAt: users.lastClassroomSyncAt,
					lastSeenAt: users.lastSeenAt,
					lastSignedInAt: users.lastSignedInAt,
					rfidUid: users.rfidUid,
					deletedAt: users.deletedAt,
					createdAt: users.createdAt,
					updatedAt: users.updatedAt,
				})
				.from(users)
				.where(eq(users.id, userId))
				.limit(1);

			if (!existing) {
				throw new AppError('NOT_FOUND', 'User not found.');
			}

			return existing;
		}

		const now = new Date();
		updates.updatedAt = now;

		try {
			return await db.transaction(async (tx) => {
				const [updated] = await tx
					.update(users)
					.set(updates)
					.where(eq(users.id, userId))
					.returning({
						id: users.id,
						email: users.email,
						username: users.username,
						displayName: users.displayName,
						role: users.role,
						avatarUrl: users.avatarUrl,
						bio: users.bio,
						profileColor: users.profileColor,
						xp: users.xp,
						streakCount: users.streakCount,
						streakUpdatedAt: users.streakUpdatedAt,
						streakFreezes: users.streakFreezes,
						lastClassroomSyncAt: users.lastClassroomSyncAt,
						lastSeenAt: users.lastSeenAt,
						lastSignedInAt: users.lastSignedInAt,
						rfidUid: users.rfidUid,
						deletedAt: users.deletedAt,
						createdAt: users.createdAt,
						updatedAt: users.updatedAt,
					});

				if (!updated) {
					throw new AppError('NOT_FOUND', 'User not found.');
				}

				if (updates.deletedAt instanceof Date) {
					await tx
						.update(sessions)
						.set({ revokedAt: now })
						.where(
							and(eq(sessions.userId, userId), isNull(sessions.revokedAt)),
						);
				}

				return updated;
			});
		} catch (error) {
			if (isUniqueViolation(error)) {
				throw new AppError(
					'CONFLICT',
					'Email, username, or RFID UID is already in use.',
				);
			}
			throw error;
		}
	},

	/**
	 * Soft-deletes a user (and revokes active sessions) or permanently deletes the row.
	 * @param actorId Authenticated admin performing the deletion.
	 * @param userId Target user ID.
	 * @param hard When true, executes a cascading hard delete.
	 * @returns Deletion outcome summary.
	 */
	async remove(actorId: string, userId: string, hard: boolean) {
		if (userId === actorId) {
			throw new AppError('BAD_REQUEST', 'You cannot delete your own account.');
		}

		if (hard) {
			const [deleted] = await db
				.delete(users)
				.where(eq(users.id, userId))
				.returning({ id: users.id });

			if (!deleted) {
				throw new AppError('NOT_FOUND', 'User not found.');
			}

			return {
				id: deleted.id,
				deleted: true,
				hard: true,
			};
		}

		const now = new Date();
		return db.transaction(async (tx) => {
			const [deleted] = await tx
				.update(users)
				.set({ deletedAt: now, updatedAt: now })
				.where(and(eq(users.id, userId), isNull(users.deletedAt)))
				.returning({ id: users.id });

			if (!deleted) {
				throw new AppError('NOT_FOUND', 'User not found.');
			}

			await tx
				.update(sessions)
				.set({ revokedAt: now })
				.where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)));

			return {
				id: deleted.id,
				deleted: true,
				hard: false,
			};
		});
	},

	/**
	 * Returns a user's base role, explicit permission overrides, and effective scopes.
	 * @param userId Target user ID.
	 * @returns Role info, override rows, and computed effective permission scopes.
	 */
	async getPermissions(userId: string) {
		const user = await db.query.users.findFirst({
			where: { id: userId },
			columns: {
				id: true,
				role: true,
			},
			with: {
				permissions: {
					columns: {
						id: true,
						scope: true,
						allowed: true,
						createdAt: true,
					},
					orderBy: {
						scope: 'asc',
					},
				},
			},
		});

		if (!user) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		return {
			userId: user.id,
			role: user.role,
			isAdmin: user.role === 'admin',
			overrides: user.permissions,
			effectivePermissions: computeEffectivePermissions(
				user.role,
				user.permissions,
			),
		};
	},

	/**
	 * Upserts a per-user permission override for an exact or wildcard scope.
	 * @param userId Target user ID.
	 * @param rawScope Raw URL-encoded scope path parameter.
	 * @param allowed Whether the scope override grants or denies access.
	 * @returns Saved override and recomputed effective permissions.
	 */
	async setPermission(userId: string, rawScope: string, allowed: boolean) {
		let scope: string;
		try {
			scope = decodeURIComponent(rawScope);
		} catch {
			throw new AppError('BAD_REQUEST', 'Invalid permission scope encoding.');
		}

		if (!isValidPermissionScope(scope)) {
			throw new AppError('BAD_REQUEST', `Unknown permission scope: ${scope}`);
		}

		const [user] = await db
			.select({ id: users.id, role: users.role })
			.from(users)
			.where(eq(users.id, userId))
			.limit(1);

		if (!user) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		const [override] = await db
			.insert(userPermissions)
			.values({ userId, scope, allowed })
			.onConflictDoUpdate({
				target: [userPermissions.userId, userPermissions.scope],
				set: { allowed },
			})
			.returning({
				id: userPermissions.id,
				scope: userPermissions.scope,
				allowed: userPermissions.allowed,
				createdAt: userPermissions.createdAt,
			});

		if (!override) {
			throw new AppError('INTERNAL_SERVER_ERROR', 'Failed to save permission.');
		}

		const overrides = await db
			.select({
				scope: userPermissions.scope,
				allowed: userPermissions.allowed,
			})
			.from(userPermissions)
			.where(eq(userPermissions.userId, userId));

		return {
			override,
			effectivePermissions: computeEffectivePermissions(user.role, overrides),
		};
	},

	/**
	 * Removes a per-user permission override so evaluation falls back to wildcards or role defaults.
	 * @param userId Target user ID.
	 * @param rawScope Raw URL-encoded scope path parameter.
	 * @returns Deleted scope confirmation and recomputed effective permissions.
	 */
	async deletePermission(userId: string, rawScope: string) {
		let scope: string;
		try {
			scope = decodeURIComponent(rawScope);
		} catch {
			throw new AppError('BAD_REQUEST', 'Invalid permission scope encoding.');
		}

		const [user] = await db
			.select({ id: users.id, role: users.role })
			.from(users)
			.where(eq(users.id, userId))
			.limit(1);

		if (!user) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		const [deleted] = await db
			.delete(userPermissions)
			.where(
				and(
					eq(userPermissions.userId, userId),
					eq(userPermissions.scope, scope),
				),
			)
			.returning({ id: userPermissions.id });

		if (!deleted) {
			throw new AppError('NOT_FOUND', 'Permission override not found.');
		}

		const overrides = await db
			.select({
				scope: userPermissions.scope,
				allowed: userPermissions.allowed,
			})
			.from(userPermissions)
			.where(eq(userPermissions.userId, userId));

		return {
			deleted: true as const,
			scope,
			effectivePermissions: computeEffectivePermissions(user.role, overrides),
		};
	},
};
