import {
	and,
	asc,
	count,
	desc,
	eq,
	exists,
	gt,
	ilike,
	inArray,
	isNotNull,
	isNull,
	notExists,
	or,
} from 'drizzle-orm';
import { Storage } from '#/routes/storage/service';
import {
	invalidateSessionCache,
	invalidateUserSessionsCache,
	structureCache,
} from '#lib/cache';
import {
	DEFAULT_PROFILE_VISIBILITY,
	DEFAULT_USER_SETTINGS,
} from '#lib/constants';
import { db } from '#lib/db/index';
import {
	classPositions,
	sessions,
	userPermissions,
	userSettings,
	users,
} from '#lib/db/schema/auth';
import { userAchievements, userBadges } from '#lib/db/schema/gamification';
import { evaluateGamification } from '#lib/gamification/engine';
import { AppError, isUniqueViolation } from '#lib/utils/errors';
import {
	compactPermissionOverrides,
	computeEffectivePermissions,
	isValidPermissionScope,
} from '#lib/utils/permissions';
import { extractPublicObjectKeyFromUrl } from '#lib/utils/storage';
import { resolveTargetUser } from '#lib/utils/user-scope';
import type {
	CreatePositionInput,
	CreateUserInput,
	ListUsersQuery,
	UpdateMeInput,
	UpdatePositionInput,
	UpdateSettingsInput,
	UpdateUserInput,
} from './model';

