import type { UserRole } from '@xirpl/shared/permissions';
import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import { Storage } from '#/routes/storage/service';
import {
	CLASSROOM_API_BASE_URL,
	CLASSROOM_MAX_PAGES,
	CLASSROOM_TOKEN_REFRESH_BUFFER_MS,
	GOOGLE_OAUTH_TOKEN_URL,
} from '#lib/constants';
import { db } from '#lib/db/index';
import { oauthAccounts, users } from '#lib/db/schema/auth';
import { xpLogs } from '#lib/db/schema/gamification';
import { workRecipients, workSubmissions, works } from '#lib/db/schema/works';
import {
	adjustUserStats,
	evaluateGamification,
} from '#lib/gamification/engine';
import { getActiveMultiplier } from '#lib/gamification/multiplier-cache';
import { decryptSecret, encryptSecret } from '#lib/utils/crypto';
import { AppError } from '#lib/utils/errors';
import { applyEventMultiplier } from '#lib/utils/gamification';
import { extractPublicObjectKeyFromUrl } from '#lib/utils/storage';
import {
	buildClassroomJoinUrl,
	classroomWorkUuid,
	computeAssignmentXp,
	hasClassroomScopes,
	isClassroomSubmissionDone,
	mapClassroomMaterials,
	mapClassroomWorkType,
	parseClassroomDueDate,
} from '#lib/utils/works';
import type {
	ClassroomFeedData,
	ClassroomWorkItem,
	CreateWorkInput,
	ListWorksQuery,
	UpdateWorkInput,
} from './model';

const CLASSROOM_CACHE_TTL_MS = 2 * 60 * 1000;
const LINK_PREVIEW_CACHE_TTL_MS = 60 * 60 * 1000;
const CLASSROOM_XP_SOURCE_TYPE = 'classroom_assignment';

// ponytail: single-process cache avoids hammering Google Classroom API; move to Redis for multi-instance deployment.
const classroomFeedCache = new Map<
	string,
	{ data: ClassroomFeedData; expiresAt: number }
>();

const linkPreviewCache = new Map<
	string,
	{
		data: { imageUrl: string | null; faviconUrl: string | null };
		expiresAt: number;
	}
>();

function isSafePublicUrl(raw: string): URL | null {
	try {
		const url = new URL(raw);
		if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
		const host = url.hostname.toLowerCase();
		if (
			host === 'localhost' ||
			host === '127.0.0.1' ||
			host === '0.0.0.0' ||
			host === '::1' ||
			host.endsWith('.local') ||
			/^10\./.test(host) ||
			/^192\.168\./.test(host) ||
			/^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
			/^169\.254\./.test(host)
		) {
			return null;
		}
		return url;
	} catch {
		return null;
	}
}

function extractMetaImage(html: string, baseUrl: string): string | null {
	const metaTags = html.match(/<meta\s+[^>]*>/gi) ?? [];
	for (const tag of metaTags) {
		const propMatch = /(?:property|name)=["']([^"']+)["']/i.exec(tag);
		const prop = propMatch?.[1]?.toLowerCase();
		if (
			prop !== 'og:image' &&
			prop !== 'og:image:url' &&
			prop !== 'twitter:image'
		) {
			continue;
		}
		const contentMatch = /content=["']([^"']+)["']/i.exec(tag);
		const rawContent = contentMatch?.[1]?.trim();
		if (!rawContent) continue;
		try {
			const resolved = new URL(rawContent, baseUrl);
			if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
				return resolved.href;
			}
		} catch {
			// Ignore malformed meta URL.
		}
	}
	return null;
}

