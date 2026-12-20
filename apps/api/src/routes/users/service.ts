import { and, asc, count, eq, ilike, isNull, or } from 'drizzle-orm';
import { db } from '../../lib/db';
import { sessions, userPermissions, users } from '../../lib/db/schema/auth';
import { userDecorations } from '../../lib/db/schema/gamification';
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
	async getMe(userId: string) {
		const [[user], equippedDecorations, overrides] = await Promise.all([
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
					createdAt: users.createdAt,
					updatedAt: users.updatedAt,
				})
				.from(users)
				.where(and(eq(users.id, userId), isNull(users.deletedAt)))
				.limit(1),
			db
				.select({
					decorationSlug: userDecorations.decorationSlug,
					decorationType: userDecorations.decorationType,
					unlockedAt: userDecorations.unlockedAt,
				})
				.from(userDecorations)
				.where(
					and(
						eq(userDecorations.userId, userId),
						eq(userDecorations.isEquipped, true),
					),
				),
			db
				.select({
					scope: userPermissions.scope,
					allowed: userPermissions.allowed,
				})
				.from(userPermissions)
				.where(eq(userPermissions.userId, userId)),
		]);

		if (!user) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		return {
			...user,
			equippedDecorations,
			effectivePermissions: computeEffectivePermissions(user.role, overrides),
		};
	},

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
			return this.getMe(userId);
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

		return this.getMe(userId);
	},

	async getByUsername(username: string) {
		const [user] = await db
			.select({
				id: users.id,
				username: users.username,
				displayName: users.displayName,
				role: users.role,
				avatarUrl: users.avatarUrl,
				bio: users.bio,
				profileColor: users.profileColor,
				xp: users.xp,
				streakCount: users.streakCount,
			})
			.from(users)
			.where(
				and(
					eq(users.username, username.trim().toLowerCase()),
					isNull(users.deletedAt),
				),
			)
			.limit(1);

		if (!user) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		const equippedDecorations = await db
			.select({
				decorationSlug: userDecorations.decorationSlug,
				decorationType: userDecorations.decorationType,
				unlockedAt: userDecorations.unlockedAt,
			})
			.from(userDecorations)
			.where(
				and(
					eq(userDecorations.userId, user.id),
					eq(userDecorations.isEquipped, true),
				),
			);

		return {
			...user,
			equippedDecorations,
		};
	},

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

	async getPermissions(userId: string) {
		const [[user], overrides] = await Promise.all([
			db
				.select({ id: users.id, role: users.role })
				.from(users)
				.where(eq(users.id, userId))
				.limit(1),
			db
				.select({
					id: userPermissions.id,
					scope: userPermissions.scope,
					allowed: userPermissions.allowed,
					createdAt: userPermissions.createdAt,
				})
				.from(userPermissions)
				.where(eq(userPermissions.userId, userId))
				.orderBy(asc(userPermissions.scope)),
		]);

		if (!user) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		return {
			userId: user.id,
			role: user.role,
			isAdmin: user.role === 'admin',
			overrides,
			effectivePermissions: computeEffectivePermissions(user.role, overrides),
		};
	},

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