export const Users = {
	/**
	 * Fetches the authenticated user's profile with equipped decorations and effective permissions.
	 * @param userId Authenticated user ID.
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
				nis: true,
				role: true,
				gender: true,
				avatarUrl: true,
				bannerUrl: true,
				bio: true,
				profileColor: true,
				featuredAchievements: true,
				featuredBadges: true,
				profileVisibility: true,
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
			invalidateUserSessionsCache(userId);
			throw new AppError('UNAUTHORIZED', 'Invalid or expired session.');
		}

		return {
			id: user.id,
			email: user.email,
			username: user.username,
			displayName: user.displayName,
			nis: user.nis,
			role: user.role,
			gender: user.gender,
			avatarUrl: user.avatarUrl,
			bannerUrl: user.bannerUrl,
			bio: user.bio,
			profileColor: user.profileColor,
			featuredAchievements: user.featuredAchievements,
			featuredBadges: user.featuredBadges,
			profileVisibility: {
				...DEFAULT_PROFILE_VISIBILITY,
				...user.profileVisibility,
			},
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
	 */
	async updateMe(userId: string, input: UpdateMeInput) {
		const updates: {
			username?: string;
			avatarUrl?: string | null;
			bannerUrl?: string | null;
			bio?: string | null;
			profileColor?: string | null;
			featuredAchievements?: (string | null)[] | null;
			featuredBadges?: (string | null)[] | null;
			profileVisibility?: {
				featuredMedals: boolean;
				featuredBadges: boolean;
				recentlyEarned: boolean;
				journals: boolean;
				assignments: boolean;
			};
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
		if (input.bannerUrl !== undefined) updates.bannerUrl = input.bannerUrl;
		if (input.bio !== undefined) updates.bio = input.bio;
		if (input.profileColor !== undefined) {
			updates.profileColor = input.profileColor;
		}
		if (input.featuredAchievements !== undefined) {
			if (input.featuredAchievements === null) {
				updates.featuredAchievements = null;
			} else {
				const slugs = input.featuredAchievements.map((slug) =>
					slug === null ? null : slug.trim(),
				);
				if (slugs.length > 9) {
					throw new AppError(
						'BAD_REQUEST',
						'Maksimal 9 medali unggulan yang dapat dipilih.',
					);
				}
				const nonNullSlugs = slugs.filter(
					(slug): slug is string => slug !== null,
				);
				if (new Set(nonNullSlugs).size !== nonNullSlugs.length) {
					throw new AppError(
						'BAD_REQUEST',
						'Terdapat duplikat medali unggulan.',
					);
				}
				if (nonNullSlugs.length > 0) {
					const unlockedRows = await db
						.select({ slug: userAchievements.achievementSlug })
						.from(userAchievements)
						.where(
							and(
								eq(userAchievements.userId, userId),
								inArray(userAchievements.achievementSlug, nonNullSlugs),
								isNotNull(userAchievements.unlockedAt),
							),
						);
					const unlockedSet = new Set(unlockedRows.map((row) => row.slug));
					if (nonNullSlugs.some((slug) => !unlockedSet.has(slug))) {
						throw new AppError(
							'BAD_REQUEST',
							'Medali yang dipilih belum terbuka atau tidak valid.',
						);
					}
				}
				updates.featuredAchievements = slugs;
			}
		}
		if (input.featuredBadges !== undefined) {
			if (input.featuredBadges === null) {
				updates.featuredBadges = null;
			} else {
				const slugs = input.featuredBadges.map((slug) =>
					slug === null ? null : slug.trim(),
				);
				if (slugs.length > 9) {
					throw new AppError(
						'BAD_REQUEST',
						'Maksimal 9 lencana unggulan yang dapat dipilih.',
					);
				}
				const nonNullSlugs = slugs.filter(
					(slug): slug is string => slug !== null,
				);
				if (new Set(nonNullSlugs).size !== nonNullSlugs.length) {
					throw new AppError(
						'BAD_REQUEST',
						'Terdapat duplikat lencana unggulan.',
					);
				}
				if (nonNullSlugs.length > 0) {
					const awardedRows = await db
						.select({ slug: userBadges.badgeSlug })
						.from(userBadges)
						.where(
							and(
								eq(userBadges.userId, userId),
								inArray(userBadges.badgeSlug, nonNullSlugs),
							),
						);
					const awardedSet = new Set(awardedRows.map((row) => row.slug));
					if (nonNullSlugs.some((slug) => !awardedSet.has(slug))) {
						throw new AppError(
							'BAD_REQUEST',
							'Lencana yang dipilih belum terbuka atau tidak valid.',
						);
					}
				}
				updates.featuredBadges = slugs;
			}
		}
		if (input.profileVisibility !== undefined) {
			const [existing] = await db
				.select({ profileVisibility: users.profileVisibility })
				.from(users)
				.where(and(eq(users.id, userId), isNull(users.deletedAt)))
				.limit(1);
			if (!existing) {
				throw new AppError('NOT_FOUND', 'User not found.');
			}
			const current = {
				...DEFAULT_PROFILE_VISIBILITY,
				...existing.profileVisibility,
			};
			updates.profileVisibility = {
				featuredMedals:
					input.profileVisibility.featuredMedals ?? current.featuredMedals,
				featuredBadges:
					input.profileVisibility.featuredBadges ?? current.featuredBadges,
				recentlyEarned:
					input.profileVisibility.recentlyEarned ?? current.recentlyEarned,
				journals: input.profileVisibility.journals ?? current.journals,
				assignments: input.profileVisibility.assignments ?? current.assignments,
			};
		}

		if (Object.keys(updates).length === 0) {
			return { data: await this.getMe(userId), gamification: undefined };
		}

		updates.updatedAt = new Date();

		let previousMedia: {
			avatarUrl: string | null;
			bannerUrl: string | null;
		} | null = null;
		if (input.avatarUrl !== undefined || input.bannerUrl !== undefined) {
			const [existing] = await db
				.select({
					avatarUrl: users.avatarUrl,
					bannerUrl: users.bannerUrl,
				})
				.from(users)
				.where(and(eq(users.id, userId), isNull(users.deletedAt)))
				.limit(1);
			previousMedia = existing ?? null;
		}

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

		if (previousMedia) {
			const keysToDelete: string[] = [];
			if (
				input.avatarUrl !== undefined &&
				previousMedia.avatarUrl !== updates.avatarUrl
			) {
				const oldKey = extractPublicObjectKeyFromUrl(previousMedia.avatarUrl);
				if (oldKey) keysToDelete.push(oldKey);
			}
			if (
				input.bannerUrl !== undefined &&
				previousMedia.bannerUrl !== updates.bannerUrl
			) {
				const oldKey = extractPublicObjectKeyFromUrl(previousMedia.bannerUrl);
				if (oldKey) keysToDelete.push(oldKey);
			}
			if (keysToDelete.length > 0) {
				await Storage.deletePublicObjectsBestEffort(keysToDelete);
			}
		}

		invalidateUserSessionsCache(userId);
		if (
			input.username !== undefined ||
			input.avatarUrl !== undefined ||
			input.profileColor !== undefined
		) {
			structureCache.clear();
		}

		const gamification = await evaluateGamification({
			type: 'profile.updated',
			userId,
			now: new Date(),
		});
		return { data: await this.getMe(userId), gamification };
	},

	/**
	 * Fetches notification preferences for the authenticated user, falling back to defaults when unset.
	 * @param userId Authenticated user ID.
	 */
	async getSettings(userId: string) {
		const row = await db.query.userSettings.findFirst({
			where: { userId },
			columns: {
				pushCheckinReminder: true,
				pushJournalReminder: true,
				pushAnnouncements: true,
				emailAnnouncements: true,
				pushAwards: true,
				updatedAt: true,
			},
		});
		if (!row) {
			return { ...DEFAULT_USER_SETTINGS, updatedAt: null };
		}
		return row;
	},

	/**
	 * Partially updates notification preferences for the authenticated user.
	 * @param userId Authenticated user ID.
	 * @param input Partial settings payload.
	 */
	async updateSettings(userId: string, input: UpdateSettingsInput) {
		const now = new Date();
		const patch: {
			pushCheckinReminder?: boolean;
			pushJournalReminder?: boolean;
			pushAnnouncements?: boolean;
			emailAnnouncements?: boolean;
			pushAwards?: boolean;
			updatedAt: Date;
		} = { updatedAt: now };
		if (input.pushCheckinReminder !== undefined) {
			patch.pushCheckinReminder = input.pushCheckinReminder;
		}
		if (input.pushJournalReminder !== undefined) {
			patch.pushJournalReminder = input.pushJournalReminder;
		}
		if (input.pushAnnouncements !== undefined) {
			patch.pushAnnouncements = input.pushAnnouncements;
		}
		if (input.emailAnnouncements !== undefined) {
			patch.emailAnnouncements = input.emailAnnouncements;
		}
		if (input.pushAwards !== undefined) {
			patch.pushAwards = input.pushAwards;
		}

		const [saved] = await db
			.insert(userSettings)
			.values({ userId, ...DEFAULT_USER_SETTINGS, ...patch })
			.onConflictDoUpdate({
				target: userSettings.userId,
				set: patch,
			})
			.returning({
				pushCheckinReminder: userSettings.pushCheckinReminder,
				pushJournalReminder: userSettings.pushJournalReminder,
				pushAnnouncements: userSettings.pushAnnouncements,
				emailAnnouncements: userSettings.emailAnnouncements,
				pushAwards: userSettings.pushAwards,
				updatedAt: userSettings.updatedAt,
			});

		if (!saved) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}
		return saved;
	},

	/**
	 * Fetches a public profile and equipped decorations for an active user by `'me'`, UUID, or username.
	 * @param target Target user identifier (`me`, UUID, or username).
	 * @param authUserId Authenticated caller UUID.
	 */
	async getByTarget(target: string, authUserId: string) {
		const resolved = await resolveTargetUser(target, authUserId);
		const isSelf = resolved.userId === authUserId;
		const user = await db.query.users.findFirst({
			where: {
				id: resolved.userId,
				deletedAt: { isNull: true },
			},
			columns: {
				id: true,
				username: true,
				displayName: true,
				nis: true,
				role: true,
				gender: true,
				avatarUrl: true,
				bannerUrl: true,
				bio: true,
				profileColor: true,
				featuredAchievements: true,
				featuredBadges: true,
				profileVisibility: true,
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

		const profileVisibility = {
			...DEFAULT_PROFILE_VISIBILITY,
			...user.profileVisibility,
		};

		return {
			id: user.id,
			username: user.username,
			displayName: user.displayName,
			nis: user.nis,
			role: user.role,
			gender: user.gender,
			avatarUrl: user.avatarUrl,
			bannerUrl: user.bannerUrl,
			bio: user.bio,
			profileColor: user.profileColor,
			featuredAchievements:
				!isSelf && !profileVisibility.featuredMedals
					? []
					: user.featuredAchievements,
			featuredBadges:
				!isSelf && !profileVisibility.featuredBadges ? [] : user.featuredBadges,
			profileVisibility,
			xp: user.xp,
			streakCount: user.streakCount,
			equippedDecorations: user.decorations,
		};
	},

	/**
	 * Permission-tiered Members/Users list.
	 * Public tier (`users.view`) returns directory fields + officer `positions[]` for active users.
	 * Privileged tier (`users.list`) adds private/admin fields and `includeDeleted`.
	 * @param query Pagination, search, role, position, and sort parameters.
	 * @param isPrivileged Whether the caller holds `users.list`.
	 */
	async list(query: ListUsersQuery, isPrivileged: boolean, includeNis = true) {
		const page = query.page ?? 1;
		const limit = query.limit ?? 20;
		const offset = (page - 1) * limit;

		const conditions = [];
		if (!isPrivileged || !query.includeDeleted) {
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
					ilike(users.username, pattern),
					ilike(users.displayName, pattern),
					...(includeNis ? [ilike(users.nis, pattern)] : []),
					...(isPrivileged ? [ilike(users.email, pattern)] : []),
				),
			);
		}

		const trimmedPosition = query.position?.trim();
		if (trimmedPosition) {
			conditions.push(
				exists(
					db
						.select({ id: classPositions.id })
						.from(classPositions)
						.where(
							and(
								eq(classPositions.userId, users.id),
								ilike(classPositions.title, `%${trimmedPosition}%`),
							),
						),
				),
			);
		}

		if (typeof query.hasPosition === 'boolean') {
			const sub = db
				.select({ id: classPositions.id })
				.from(classPositions)
				.where(eq(classPositions.userId, users.id));
			conditions.push(query.hasPosition ? exists(sub) : notExists(sub));
		}

		const where = conditions.length > 0 ? and(...conditions) : undefined;
		const sortColumn =
			query.sortBy === 'username'
				? users.username
				: query.sortBy === 'nis'
					? users.nis
					: query.sortBy === 'createdAt'
						? users.createdAt
						: users.displayName;
		const orderExpr =
			query.sortDir === 'desc' ? desc(sortColumn) : asc(sortColumn);

		const [rows, [countRow]] = await Promise.all([
			db
				.select({
					id: users.id,
					email: users.email,
					username: users.username,
					displayName: users.displayName,
					nis: users.nis,
					role: users.role,
					gender: users.gender,
					avatarUrl: users.avatarUrl,
					bannerUrl: users.bannerUrl,
					bio: users.bio,
					profileColor: users.profileColor,
					featuredAchievements: users.featuredAchievements,
					featuredBadges: users.featuredBadges,
					profileVisibility: users.profileVisibility,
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
				.orderBy(orderExpr)
				.limit(limit)
				.offset(offset),
			db.select({ total: count() }).from(users).where(where),
		]);

		const userIds = rows.map((row) => row.id);
		const positionRows =
			userIds.length > 0
				? await db
						.select({
							id: classPositions.id,
							title: classPositions.title,
							userId: classPositions.userId,
						})
						.from(classPositions)
						.where(inArray(classPositions.userId, userIds))
						.orderBy(asc(classPositions.order), asc(classPositions.title))
				: [];

		const positionsByUser = new Map<
			string,
			Array<{ id: string; title: string }>
		>();
		for (const pos of positionRows) {
			if (!pos.userId) continue;
			const list = positionsByUser.get(pos.userId) ?? [];
			list.push({ id: pos.id, title: pos.title });
			positionsByUser.set(pos.userId, list);
		}

		return {
			data: rows.map((row) => {
				const positions = positionsByUser.get(row.id) ?? [];
				if (!isPrivileged) {
					return {
						id: row.id,
						username: row.username,
						displayName: row.displayName,
						nis: includeNis ? row.nis : null,
						role: row.role,
						gender: row.gender,
						avatarUrl: row.avatarUrl,
						profileColor: row.profileColor,
						positions,
					};
				}
				return {
					...row,
					positions,
				};
			}),
			meta: {
				page,
				limit,
				total: Number(countRow?.total ?? 0),
			},
		};
	},

	/**
	 * Fetches the class structure organization tree ordered by `order ASC, title ASC`.
	 */
	async getStructure(options?: { includeNis?: boolean }) {
		const includeNis = options?.includeNis ?? true;
		const cached = structureCache.get('structure') as
			| StructureNode[]
			| undefined;
		if (cached) {
			return includeNis ? cached : stripStructureNis(cached);
		}

		const rows = await db.query.classPositions.findMany({
			with: {
				user: {
					columns: {
						id: true,
						username: true,
						displayName: true,
						nis: true,
						role: true,
						avatarUrl: true,
						profileColor: true,
					},
				},
			},
			orderBy: { order: 'asc', title: 'asc' },
		});

		const nodesById = new Map<string, StructureNode>();
		for (const row of rows) {
			nodesById.set(row.id, {
				id: row.id,
				title: row.title,
				userId: row.userId,
				user: row.user,
				parentId: row.parentId,
				order: row.order,
				createdAt: row.createdAt,
				updatedAt: row.updatedAt,
				children: [],
			});
		}

		const roots: StructureNode[] = [];
		for (const node of nodesById.values()) {
			const parent = node.parentId ? nodesById.get(node.parentId) : undefined;
			if (parent) {
				parent.children.push(node);
			} else {
				roots.push(node);
			}
		}

		structureCache.set('structure', roots);
		return includeNis ? roots : stripStructureNis(roots);
	},

	/**
	 * Creates a new class structure position node.
	 * @param input Position title, optional assigned user, parent node, and sort order.
	 */
	async createPosition(input: CreatePositionInput) {
		if (input.userId) {
			const [user] = await db
				.select({ id: users.id })
				.from(users)
				.where(and(eq(users.id, input.userId), isNull(users.deletedAt)))
				.limit(1);
			if (!user) {
				throw new AppError('NOT_FOUND', 'Assigned user not found.');
			}
		}

		if (input.parentId) {
			const [parent] = await db
				.select({ id: classPositions.id })
				.from(classPositions)
				.where(eq(classPositions.id, input.parentId))
				.limit(1);
			if (!parent) {
				throw new AppError('NOT_FOUND', 'Parent position not found.');
			}
		}

		const [created] = await db
			.insert(classPositions)
			.values({
				title: input.title.trim(),
				userId: input.userId ?? null,
				parentId: input.parentId ?? null,
				order: input.order ?? 0,
			})
			.returning();

		if (!created) {
			throw new AppError('INTERNAL_SERVER_ERROR', 'Failed to create position.');
		}
		structureCache.clear();
		return created;
	},

	/**
	 * Updates a class structure position node while preventing cycles in `parentId`.
	 * @param id Target position UUID.
	 * @param input Partial update payload.
	 */
	async updatePosition(id: string, input: UpdatePositionInput) {
		const [existing] = await db
			.select()
			.from(classPositions)
			.where(eq(classPositions.id, id))
			.limit(1);
		if (!existing) {
			throw new AppError('NOT_FOUND', 'Position not found.');
		}

		if (input.userId) {
			const [user] = await db
				.select({ id: users.id })
				.from(users)
				.where(and(eq(users.id, input.userId), isNull(users.deletedAt)))
				.limit(1);
			if (!user) {
				throw new AppError('NOT_FOUND', 'Assigned user not found.');
			}
		}

		if (input.parentId !== undefined && input.parentId !== null) {
			if (input.parentId === id) {
				throw new AppError(
					'BAD_REQUEST',
					'A position cannot be its own parent.',
				);
			}

			const allNodes = await db
				.select({ id: classPositions.id, parentId: classPositions.parentId })
				.from(classPositions);
			const parentMap = new Map(allNodes.map((n) => [n.id, n.parentId]));
			if (!parentMap.has(input.parentId)) {
				throw new AppError('NOT_FOUND', 'Parent position not found.');
			}

			let cursor: string | null | undefined = input.parentId;
			while (cursor) {
				if (cursor === id) {
					throw new AppError(
						'BAD_REQUEST',
						'Moving this position would create a cycle.',
					);
				}
				cursor = parentMap.get(cursor);
			}
		}

		const [updated] = await db
			.update(classPositions)
			.set({
				...(input.title !== undefined ? { title: input.title.trim() } : {}),
				...(input.userId !== undefined ? { userId: input.userId } : {}),
				...(input.parentId !== undefined ? { parentId: input.parentId } : {}),
				...(input.order !== undefined ? { order: input.order } : {}),
				updatedAt: new Date(),
			})
			.where(eq(classPositions.id, id))
			.returning();

		if (!updated) {
			throw new AppError('NOT_FOUND', 'Position not found.');
		}
		structureCache.clear();
		return updated;
	},

	/**
	 * Deletes a class structure position node (child nodes keep their rows with `parentId = null`).
	 * @param id Target position UUID.
	 */
	async deletePosition(id: string) {
		const [deleted] = await db
			.delete(classPositions)
			.where(eq(classPositions.id, id))
			.returning({ id: classPositions.id });
		if (!deleted) {
			throw new AppError('NOT_FOUND', 'Position not found.');
		}
		structureCache.clear();
		return { id: deleted.id, deleted: true as const };
	},

	/**
	 * Provisions a new user account with optional password hashing for OAuth-only users.
	 * @param input Validated user creation payload.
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
					nis: input.nis?.trim() ?? null,
					passwordHash,
					role: input.role ?? 'student',
					gender: input.gender ?? null,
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
					nis: users.nis,
					role: users.role,
					gender: users.gender,
					avatarUrl: users.avatarUrl,
					bannerUrl: users.bannerUrl,
					bio: users.bio,
					profileColor: users.profileColor,
					featuredAchievements: users.featuredAchievements,
					featuredBadges: users.featuredBadges,
					profileVisibility: users.profileVisibility,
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
					'Email, username, NIS, or RFID UID is already in use.',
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
	 */
	async update(actorId: string, userId: string, input: UpdateUserInput) {
		const updates: {
			email?: string;
			username?: string;
			displayName?: string;
			nis?: string | null;
			passwordHash?: string;
			role?: 'student' | 'teacher' | 'admin';
			gender?: 'male' | 'female' | null;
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
		if (input.nis !== undefined) {
			updates.nis = input.nis?.trim() ?? null;
		}
		if (input.password !== undefined) {
			updates.passwordHash = await Bun.password.hash(input.password);
		}
		if (input.role !== undefined) updates.role = input.role;
		if (input.gender !== undefined) updates.gender = input.gender;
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
					nis: users.nis,
					role: users.role,
					gender: users.gender,
					avatarUrl: users.avatarUrl,
					bannerUrl: users.bannerUrl,
					bio: users.bio,
					profileColor: users.profileColor,
					featuredAchievements: users.featuredAchievements,
					featuredBadges: users.featuredBadges,
					profileVisibility: users.profileVisibility,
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

		let previousAvatarUrl: string | null = null;
		if (input.avatarUrl !== undefined) {
			const [existing] = await db
				.select({ avatarUrl: users.avatarUrl })
				.from(users)
				.where(eq(users.id, userId))
				.limit(1);
			previousAvatarUrl = existing?.avatarUrl ?? null;
		}

		try {
			const updated = await db.transaction(async (tx) => {
				const [row] = await tx
					.update(users)
					.set(updates)
					.where(eq(users.id, userId))
					.returning({
						id: users.id,
						email: users.email,
						username: users.username,
						displayName: users.displayName,
						nis: users.nis,
						role: users.role,
						gender: users.gender,
						avatarUrl: users.avatarUrl,
						bannerUrl: users.bannerUrl,
						bio: users.bio,
						profileColor: users.profileColor,
						featuredAchievements: users.featuredAchievements,
						featuredBadges: users.featuredBadges,
						profileVisibility: users.profileVisibility,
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

				if (!row) {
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

				return row;
			});

			if (
				input.avatarUrl !== undefined &&
				previousAvatarUrl !== updates.avatarUrl
			) {
				const oldKey = extractPublicObjectKeyFromUrl(previousAvatarUrl);
				if (oldKey) {
					await Storage.deletePublicObjectsBestEffort([oldKey]);
				}
			}

			invalidateUserSessionsCache(userId);
			if (
				input.username !== undefined ||
				input.displayName !== undefined ||
				input.nis !== undefined ||
				input.role !== undefined ||
				input.avatarUrl !== undefined ||
				input.profileColor !== undefined ||
				input.deletedAt !== undefined
			) {
				structureCache.clear();
			}

			return updated;
		} catch (error) {
			if (isUniqueViolation(error)) {
				throw new AppError(
					'CONFLICT',
					'Email, username, NIS, or RFID UID is already in use.',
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

		const result = await db.transaction(async (tx) => {
			await tx
				.insert(userPermissions)
				.values({ userId, scope, allowed })
				.onConflictDoUpdate({
					target: [userPermissions.userId, userPermissions.scope],
					set: { allowed },
				});

			const existingRows = await tx
				.select({
					id: userPermissions.id,
					scope: userPermissions.scope,
					allowed: userPermissions.allowed,
					createdAt: userPermissions.createdAt,
				})
				.from(userPermissions)
				.where(eq(userPermissions.userId, userId));

			const compacted = compactPermissionOverrides(
				user.role,
				existingRows.map((row) => ({ scope: row.scope, allowed: row.allowed })),
			);
			const compactedMap = new Map(
				compacted.map((entry) => [entry.scope, entry.allowed]),
			);
			const existingMap = new Map(existingRows.map((row) => [row.scope, row]));

			const toDelete = existingRows
				.filter((row) => !compactedMap.has(row.scope))
				.map((row) => row.scope);
			if (toDelete.length > 0) {
				await tx
					.delete(userPermissions)
					.where(
						and(
							eq(userPermissions.userId, userId),
							inArray(userPermissions.scope, toDelete),
						),
					);
			}

			for (const entry of compacted) {
				const prev = existingMap.get(entry.scope);
				if (!prev || prev.allowed !== entry.allowed) {
					await tx
						.insert(userPermissions)
						.values({ userId, scope: entry.scope, allowed: entry.allowed })
						.onConflictDoUpdate({
							target: [userPermissions.userId, userPermissions.scope],
							set: { allowed: entry.allowed },
						});
				}
			}

			const finalRows = await tx
				.select({
					id: userPermissions.id,
					scope: userPermissions.scope,
					allowed: userPermissions.allowed,
					createdAt: userPermissions.createdAt,
				})
				.from(userPermissions)
				.where(eq(userPermissions.userId, userId));

			const exact = finalRows.find((row) => row.scope === scope);
			const fallbackWildcard = finalRows
				.filter((row) => {
					if (!row.scope.endsWith('.*')) return false;
					const prefix = row.scope.slice(0, -1);
					return scope.startsWith(prefix);
				})
				.sort((a, b) => b.scope.length - a.scope.length)[0];

			return {
				override: exact ??
					fallbackWildcard ?? {
						id: crypto.randomUUID(),
						scope,
						allowed,
						createdAt: new Date(),
					},
				overrides: finalRows.map((row) => ({
					scope: row.scope,
					allowed: row.allowed,
				})),
			};
		});

		invalidateUserSessionsCache(userId);

		return {
			override: result.override,
			effectivePermissions: computeEffectivePermissions(
				user.role,
				result.overrides,
			),
		};
	},

	/**
	 * Removes a per-user permission override so evaluation falls back to wildcards or role defaults.
	 * @param userId Target user ID.
	 * @param rawScope Raw URL-encoded scope path parameter.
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

		invalidateUserSessionsCache(userId);

		return {
			deleted: true as const,
			scope,
			effectivePermissions: computeEffectivePermissions(user.role, overrides),
		};
	},

	/**
	 * Lists active, non-revoked sessions for a target user (admin action).
	 */
	async listUserSessions(userId: string, currentSessionId: string) {
		const [user] = await db
			.select({ id: users.id })
			.from(users)
			.where(and(eq(users.id, userId), isNull(users.deletedAt)))
			.limit(1);
		if (!user) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		const rows = await db
			.select({
				id: sessions.id,
				ip: sessions.ip,
				userAgent: sessions.userAgent,
				expiresAt: sessions.expiresAt,
				refreshedAt: sessions.refreshedAt,
				lastUsedAt: sessions.lastUsedAt,
				createdAt: sessions.createdAt,
			})
			.from(sessions)
			.where(
				and(
					eq(sessions.userId, userId),
					isNull(sessions.revokedAt),
					gt(sessions.expiresAt, new Date()),
				),
			)
			.orderBy(desc(sessions.lastUsedAt), desc(sessions.createdAt));

		return rows.map((row) => ({
			...row,
			isCurrent: row.id === currentSessionId,
		}));
	},

	/**
	 * Revokes a single active session belonging to a target user.
	 */
	async revokeUserSession(userId: string, sessionId: string) {
		const updated = await db
			.update(sessions)
			.set({ revokedAt: new Date() })
			.where(
				and(
					eq(sessions.id, sessionId),
					eq(sessions.userId, userId),
					isNull(sessions.revokedAt),
				),
			)
			.returning({ id: sessions.id });
		if (updated.length === 0) {
			throw new AppError('NOT_FOUND', 'Active session not found.');
		}
		invalidateSessionCache(sessionId);
		return { revoked: true };
	},

	/**
	 * Revokes all active sessions belonging to a target user.
	 */
	async revokeAllUserSessions(userId: string) {
		const [user] = await db
			.select({ id: users.id })
			.from(users)
			.where(and(eq(users.id, userId), isNull(users.deletedAt)))
			.limit(1);
		if (!user) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		const updated = await db
			.update(sessions)
			.set({ revokedAt: new Date() })
			.where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)))
			.returning({ id: sessions.id });
		invalidateUserSessionsCache(userId);
		return { revokedCount: updated.length };
	},
};

function stripStructureNis(nodes: StructureNode[]): StructureNode[] {
	return nodes.map((node) => ({
		...node,
		user: node.user ? { ...node.user, nis: null } : null,
		children: stripStructureNis(node.children),
	}));
}

interface StructureNode {
	id: string;
	title: string;
	userId: string | null;
	user: {
		id: string;
		username: string;
		displayName: string;
		nis: string | null;
		role: 'student' | 'teacher' | 'admin';
		avatarUrl: string | null;
		profileColor: string | null;
	} | null;
	parentId: string | null;
	order: number;
	createdAt: Date;
	updatedAt: Date;
	children: StructureNode[];
}