export const Works = {
	/**
	 * Clears a user's cached Google Classroom feed.
	 */
	invalidateClassroomCache(userId: string) {
		classroomFeedCache.delete(userId);
	},

	/**
	 * Lists internal DB works with the current user's submission status.
	 * @param userId Authenticated user ID.
	 * @param query Pagination and type/status filter parameters.
	 */
	async list(userId: string, query: ListWorksQuery, role?: UserRole) {
		const page = query.page ?? 1;
		const limit = query.limit ?? 20;

		const rows = await db.query.works.findMany({
			...(query.type ? { where: { type: query.type } } : {}),
			with: {
				recipients: {
					columns: { userId: true },
				},
				submissions: {
					where: { userId },
					limit: 1,
				},
			},
			orderBy: {
				createdAt: 'desc',
			},
		});

		const hydrated = rows.map((row) => {
			const submission = row.submissions[0] ?? null;
			return {
				id: row.id,
				type: row.type,
				title: row.title,
				description: row.description,
				topic: row.topic,
				maxPoints: row.maxPoints,
				recipientUserIds: row.recipients.map((r) => r.userId),
				deadline: row.deadline,
				attachments: row.attachments,
				createdBy: row.createdBy,
				createdAt: row.createdAt,
				updatedAt: row.updatedAt,
				mySubmission: submission
					? {
							status: submission.status,
							completedAt: submission.completedAt,
							xpEarned: submission.xpEarned,
						}
					: null,
			};
		});

		const visible =
			role === 'student'
				? hydrated.filter(
						(item) =>
							item.recipientUserIds.length === 0 ||
							item.recipientUserIds.includes(userId) ||
							item.createdBy === userId,
					)
				: hydrated;

		const filtered = query.status
			? visible.filter((item) => {
					if (item.type === 'material') return false;
					const currentStatus = item.mySubmission?.status ?? 'pending';
					return currentStatus === query.status;
				})
			: visible;

		const total = filtered.length;
		const start = (page - 1) * limit;
		const items = filtered.slice(start, start + limit);

		return {
			items,
			meta: {
				page,
				limit,
				total,
			},
		};
	},

	/**
	 * Fetches a single assignment by ID along with the current user's submission state.
	 * @param userId Authenticated user ID.
	 * @param id Assignment UUID.
	 */
	async getById(userId: string, id: string, role?: UserRole) {
		const row = await db.query.works.findFirst({
			where: { id },
			with: {
				recipients: {
					columns: { userId: true },
				},
				submissions: {
					where: { userId },
					limit: 1,
				},
			},
		});

		if (!row) {
			throw new AppError('NOT_FOUND', 'Work not found.');
		}

		const recipientUserIds = row.recipients.map((r) => r.userId);
		if (
			role === 'student' &&
			recipientUserIds.length > 0 &&
			!recipientUserIds.includes(userId) &&
			row.createdBy !== userId
		) {
			throw new AppError('NOT_FOUND', 'Work not found.');
		}

		const submission = row.submissions[0] ?? null;
		return {
			id: row.id,
			type: row.type,
			title: row.title,
			description: row.description,
			topic: row.topic,
			maxPoints: row.maxPoints,
			recipientUserIds,
			deadline: row.deadline,
			attachments: row.attachments,
			createdBy: row.createdBy,
			createdAt: row.createdAt,
			updatedAt: row.updatedAt,
			mySubmission: submission
				? {
						status: submission.status,
						completedAt: submission.completedAt,
						xpEarned: submission.xpEarned,
					}
				: null,
		};
	},

	/**
	 * Creates a new internal assignment or imports an external Google Classroom coursework item.
	 * @param createdBy Authenticated creator user ID.
	 * @param input Validated assignment creation payload.
	 */
	async create(createdBy: string, input: CreateWorkInput) {
		const deadline = this.parseDeadlineInput(input.deadline);
		const workType = input.type ?? 'assignment';
		const recipientUserIds = [...new Set(input.recipientUserIds ?? [])];

		const created = await db.transaction(async (tx) => {
			const [row] = await tx
				.insert(works)
				.values({
					type: workType,
					title: input.title.trim(),
					description: input.description ?? null,
					topic: input.topic?.trim() || null,
					maxPoints: workType === 'material' ? null : (input.maxPoints ?? null),
					deadline: workType === 'material' ? null : deadline,
					attachments: input.attachments ?? [],
					createdBy,
				})
				.returning();

			if (!row) {
				throw new AppError('INTERNAL_SERVER_ERROR', 'Failed to create work.');
			}

			if (recipientUserIds.length > 0) {
				await tx.insert(workRecipients).values(
					recipientUserIds.map((userId) => ({
						workId: row.id,
						userId,
					})),
				);
			}

			return row;
		});

		void evaluateGamification({
			type: 'assignment.created',
			userId: createdBy,
			now: new Date(),
			assignmentId: created.id,
		}).catch((error) => {
			console.error('assignment.created gamification failed:', error);
		});

		return {
			...created,
			recipientUserIds,
			mySubmission: null,
		};
	},

	/**
	 * Updates mutable fields on an existing work item.
	 * @param userId Authenticated user ID for hydrating `mySubmission`.
	 * @param id Work UUID.
	 * @param input Validated partial update payload.
	 */
	async update(userId: string, id: string, input: UpdateWorkInput) {
		const patch: Partial<typeof works.$inferInsert> = {};

		if (input.type !== undefined) {
			patch.type = input.type;
		}
		if (input.title !== undefined) {
			patch.title = input.title.trim();
		}
		if (input.description !== undefined) {
			patch.description = input.description;
		}
		if (input.topic !== undefined) {
			patch.topic = input.topic?.trim() || null;
		}
		if (input.maxPoints !== undefined) {
			patch.maxPoints = input.maxPoints;
		}
		if (input.deadline !== undefined) {
			patch.deadline = this.parseDeadlineInput(input.deadline);
		}
		if (input.attachments !== undefined) {
			patch.attachments = input.attachments;
		}

		const hasRecipientUpdate = input.recipientUserIds !== undefined;
		if (Object.keys(patch).length === 0 && !hasRecipientUpdate) {
			throw new AppError('BAD_REQUEST', 'No fields provided to update.');
		}

		patch.updatedAt = new Date();

		const { updated, previousAttachments } = await db.transaction(
			async (tx) => {
				let prevAttachments: { title: string; url: string }[] | null = null;
				if (input.attachments !== undefined) {
					const [existing] = await tx
						.select({ attachments: works.attachments })
						.from(works)
						.where(eq(works.id, id))
						.limit(1);
					prevAttachments = existing?.attachments ?? null;
				}

				const [row] = await tx
					.update(works)
					.set(patch)
					.where(eq(works.id, id))
					.returning({ id: works.id });

				if (!row) {
					throw new AppError('NOT_FOUND', 'Work not found.');
				}

				if (hasRecipientUpdate) {
					await tx.delete(workRecipients).where(eq(workRecipients.workId, id));
					const uniqueRecipients = [...new Set(input.recipientUserIds ?? [])];
					if (uniqueRecipients.length > 0) {
						await tx.insert(workRecipients).values(
							uniqueRecipients.map((recipientId) => ({
								workId: id,
								userId: recipientId,
							})),
						);
					}
				}

				return { updated: row, previousAttachments: prevAttachments };
			},
		);

		if (previousAttachments && input.attachments !== undefined) {
			const nextKeys = new Set(
				input.attachments
					.map((item) => extractPublicObjectKeyFromUrl(item.url))
					.filter((key): key is string => key !== null),
			);
			const removedKeys = previousAttachments
				.map((item) => extractPublicObjectKeyFromUrl(item.url))
				.filter((key): key is string => key !== null && !nextKeys.has(key));
			if (removedKeys.length > 0) {
				await Storage.deletePublicObjectsBestEffort(removedKeys);
			}
		}

		return this.getById(userId, updated.id);
	},

	/**
	 * Permanently deletes an assignment and cascades its submissions.
	 * @param id Assignment UUID.
	 */
	async remove(id: string) {
		const [deleted] = await db
			.delete(works)
			.where(eq(works.id, id))
			.returning({ id: works.id, attachments: works.attachments });

		if (!deleted) {
			throw new AppError('NOT_FOUND', 'Work not found.');
		}

		const keysToDelete = (deleted.attachments ?? [])
			.map((item) => extractPublicObjectKeyFromUrl(item.url))
			.filter((key): key is string => key !== null);
		if (keysToDelete.length > 0) {
			await Storage.deletePublicObjectsBestEffort(keysToDelete);
		}

		return {
			id: deleted.id,
			deleted: true as const,
		};
	},

	/**
	 * Marks an internal assignment as done and awards XP atomically (idempotent if already done).
	 * Rejects Classroom assignments, which must be submitted on Google Classroom.
	 * @param userId Authenticated user ID.
	 * @param assignmentId Assignment UUID.
	 */
	async markDone(userId: string, assignmentId: string) {
		const txResult = await db.transaction(async (tx) => {
			const [assignment] = await tx
				.select({
					id: works.id,
					type: works.type,
					title: works.title,
					deadline: works.deadline,
					createdAt: works.createdAt,
				})
				.from(works)
				.where(eq(works.id, assignmentId))
				.limit(1);

			if (!assignment) {
				throw new AppError('NOT_FOUND', 'Work not found.');
			}

			if (assignment.type === 'material') {
				throw new AppError(
					'BAD_REQUEST',
					'Materials cannot be marked as done.',
				);
			}

			const [existing] = await tx
				.select()
				.from(workSubmissions)
				.where(
					and(
						eq(workSubmissions.workId, assignmentId),
						eq(workSubmissions.userId, userId),
					),
				)
				.limit(1);

			if (existing?.status === 'done') {
				const [userRow] = await tx
					.select({ xp: users.xp })
					.from(users)
					.where(eq(users.id, userId))
					.limit(1);

				return {
					data: {
						assignmentId,
						status: 'done' as const,
						completedAt: existing.completedAt,
						xpEarned: existing.xpEarned,
						xp: userRow?.xp ?? 0,
					},
					gamification: undefined,
				};
			}

			const completedAt = new Date();
			const multiplier = await getActiveMultiplier('assignment', completedAt);
			const xpEarned = applyEventMultiplier(
				computeAssignmentXp(assignment.deadline, completedAt),
				multiplier,
			);

			await tx
				.insert(workSubmissions)
				.values({
					workId: assignmentId,
					userId,
					status: 'done',
					completedAt,
					xpEarned,
				})
				.onConflictDoUpdate({
					target: [workSubmissions.workId, workSubmissions.userId],
					set: {
						status: 'done',
						completedAt,
						xpEarned,
					},
				});

			await tx.insert(xpLogs).values({
				userId,
				sourceType: 'assignment',
				sourceId: assignmentId,
				amount: xpEarned,
				description: `Completed assignment: ${assignment.title}`,
			});

			const [updatedUser] = await tx
				.update(users)
				.set({
					xp: sql`${users.xp} + ${xpEarned}`,
					updatedAt: completedAt,
				})
				.where(eq(users.id, userId))
				.returning({ xp: users.xp });

			return {
				data: {
					assignmentId,
					status: 'done' as const,
					completedAt,
					xpEarned,
					xp: updatedUser?.xp ?? 0,
				},
				shouldEvaluate: true as const,
				deadline: assignment.deadline,
				createdAt: assignment.createdAt,
			};
		});

		if ('shouldEvaluate' in txResult && txResult.shouldEvaluate) {
			const completedAt = txResult.data.completedAt ?? new Date();
			const isEarly =
				txResult.deadline !== null &&
				txResult.deadline.getTime() - completedAt.getTime() >=
					24 * 60 * 60 * 1000;
			const gamification = await evaluateGamification({
				type: 'assignment.completed',
				userId,
				now: completedAt,
				assignmentId: txResult.data.assignmentId,
				deadline: txResult.deadline,
				createdAt: txResult.createdAt,
				completedAt,
				isEarly,
			});
			return { data: txResult.data, gamification };
		}
		return txResult;
	},

	/**
	 * Reverts an internal assignment submission to pending and reverses awarded XP.
	 * Rejects Classroom assignments, whose status is synced from Google Classroom.
	 * @param userId Authenticated user ID.
	 * @param assignmentId Assignment UUID.
	 */
	async undoDone(userId: string, assignmentId: string) {
		return db.transaction(async (tx) => {
			const [assignment] = await tx
				.select({
					id: works.id,
					type: works.type,
					title: works.title,
					deadline: works.deadline,
				})
				.from(works)
				.where(eq(works.id, assignmentId))
				.limit(1);

			if (!assignment) {
				throw new AppError('NOT_FOUND', 'Work not found.');
			}

			if (assignment.type === 'material') {
				throw new AppError(
					'BAD_REQUEST',
					'Materials cannot be marked as done.',
				);
			}

			const [existing] = await tx
				.select()
				.from(workSubmissions)
				.where(
					and(
						eq(workSubmissions.workId, assignmentId),
						eq(workSubmissions.userId, userId),
					),
				)
				.limit(1);

			if (existing?.status !== 'done') {
				throw new AppError('NOT_FOUND', 'Assignment is not marked as done.');
			}

			const priorXp = existing.xpEarned;
			const now = new Date();

			const wasEarly =
				existing.completedAt !== null &&
				assignment.deadline !== null &&
				assignment.deadline.getTime() - existing.completedAt.getTime() >=
					24 * 60 * 60 * 1000;

			await tx
				.update(workSubmissions)
				.set({
					status: 'pending',
					completedAt: null,
					xpEarned: 0,
				})
				.where(eq(workSubmissions.id, existing.id));

			await adjustUserStats(
				userId,
				{
					completedAssignments: -1,
					...(wasEarly ? { earlyAssignments: -1 } : {}),
				},
				tx,
			);

			let currentXp = 0;
			if (priorXp > 0) {
				await tx.insert(xpLogs).values({
					userId,
					sourceType: 'assignment',
					sourceId: assignmentId,
					amount: -priorXp,
					description: `Reverted assignment: ${assignment.title}`,
				});

				const [updatedUser] = await tx
					.update(users)
					.set({
						xp: sql`GREATEST(0, ${users.xp} - ${priorXp})`,
						updatedAt: now,
					})
					.where(eq(users.id, userId))
					.returning({ xp: users.xp });
				currentXp = updatedUser?.xp ?? 0;
			} else {
				const [userRow] = await tx
					.select({ xp: users.xp })
					.from(users)
					.where(eq(users.id, userId))
					.limit(1);
				currentXp = userRow?.xp ?? 0;
			}

			return {
				assignmentId,
				status: 'pending' as const,
				completedAt: null,
				xpEarned: 0,
				xp: currentXp,
			};
		});
	},

	/**
	 * Fetches read-only published Google Classroom coursework using the caller's
	 * Google OAuth token (cached briefly per user). Does not store coursework rows
	 * in `assignments`; student XP awards/reversals are recorded in `xp_logs`.
	 * @param userId Authenticated user ID.
	 * @param role Authenticated user role.
	 * @param options Set `force: true` to bypass the in-memory cache.
	 */
	async getClassroomFeed(
		userId: string,
		role: UserRole,
		options?: { force?: boolean },
	): Promise<ClassroomFeedData> {
		const nowMs = Date.now();
		const cached = classroomFeedCache.get(userId);
		if (!options?.force && cached && cached.expiresAt > nowMs) {
			return cached.data;
		}

		const [oauth] = await db
			.select()
			.from(oauthAccounts)
			.where(
				and(
					eq(oauthAccounts.userId, userId),
					eq(oauthAccounts.provider, 'google'),
				),
			)
			.limit(1);

		const joinUrl = buildClassroomJoinUrl();

		if (!oauth) {
			return {
				items: [],
				status: 'no_oauth',
				syncedAt: null,
				message: 'Akun Google belum terhubung.',
				joinUrl,
			};
		}

		if (!oauth.classroomSyncEnabled || !hasClassroomScopes(oauth.scope)) {
			return {
				items: [],
				status: 'not_connected',
				syncedAt: null,
				message:
					'Hubungkan dengan Classroom untuk melihat tugas-tugasnya di sini.',
				joinUrl,
			};
		}

		const now = new Date(nowMs);
		try {
			const accessToken = await this.resolveGoogleAccessToken(oauth);
			const rawItems = await this.fetchClassroomFeed(accessToken, role);
			const items = await this.reconcileClassroomXp(userId, rawItems, now);

			const data: ClassroomFeedData = {
				items,
				status: 'ok',
				syncedAt: now,
				message: null,
				joinUrl,
			};
			classroomFeedCache.set(userId, {
				data,
				expiresAt: nowMs + CLASSROOM_CACHE_TTL_MS,
			});
			return data;
		} catch (error) {
			const isForbidden =
				error instanceof AppError && error.code === 'FORBIDDEN';
			const isNotEnrolled =
				error instanceof AppError && error.code === 'NOT_FOUND';
			const message = isNotEnrolled
				? 'Kamu belum bergabung ke kelas Google Classroom ini.'
				: isForbidden
					? 'Akses Google Classroom ditolak. Silakan hubungkan ulang Google dan izinkan akses Classroom.'
					: error instanceof Error
						? error.message
						: 'Gagal memuat tugas Google Classroom.';
			const data: ClassroomFeedData = {
				items: [],
				status: isNotEnrolled
					? 'not_enrolled'
					: isForbidden
						? 'forbidden'
						: 'failed',
				syncedAt: now,
				message,
				joinUrl,
			};
			classroomFeedCache.set(userId, {
				data,
				expiresAt: nowMs + 30_000,
			});
			return data;
		}
	},

	/**
	 * Resolves a single Classroom work item from the caller's Classroom feed
	 * using a base64url-encoded `courseId:itemId` key.
	 */
	async getClassroomItem(userId: string, role: UserRole, encodedKey: string) {
		let decoded = '';
		try {
			decoded = Buffer.from(encodedKey, 'base64url').toString('utf8');
		} catch {
			throw new AppError('BAD_REQUEST', 'Invalid Classroom item ID.');
		}

		const sepIndex = decoded.indexOf(':');
		if (sepIndex <= 0 || sepIndex === decoded.length - 1) {
			throw new AppError('BAD_REQUEST', 'Invalid Classroom item ID.');
		}

		const courseId = decoded.slice(0, sepIndex);
		const itemId = decoded.slice(sepIndex + 1);
		const feed = await this.getClassroomFeed(userId, role);

		if (feed.status !== 'ok') {
			throw new AppError(
				feed.status === 'forbidden' ? 'FORBIDDEN' : 'BAD_REQUEST',
				feed.message ?? 'Failed to load Google Classroom item.',
			);
		}

		const match = feed.items.find(
			(item) =>
				item.classroomCourseId === courseId && item.classroomItemId === itemId,
		);
		if (!match) {
			throw new AppError('NOT_FOUND', 'Classroom work not found.');
		}

		const students =
			match.viewMode === 'teacher' && match.type !== 'material'
				? await this.fetchClassroomRoster(userId, courseId, itemId)
				: [];

		return {
			...match,
			students,
		};
	},

	/**
	 * Fetches per-student submission roster for a single Classroom coursework item
	 * (teacher view only; best-effort on 403 if caller lacks rosters scope).
	 */
	async fetchClassroomRoster(
		userId: string,
		courseId: string,
		courseWorkId: string,
	) {
		const [oauth] = await db
			.select()
			.from(oauthAccounts)
			.where(
				and(
					eq(oauthAccounts.userId, userId),
					eq(oauthAccounts.provider, 'google'),
				),
			)
			.limit(1);
		if (!oauth) return [];

		try {
			const accessToken = await this.resolveGoogleAccessToken(oauth);
			const encodedCourseId = encodeURIComponent(courseId);
			const encodedWorkId = encodeURIComponent(courseWorkId);

			const [studentRows, submissionRows] = await Promise.all([
				this.fetchClassroomPages<ClassroomStudent>(
					accessToken,
					`${CLASSROOM_API_BASE_URL}/courses/${encodedCourseId}/students?pageSize=50`,
					'students',
				),
				this.fetchClassroomPages<ClassroomStudentSubmission>(
					accessToken,
					`${CLASSROOM_API_BASE_URL}/courses/${encodedCourseId}/courseWork/${encodedWorkId}/studentSubmissions?pageSize=50`,
					'studentSubmissions',
				),
			]);

			const subByUserId = new Map<string, ClassroomStudentSubmission>();
			for (const sub of submissionRows) {
				if (sub.userId) subByUserId.set(sub.userId, sub);
			}

			const googleUserIds = studentRows
				.map((s) => s.userId)
				.filter((id): id is string => Boolean(id));
			const emails = studentRows
				.map((s) => s.profile?.emailAddress?.toLowerCase())
				.filter((e): e is string => Boolean(e));

			const linkedByGoogleId = new Map<
				string,
				{ username: string; displayName: string; avatarUrl: string | null }
			>();
			const linkedByEmail = new Map<
				string,
				{ username: string; displayName: string; avatarUrl: string | null }
			>();

			if (googleUserIds.length > 0) {
				const oauthMatches = await db
					.select({
						providerAccountId: oauthAccounts.providerAccountId,
						username: users.username,
						displayName: users.displayName,
						avatarUrl: users.avatarUrl,
					})
					.from(oauthAccounts)
					.innerJoin(users, eq(oauthAccounts.userId, users.id))
					.where(
						and(
							eq(oauthAccounts.provider, 'google'),
							inArray(oauthAccounts.providerAccountId, googleUserIds),
							isNull(users.deletedAt),
						),
					);
				for (const row of oauthMatches) {
					linkedByGoogleId.set(row.providerAccountId, {
						username: row.username,
						displayName: row.displayName,
						avatarUrl: row.avatarUrl,
					});
				}
			}

			if (emails.length > 0) {
				const emailMatches = await db
					.select({
						email: users.email,
						username: users.username,
						displayName: users.displayName,
						avatarUrl: users.avatarUrl,
					})
					.from(users)
					.where(and(inArray(users.email, emails), isNull(users.deletedAt)));
				for (const row of emailMatches) {
					linkedByEmail.set(row.email.toLowerCase(), {
						username: row.username,
						displayName: row.displayName,
						avatarUrl: row.avatarUrl,
					});
				}
			}

			return studentRows
				.flatMap((student) => {
					const studentId = student.userId;
					if (!studentId) return [];
					const sub = subByUserId.get(studentId);
					const isDone = sub?.state
						? isClassroomSubmissionDone(sub.state)
						: false;
					const updatedAt =
						isDone && sub?.updateTime ? new Date(sub.updateTime) : null;
					const rawPhoto = student.profile?.photoUrl;
					const googleAvatar = rawPhoto
						? rawPhoto.startsWith('//')
							? `https:${rawPhoto}`
							: rawPhoto
						: null;
					const linked =
						linkedByGoogleId.get(studentId) ??
						(student.profile?.emailAddress
							? linkedByEmail.get(student.profile.emailAddress.toLowerCase())
							: undefined);

					return [
						{
							userId: studentId,
							username: linked?.username ?? null,
							displayName:
								linked?.displayName ??
								(student.profile?.name?.fullName?.trim() || 'Siswa Classroom'),
							avatarUrl: linked?.avatarUrl ?? googleAvatar,
							status: isDone ? ('done' as const) : ('pending' as const),
							isLate: Boolean(isDone && sub?.late),
							grade:
								typeof sub?.assignedGrade === 'number'
									? sub.assignedGrade
									: null,
							completedAt:
								updatedAt && !Number.isNaN(updatedAt.getTime())
									? updatedAt
									: null,
						},
					];
				})
				.sort((a, b) => a.displayName.localeCompare(b.displayName));
		} catch (error) {
			if (error instanceof AppError && error.code === 'FORBIDDEN') {
				return [];
			}
			return [];
		}
	},

	/**
	 * Reconciles XP rewards and reversals in `xp_logs` for student-view Classroom
	 * coursework using deterministic UUIDs derived from `(courseId, itemId)`.
	 */
	async reconcileClassroomXp(
		userId: string,
		items: ClassroomWorkItem[],
		now: Date,
	): Promise<ClassroomWorkItem[]> {
		const studentItems = items.filter(
			(item) => item.viewMode === 'student' && item.type !== 'material',
		);
		if (studentItems.length === 0) {
			return items;
		}

		const sourceIds = studentItems.map((item) =>
			classroomWorkUuid(item.classroomCourseId, item.classroomItemId),
		);
		const logRows = await db
			.select({
				sourceId: xpLogs.sourceId,
				amount: xpLogs.amount,
			})
			.from(xpLogs)
			.where(
				and(
					eq(xpLogs.userId, userId),
					eq(xpLogs.sourceType, CLASSROOM_XP_SOURCE_TYPE),
					inArray(xpLogs.sourceId, sourceIds),
				),
			);

		const netXpBySourceId = new Map<string, number>();
		for (const row of logRows) {
			if (!row.sourceId) continue;
			netXpBySourceId.set(
				row.sourceId,
				(netXpBySourceId.get(row.sourceId) ?? 0) + row.amount,
			);
		}

		const updated: ClassroomWorkItem[] = [];
		for (const item of items) {
			if (item.viewMode !== 'student' || item.type === 'material') {
				updated.push(item);
				continue;
			}

			const sourceId = classroomWorkUuid(
				item.classroomCourseId,
				item.classroomItemId,
			);
			const netXp = netXpBySourceId.get(sourceId) ?? 0;

			if (item.myStatus === 'done' && netXp === 0) {
				const completedAt = item.completedAt ?? now;
				const multiplier = await getActiveMultiplier('assignment', completedAt);
				const xpEarned = applyEventMultiplier(
					computeAssignmentXp(item.deadline, completedAt),
					multiplier,
				);
				const isEarly =
					item.deadline !== null &&
					item.deadline.getTime() - completedAt.getTime() >=
						24 * 60 * 60 * 1000;

				await db.transaction(async (tx) => {
					await tx.insert(xpLogs).values({
						userId,
						sourceType: CLASSROOM_XP_SOURCE_TYPE,
						sourceId,
						amount: xpEarned,
						description: `Completed Classroom assignment: ${item.title}`,
					});
					await tx
						.update(users)
						.set({
							xp: sql`${users.xp} + ${xpEarned}`,
							updatedAt: now,
						})
						.where(eq(users.id, userId));
					await adjustUserStats(
						userId,
						{
							completedAssignments: 1,
							...(isEarly ? { earlyAssignments: 1 } : {}),
						},
						tx,
					);
				});
				updated.push({ ...item, xpEarned });
			} else if (item.myStatus === 'pending' && netXp > 0) {
				await db.transaction(async (tx) => {
					await tx.insert(xpLogs).values({
						userId,
						sourceType: CLASSROOM_XP_SOURCE_TYPE,
						sourceId,
						amount: -netXp,
						description: `Reverted Classroom assignment: ${item.title}`,
					});
					await tx
						.update(users)
						.set({
							xp: sql`GREATEST(0, ${users.xp} - ${netXp})`,
							updatedAt: now,
						})
						.where(eq(users.id, userId));
					await adjustUserStats(userId, { completedAssignments: -1 }, tx);
				});
				updated.push({ ...item, xpEarned: 0 });
			} else {
				updated.push({ ...item, xpEarned: Math.max(0, netXp) });
			}
		}

		return updated;
	},

	/**
	 * Decrypts the user's Google access token, refreshing and persisting it when expiring soon.
	 * @param oauth Stored Google OAuth account row.
	 */
	async resolveGoogleAccessToken(oauth: typeof oauthAccounts.$inferSelect) {
		const nowMs = Date.now();
		if (
			oauth.expiresAt &&
			oauth.expiresAt.getTime() - nowMs > CLASSROOM_TOKEN_REFRESH_BUFFER_MS
		) {
			return decryptSecret(oauth.accessToken);
		}

		if (!oauth.refreshToken) {
			return decryptSecret(oauth.accessToken);
		}

		const clientId = process.env.GOOGLE_CLIENT_ID;
		const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
		if (!clientId || !clientSecret) {
			throw new AppError(
				'INTERNAL_SERVER_ERROR',
				'Google OAuth is not configured.',
			);
		}

		const refreshResponse = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
			method: 'POST',
			headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
			body: new URLSearchParams({
				client_id: clientId,
				client_secret: clientSecret,
				refresh_token: decryptSecret(oauth.refreshToken),
				grant_type: 'refresh_token',
			}),
		});

		if (!refreshResponse.ok) {
			throw new AppError(
				'BAD_REQUEST',
				'Failed to refresh Google OAuth access token. Please sign in with Google again.',
			);
		}

		const payload = (await refreshResponse.json()) as {
			access_token?: string;
			refresh_token?: string;
			expires_in?: number;
		};

		if (!payload.access_token) {
			throw new AppError(
				'BAD_REQUEST',
				'Google OAuth refresh response did not include an access token.',
			);
		}

		const expiresAt = payload.expires_in
			? new Date(nowMs + payload.expires_in * 1000)
			: null;

		await db
			.update(oauthAccounts)
			.set({
				accessToken: encryptSecret(payload.access_token),
				refreshToken: payload.refresh_token
					? encryptSecret(payload.refresh_token)
					: oauth.refreshToken,
				expiresAt,
				updatedAt: new Date(),
			})
			.where(eq(oauthAccounts.id, oauth.id));

		return payload.access_token;
	},

	/**
	 * Fetches the configured `GOOGLE_CLASSROOM_COURSE_ID` course (or all active
	 * enrolled student courses when unset), its published coursework, and the
	 * current user's own student submission states.
	 * @param accessToken Valid Google OAuth bearer token.
	 */
	async fetchClassroomFeed(
		accessToken: string,
		role: UserRole,
	): Promise<ClassroomWorkItem[]> {
		const configuredCourseId = process.env.GOOGLE_CLASSROOM_COURSE_ID?.trim();
		const isStaff = role === 'teacher' || role === 'admin';
		let viewMode: 'student' | 'teacher' = isStaff ? 'teacher' : 'student';
		let courses: ClassroomCourse[];

		if (configuredCourseId) {
			const response = await fetch(
				`${CLASSROOM_API_BASE_URL}/courses/${encodeURIComponent(configuredCourseId)}`,
				{
					headers: {
						Authorization: `Bearer ${accessToken}`,
					},
				},
			);

			if (response.status === 404) {
				throw new AppError(
					'NOT_FOUND',
					'Kamu belum bergabung ke kelas Google Classroom ini.',
				);
			}

			if (response.status === 403) {
				throw new AppError('FORBIDDEN', 'Google Classroom access denied.');
			}

			if (!response.ok) {
				throw new AppError(
					'BAD_REQUEST',
					`Google Classroom API request failed (HTTP ${response.status}).`,
				);
			}

			courses = [(await response.json()) as ClassroomCourse];
		} else if (isStaff) {
			const teacherCourses = await this.fetchClassroomPages<ClassroomCourse>(
				accessToken,
				`${CLASSROOM_API_BASE_URL}/courses?courseStates=ACTIVE&teacherId=me&pageSize=50`,
				'courses',
			);
			if (teacherCourses.length > 0) {
				courses = teacherCourses;
				viewMode = 'teacher';
			} else {
				courses = await this.fetchClassroomPages<ClassroomCourse>(
					accessToken,
					`${CLASSROOM_API_BASE_URL}/courses?courseStates=ACTIVE&studentId=me&pageSize=50`,
					'courses',
				);
				viewMode = 'student';
			}
		} else {
			courses = await this.fetchClassroomPages<ClassroomCourse>(
				accessToken,
				`${CLASSROOM_API_BASE_URL}/courses?courseStates=ACTIVE&studentId=me&pageSize=50`,
				'courses',
			);
			viewMode = 'student';
		}

		const results: ClassroomWorkItem[] = [];

		for (const course of courses) {
			if (!course.id) {
				continue;
			}

			const courseId = course.id;
			const courseName = course.name ?? 'Google Classroom Course';
			const encodedCourseId = encodeURIComponent(courseId);

			const topicNameById = new Map<string, string>();
			try {
				const topics = await this.fetchClassroomPages<ClassroomTopic>(
					accessToken,
					`${CLASSROOM_API_BASE_URL}/courses/${encodedCourseId}/topics?pageSize=50`,
					'topic',
				);
				for (const topic of topics) {
					if (topic.topicId && topic.name) {
						topicNameById.set(topic.topicId, topic.name);
					}
				}
			} catch (error) {
				if (!(error instanceof AppError && error.code === 'FORBIDDEN')) {
					// Keep coursework visible even if topics endpoint fails.
				}
			}

			const coursework = await this.fetchClassroomPages<ClassroomCourseWork>(
				accessToken,
				`${CLASSROOM_API_BASE_URL}/courses/${encodedCourseId}/courseWork?courseWorkStates=PUBLISHED&pageSize=50`,
				'courseWork',
			);

			if (viewMode === 'teacher') {
				const completionByItemId = new Map<
					string,
					{ doneCount: number; totalCount: number }
				>();
				try {
					const submissions =
						await this.fetchClassroomPages<ClassroomStudentSubmission>(
							accessToken,
							`${CLASSROOM_API_BASE_URL}/courses/${encodedCourseId}/courseWork/-/studentSubmissions?pageSize=50`,
							'studentSubmissions',
						);
					for (const sub of submissions) {
						if (!sub.courseWorkId) continue;
						const stat = completionByItemId.get(sub.courseWorkId) ?? {
							doneCount: 0,
							totalCount: 0,
						};
						stat.totalCount += 1;
						if (isClassroomSubmissionDone(sub.state)) {
							stat.doneCount += 1;
						}
						completionByItemId.set(sub.courseWorkId, stat);
					}
				} catch (error) {
					if (!(error instanceof AppError && error.code === 'FORBIDDEN')) {
						throw error;
					}
				}

				for (const work of coursework) {
					if (!work.id || !work.alternateLink) continue;
					const postedAt = work.creationTime
						? new Date(work.creationTime)
						: null;
					results.push({
						classroomCourseId: courseId,
						courseName,
						classroomItemId: work.id,
						classroomUrl: work.alternateLink,
						type: mapClassroomWorkType(work.workType),
						topicName: work.topicId
							? (topicNameById.get(work.topicId) ?? null)
							: null,
						title: work.title ?? 'Untitled Classroom Work',
						description: work.description ?? null,
						maxPoints:
							typeof work.maxPoints === 'number' ? work.maxPoints : null,
						grade: null,
						postedAt:
							postedAt && !Number.isNaN(postedAt.getTime()) ? postedAt : null,
						deadline: parseClassroomDueDate(work.dueDate, work.dueTime),
						attachments: mapClassroomMaterials(work.materials),
						myAttachments: [],
						viewMode: 'teacher',
						myStatus: null,
						isLate: false,
						completedAt: null,
						xpEarned: 0,
						completion: completionByItemId.get(work.id) ?? null,
					});
				}
			} else {
				const submissionByItemId = new Map<
					string,
					ClassroomStudentSubmission
				>();
				try {
					const submissions =
						await this.fetchClassroomPages<ClassroomStudentSubmission>(
							accessToken,
							`${CLASSROOM_API_BASE_URL}/courses/${encodedCourseId}/courseWork/-/studentSubmissions?userId=me&pageSize=50`,
							'studentSubmissions',
						);
					for (const sub of submissions) {
						if (sub.courseWorkId) {
							submissionByItemId.set(sub.courseWorkId, sub);
						}
					}
				} catch (error) {
					if (!(error instanceof AppError && error.code === 'FORBIDDEN')) {
						throw error;
					}
				}

				for (const work of coursework) {
					if (!work.id || !work.alternateLink) continue;
					const submission = submissionByItemId.get(work.id) ?? null;
					const isDone = submission?.state
						? isClassroomSubmissionDone(submission.state)
						: false;
					const completedAt =
						isDone && submission?.updateTime
							? new Date(submission.updateTime)
							: null;
					const postedAt = work.creationTime
						? new Date(work.creationTime)
						: null;

					results.push({
						classroomCourseId: courseId,
						courseName,
						classroomItemId: work.id,
						classroomUrl: work.alternateLink,
						type: mapClassroomWorkType(work.workType),
						topicName: work.topicId
							? (topicNameById.get(work.topicId) ?? null)
							: null,
						title: work.title ?? 'Untitled Classroom Work',
						description: work.description ?? null,
						maxPoints:
							typeof work.maxPoints === 'number' ? work.maxPoints : null,
						grade:
							typeof submission?.assignedGrade === 'number'
								? submission.assignedGrade
								: null,
						postedAt:
							postedAt && !Number.isNaN(postedAt.getTime()) ? postedAt : null,
						deadline: parseClassroomDueDate(work.dueDate, work.dueTime),
						attachments: mapClassroomMaterials(work.materials),
						myAttachments: mapClassroomMaterials(
							submission?.assignmentSubmission?.attachments,
						),
						viewMode: 'student',
						myStatus: isDone ? 'done' : 'pending',
						isLate: Boolean(isDone && submission?.late),
						completedAt:
							completedAt && !Number.isNaN(completedAt.getTime())
								? completedAt
								: null,
						xpEarned: 0,
						completion: null,
					});
				}
			}

			// Fetch published Classroom materials (best-effort if caller lacks scope).
			try {
				const materials = await this.fetchClassroomPages<ClassroomCourseWork>(
					accessToken,
					`${CLASSROOM_API_BASE_URL}/courses/${encodedCourseId}/courseWorkMaterials?courseWorkMaterialStates=PUBLISHED&pageSize=50`,
					'courseWorkMaterial',
				);
				for (const material of materials) {
					if (!material.id || !material.alternateLink) continue;
					const postedAt = material.creationTime
						? new Date(material.creationTime)
						: null;
					results.push({
						classroomCourseId: courseId,
						courseName,
						classroomItemId: `material:${material.id}`,
						classroomUrl: material.alternateLink,
						type: 'material',
						topicName: material.topicId
							? (topicNameById.get(material.topicId) ?? null)
							: null,
						title: material.title ?? 'Untitled Classroom Material',
						description: material.description ?? null,
						maxPoints: null,
						grade: null,
						postedAt:
							postedAt && !Number.isNaN(postedAt.getTime()) ? postedAt : null,
						deadline: null,
						attachments: mapClassroomMaterials(material.materials),
						myAttachments: [],
						viewMode,
						myStatus: null,
						isLate: false,
						completedAt: null,
						xpEarned: 0,
						completion: null,
					});
				}
			} catch (error) {
				if (!(error instanceof AppError && error.code === 'FORBIDDEN')) {
					throw error;
				}
			}
		}

		return results;
	},

	/**
	 * Fetches paginated Google Classroom REST list responses up to `CLASSROOM_MAX_PAGES`.
	 * @param accessToken Valid Google OAuth bearer token.
	 * @param baseUrl Initial Classroom list endpoint URL.
	 * @param listKey JSON property holding the array of items.
	 */
	async fetchClassroomPages<T>(
		accessToken: string,
		baseUrl: string,
		listKey: string,
	) {
		const collected: T[] = [];
		let pageToken: string | undefined;

		for (let page = 0; page < CLASSROOM_MAX_PAGES; page++) {
			const url = new URL(baseUrl);
			if (pageToken) {
				url.searchParams.set('pageToken', pageToken);
			}

			const response = await fetch(url.href, {
				headers: {
					Authorization: `Bearer ${accessToken}`,
				},
			});

			if (response.status === 404) {
				throw new AppError(
					'NOT_FOUND',
					'Kamu belum bergabung ke kelas Google Classroom ini.',
				);
			}

			if (response.status === 403) {
				throw new AppError('FORBIDDEN', 'Google Classroom access denied.');
			}

			if (!response.ok) {
				throw new AppError(
					'BAD_REQUEST',
					`Google Classroom API request failed (HTTP ${response.status}).`,
				);
			}

			const body = (await response.json()) as Record<string, unknown>;
			const items = body[listKey];
			if (Array.isArray(items)) {
				collected.push(...(items as T[]));
			}

			pageToken =
				typeof body.nextPageToken === 'string' && body.nextPageToken.length > 0
					? body.nextPageToken
					: undefined;
			if (!pageToken) {
				break;
			}
		}

		return collected;
	},

	/**
	 * Computes assignment completion summary metrics for a single user.
	 * @param userId Target user UUID.
	 */
	async getUserSummary(userId: string) {
		const now = new Date();
		const [allWorks, doneRows] = await Promise.all([
			db
				.select({
					id: works.id,
					type: works.type,
					deadline: works.deadline,
				})
				.from(works),
			db
				.select({ workId: workSubmissions.workId })
				.from(workSubmissions)
				.where(
					and(
						eq(workSubmissions.userId, userId),
						eq(workSubmissions.status, 'done'),
					),
				),
		]);

		const submittable = allWorks.filter((item) => item.type !== 'material');
		const doneSet = new Set(doneRows.map((row) => row.workId));
		const total = submittable.length;
		const done = submittable.filter((item) => doneSet.has(item.id)).length;
		const overdue = submittable.filter(
			(item) =>
				!doneSet.has(item.id) &&
				item.deadline !== null &&
				item.deadline.getTime() < now.getTime(),
		).length;

		return {
			total,
			done,
			pending: total - done,
			overdue,
			completionRate: total > 0 ? Math.round((done / total) * 100) : 0,
		};
	},

	/**
	 * Computes class-wide work completion metrics across all active students.
	 */
	async getClassSummary() {
		const [studentRows, allWorks, doneRows] = await Promise.all([
			db
				.select({ id: users.id })
				.from(users)
				.where(and(eq(users.role, 'student'), isNull(users.deletedAt))),
			db
				.select({
					id: works.id,
					type: works.type,
					title: works.title,
					deadline: works.deadline,
				})
				.from(works),
			db
				.select({
					workId: workSubmissions.workId,
					userId: workSubmissions.userId,
				})
				.from(workSubmissions)
				.where(eq(workSubmissions.status, 'done')),
		]);

		const allAssignments = allWorks.filter((item) => item.type !== 'material');
		const studentIds = new Set(studentRows.map((row) => row.id));
		const activeStudents = studentIds.size;
		const doneCountByAssignment = new Map<string, number>();

		for (const row of doneRows) {
			if (!studentIds.has(row.userId)) continue;
			doneCountByAssignment.set(
				row.workId,
				(doneCountByAssignment.get(row.workId) ?? 0) + 1,
			);
		}

		let totalDonePairs = 0;
		const byAssignment = allAssignments.map((item) => {
			const doneCount = doneCountByAssignment.get(item.id) ?? 0;
			totalDonePairs += doneCount;
			return {
				id: item.id,
				type: item.type,
				title: item.title,
				deadline: item.deadline,
				doneCount,
				pendingCount: Math.max(0, activeStudents - doneCount),
				completionRate:
					activeStudents > 0
						? Math.round((doneCount / activeStudents) * 100)
						: 0,
			};
		});

		const totalPairs = allAssignments.length * activeStudents;
		return {
			totalAssignments: allAssignments.length,
			activeStudents,
			overallCompletionRate:
				totalPairs > 0 ? Math.round((totalDonePairs / totalPairs) * 100) : 0,
			byAssignment,
		};
	},

	/**
	 * Returns per-student completion roster for a single assignment.
	 * @param assignmentId Target assignment UUID.
	 */
	async getSubmissionsRoster(assignmentId: string) {
		const [[assignment], studentRows, submissionRows] = await Promise.all([
			db
				.select({
					id: works.id,
					title: works.title,
					deadline: works.deadline,
				})
				.from(works)
				.where(eq(works.id, assignmentId))
				.limit(1),
			db
				.select({
					id: users.id,
					username: users.username,
					displayName: users.displayName,
					nis: users.nis,
					avatarUrl: users.avatarUrl,
				})
				.from(users)
				.where(and(eq(users.role, 'student'), isNull(users.deletedAt))),
			db
				.select({
					userId: workSubmissions.userId,
					status: workSubmissions.status,
					completedAt: workSubmissions.completedAt,
					xpEarned: workSubmissions.xpEarned,
				})
				.from(workSubmissions)
				.where(eq(workSubmissions.workId, assignmentId)),
		]);

		if (!assignment) {
			throw new AppError('NOT_FOUND', 'Assignment not found.');
		}

		const submissionByUser = new Map(
			submissionRows.map((row) => [row.userId, row]),
		);
		const students = studentRows
			.map((student) => {
				const submission = submissionByUser.get(student.id);
				return {
					user: student,
					status: submission?.status ?? ('pending' as const),
					completedAt: submission?.completedAt ?? null,
					xpEarned: submission?.xpEarned ?? 0,
				};
			})
			.sort((a, b) => a.user.displayName.localeCompare(b.user.displayName));

		return {
			assignmentId: assignment.id,
			title: assignment.title,
			deadline: assignment.deadline,
			totalStudents: students.length,
			doneCount: students.filter((s) => s.status === 'done').length,
			students,
		};
	},

	/**
	 * Parses an optional nullable ISO-8601 deadline string into a Date.
	 * @param raw Optional raw deadline string or null.
	 */
	async getLinkPreview(rawUrl: string) {
		const parsed = isSafePublicUrl(rawUrl);
		if (!parsed) {
			return { imageUrl: null, faviconUrl: null };
		}

		const nowMs = Date.now();
		const cached = linkPreviewCache.get(parsed.href);
		if (cached && cached.expiresAt > nowMs) {
			return cached.data;
		}

		const fallbackFavicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parsed.hostname)}&sz=64`;
		let imageUrl: string | null = null;
		let faviconUrl: string | null = fallbackFavicon;

		try {
			const response = await fetch(parsed.href, {
				redirect: 'follow',
				signal: AbortSignal.timeout(4000),
				headers: {
					'user-agent': 'Mozilla/5.0 (compatible; XIRPLBot/1.0)',
					accept: 'text/html,application/xhtml+xml',
				},
			});
			const finalUrl = isSafePublicUrl(response.url);
			if (finalUrl) {
				faviconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(finalUrl.hostname)}&sz=64`;
			}
			const contentType = response.headers.get('content-type') ?? '';
			if (response.ok && finalUrl && contentType.includes('text/html')) {
				const html = (await response.text()).slice(0, 120_000);
				imageUrl = extractMetaImage(html, finalUrl.href);
			}
		} catch {
			// Best-effort preview only.
		}

		const data = { imageUrl, faviconUrl };
		linkPreviewCache.set(parsed.href, {
			data,
			expiresAt: nowMs + LINK_PREVIEW_CACHE_TTL_MS,
		});
		return data;
	},

	parseDeadlineInput(raw: string | null | undefined) {
		if (!raw) {
			return null;
		}

		const parsed = new Date(raw);
		if (Number.isNaN(parsed.getTime())) {
			throw new AppError('BAD_REQUEST', 'Invalid deadline timestamp.');
		}

		return parsed;
	},
};

interface ClassroomCourse {
	id?: string;
	name?: string;
}

interface ClassroomTopic {
	topicId?: string;
	name?: string;
}

interface ClassroomCourseWork {
	id?: string;
	title?: string;
	description?: string;
	workType?: string;
	topicId?: string;
	maxPoints?: number;
	creationTime?: string;
	alternateLink?: string;
	dueDate?: { year?: number; month?: number; day?: number };
	dueTime?: { hours?: number; minutes?: number };
	materials?: Array<{
		driveFile?: {
			driveFile?: {
				title?: string;
				alternateLink?: string;
				thumbnailUrl?: string;
			};
		};
		youtubeVideo?: {
			title?: string;
			alternateLink?: string;
			thumbnailUrl?: string;
		};
		link?: { title?: string; url?: string; thumbnailUrl?: string };
		form?: { title?: string; formUrl?: string; thumbnailUrl?: string };
	}>;
}

interface ClassroomStudent {
	userId?: string;
	profile?: {
		name?: { fullName?: string };
		photoUrl?: string;
		emailAddress?: string;
	};
}

interface ClassroomStudentSubmission {
	courseWorkId?: string;
	userId?: string;
	state?: string;
	late?: boolean;
	assignedGrade?: number;
	updateTime?: string;
	assignmentSubmission?: {
		attachments?: Array<{
			driveFile?: {
				title?: string;
				alternateLink?: string;
				thumbnailUrl?: string;
			};
			youtubeVideo?: {
				title?: string;
				alternateLink?: string;
				thumbnailUrl?: string;
			};
			link?: { title?: string; url?: string; thumbnailUrl?: string };
			form?: { title?: string; formUrl?: string; thumbnailUrl?: string };
		}>;
	};
}
