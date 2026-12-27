import type { UserRole } from '@xirpl/shared/permissions';
import { and, eq, isNull, lte, or, sql } from 'drizzle-orm';
import {
	CLASSROOM_API_BASE_URL,
	CLASSROOM_MAX_PAGES,
	CLASSROOM_SYNC_COOLDOWN_SECONDS,
	CLASSROOM_TOKEN_REFRESH_BUFFER_MS,
	GOOGLE_OAUTH_TOKEN_URL,
} from '../../lib/constants';
import { db } from '../../lib/db';
import {
	assignmentRecipients,
	assignmentSubmissions,
	assignments,
} from '../../lib/db/schema/assignments';
import { oauthAccounts, users } from '../../lib/db/schema/auth';
import { xpLogs } from '../../lib/db/schema/gamification';
import {
	adjustUserStats,
	evaluateGamification,
} from '../../lib/gamification/engine';
import { getActiveMultiplier } from '../../lib/gamification/multiplier-cache';
import {
	computeAssignmentXp,
	computeClassroomCooldownRemainingSeconds,
	isClassroomSubmissionDone,
	mapClassroomMaterials,
	parseClassroomDueDate,
} from '../../lib/utils/assignments';
import { decryptSecret, encryptSecret } from '../../lib/utils/crypto';
import { AppError, isUniqueViolation } from '../../lib/utils/errors';
import { applyEventMultiplier } from '../../lib/utils/gamification';
import { extractPublicObjectKeyFromUrl } from '../../lib/utils/storage';
import { Storage } from '../storage/service';
import type {
	ClassroomSyncSummary,
	CreateAssignmentInput,
	ExternalClassroomItem,
	ListAssignmentsQuery,
	UpdateAssignmentInput,
} from './model';

// ponytail: single-process cache keeps unimported Classroom items visible during cooldown; move to DB/Redis for multi-instance deployment.
const externalClassroomCache = new Map<string, ExternalClassroomItem[]>();

export const Assignments = {
	/**
	 * Lists DB assignments with the current user's submission status, runs best-effort
	 * Classroom sync when off cooldown, and includes unimported external Classroom items.
	 * @param userId Authenticated user ID.
	 * @param query Pagination and source/status filter parameters.
	 */
	async list(
		userId: string,
		query: ListAssignmentsQuery,
		skipSync = false,
		role?: UserRole,
	) {
		const page = query.page ?? 1;
		const limit = query.limit ?? 20;
		const sync = skipSync
			? {
					status: 'skipped' as const,
					syncedAt: null,
					retryAfterSeconds: 0,
					updatedStatuses: 0,
					externalCount: 0,
					message: null,
				}
			: await this.syncClassroom(userId, { strict: false });

		const rows = await db.query.assignments.findMany({
			...(query.source ? { where: { source: query.source } } : {}),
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

		const importedClassroomKeys = new Set<string>();
		for (const row of rows) {
			if (
				row.source === 'classroom' &&
				row.classroomCourseId &&
				row.classroomItemId
			) {
				importedClassroomKeys.add(
					`${row.classroomCourseId}:${row.classroomItemId}`,
				);
			}
		}

		// When source is filtered to 'internal', still load Classroom keys so external cache excludes imported items.
		if (query.source === 'internal') {
			const classroomRows = await db
				.select({
					classroomCourseId: assignments.classroomCourseId,
					classroomItemId: assignments.classroomItemId,
				})
				.from(assignments)
				.where(eq(assignments.source, 'classroom'));
			for (const row of classroomRows) {
				if (row.classroomCourseId && row.classroomItemId) {
					importedClassroomKeys.add(
						`${row.classroomCourseId}:${row.classroomItemId}`,
					);
				}
			}
		}

		const hydrated = rows.map((row) => {
			const submission = row.submissions[0] ?? null;
			return {
				id: row.id,
				title: row.title,
				description: row.description,
				topic: row.topic,
				maxPoints: row.maxPoints,
				recipientUserIds: row.recipients.map((r) => r.userId),
				deadline: row.deadline,
				source: row.source,
				classroomCourseId: row.classroomCourseId,
				classroomItemId: row.classroomItemId,
				classroomUrl: row.classroomUrl,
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
					const currentStatus = item.mySubmission?.status ?? 'pending';
					return currentStatus === query.status;
				})
			: visible;

		const total = filtered.length;
		const start = (page - 1) * limit;
		const items = filtered.slice(start, start + limit);

		const externalClassroom = (externalClassroomCache.get(userId) ?? []).filter(
			(item) => {
				if (
					importedClassroomKeys.has(
						`${item.classroomCourseId}:${item.classroomItemId}`,
					)
				) {
					return false;
				}
				if (query.source === 'internal') {
					return false;
				}
				if (query.status && item.myStatus !== query.status) {
					return false;
				}
				return true;
			},
		);

		return {
			items,
			externalClassroom,
			sync: {
				...sync,
				externalCount: externalClassroom.length,
			},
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
		const row = await db.query.assignments.findFirst({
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
			throw new AppError('NOT_FOUND', 'Assignment not found.');
		}

		const recipientUserIds = row.recipients.map((r) => r.userId);
		if (
			role === 'student' &&
			recipientUserIds.length > 0 &&
			!recipientUserIds.includes(userId) &&
			row.createdBy !== userId
		) {
			throw new AppError('NOT_FOUND', 'Assignment not found.');
		}

		const submission = row.submissions[0] ?? null;
		return {
			id: row.id,
			title: row.title,
			description: row.description,
			topic: row.topic,
			maxPoints: row.maxPoints,
			recipientUserIds,
			deadline: row.deadline,
			source: row.source,
			classroomCourseId: row.classroomCourseId,
			classroomItemId: row.classroomItemId,
			classroomUrl: row.classroomUrl,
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
	async create(createdBy: string, input: CreateAssignmentInput) {
		const source = input.source ?? 'internal';
		const deadline = this.parseDeadlineInput(input.deadline);

		let classroomCourseId: string | null = null;
		let classroomItemId: string | null = null;
		let classroomUrl: string | null = null;

		if (source === 'classroom') {
			classroomCourseId = input.classroomCourseId?.trim() || null;
			classroomItemId = input.classroomItemId?.trim() || null;
			classroomUrl = input.classroomUrl?.trim() || null;

			if (!classroomCourseId || !classroomItemId || !classroomUrl) {
				throw new AppError(
					'BAD_REQUEST',
					'Classroom assignments require classroomCourseId, classroomItemId, and classroomUrl.',
				);
			}
		}

		const recipientUserIds = [...new Set(input.recipientUserIds ?? [])];

		try {
			const created = await db.transaction(async (tx) => {
				const [row] = await tx
					.insert(assignments)
					.values({
						title: input.title.trim(),
						description: input.description ?? null,
						topic: input.topic?.trim() || null,
						maxPoints: input.maxPoints ?? null,
						deadline,
						source,
						classroomCourseId,
						classroomItemId,
						classroomUrl,
						attachments: input.attachments ?? [],
						createdBy,
					})
					.returning();

				if (!row) {
					throw new AppError(
						'INTERNAL_SERVER_ERROR',
						'Failed to create assignment.',
					);
				}

				if (recipientUserIds.length > 0) {
					await tx.insert(assignmentRecipients).values(
						recipientUserIds.map((userId) => ({
							assignmentId: row.id,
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
		} catch (error) {
			if (isUniqueViolation(error)) {
				throw new AppError(
					'CONFLICT',
					'This Google Classroom assignment has already been added.',
				);
			}
			throw error;
		}
	},

	/**
	 * Updates mutable fields on an existing assignment.
	 * @param userId Authenticated user ID for hydrating `mySubmission`.
	 * @param id Assignment UUID.
	 * @param input Validated partial update payload.
	 */
	async update(userId: string, id: string, input: UpdateAssignmentInput) {
		const patch: Partial<typeof assignments.$inferInsert> = {};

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
		if (input.classroomUrl !== undefined) {
			patch.classroomUrl = input.classroomUrl;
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
						.select({ attachments: assignments.attachments })
						.from(assignments)
						.where(eq(assignments.id, id))
						.limit(1);
					prevAttachments = existing?.attachments ?? null;
				}

				const [row] = await tx
					.update(assignments)
					.set(patch)
					.where(eq(assignments.id, id))
					.returning({ id: assignments.id });

				if (!row) {
					throw new AppError('NOT_FOUND', 'Assignment not found.');
				}

				if (hasRecipientUpdate) {
					await tx
						.delete(assignmentRecipients)
						.where(eq(assignmentRecipients.assignmentId, id));
					const uniqueRecipients = [...new Set(input.recipientUserIds ?? [])];
					if (uniqueRecipients.length > 0) {
						await tx.insert(assignmentRecipients).values(
							uniqueRecipients.map((recipientId) => ({
								assignmentId: id,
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
			.delete(assignments)
			.where(eq(assignments.id, id))
			.returning({ id: assignments.id, attachments: assignments.attachments });

		if (!deleted) {
			throw new AppError('NOT_FOUND', 'Assignment not found.');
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
					id: assignments.id,
					title: assignments.title,
					source: assignments.source,
					deadline: assignments.deadline,
					createdAt: assignments.createdAt,
				})
				.from(assignments)
				.where(eq(assignments.id, assignmentId))
				.limit(1);

			if (!assignment) {
				throw new AppError('NOT_FOUND', 'Assignment not found.');
			}

			if (assignment.source === 'classroom') {
				throw new AppError(
					'BAD_REQUEST',
					'Classroom assignments must be completed in Google Classroom.',
				);
			}

			const [existing] = await tx
				.select()
				.from(assignmentSubmissions)
				.where(
					and(
						eq(assignmentSubmissions.assignmentId, assignmentId),
						eq(assignmentSubmissions.userId, userId),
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
				.insert(assignmentSubmissions)
				.values({
					assignmentId,
					userId,
					status: 'done',
					completedAt,
					xpEarned,
				})
				.onConflictDoUpdate({
					target: [
						assignmentSubmissions.assignmentId,
						assignmentSubmissions.userId,
					],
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
					id: assignments.id,
					title: assignments.title,
					source: assignments.source,
					deadline: assignments.deadline,
				})
				.from(assignments)
				.where(eq(assignments.id, assignmentId))
				.limit(1);

			if (!assignment) {
				throw new AppError('NOT_FOUND', 'Assignment not found.');
			}

			if (assignment.source === 'classroom') {
				throw new AppError(
					'BAD_REQUEST',
					'Classroom assignments are synced from Google Classroom.',
				);
			}

			const [existing] = await tx
				.select()
				.from(assignmentSubmissions)
				.where(
					and(
						eq(assignmentSubmissions.assignmentId, assignmentId),
						eq(assignmentSubmissions.userId, userId),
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
				.update(assignmentSubmissions)
				.set({
					status: 'pending',
					completedAt: null,
					xpEarned: 0,
				})
				.where(eq(assignmentSubmissions.id, existing.id));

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
	 * Performs a one-way, read-only Google Classroom sync for the current user.
	 * Updates local completion status/XP for imported Classroom assignments and caches
	 * unimported Classroom items in memory.
	 * @param userId Authenticated user ID.
	 * @param options Controls whether cooldown/OAuth/fetch errors throw (`strict: true`) or degrade gracefully.
	 */
	async syncClassroom(
		userId: string,
		options: SyncClassroomOptions,
	): Promise<ClassroomSyncSummary> {
		const [user] = await db
			.select({
				id: users.id,
				lastClassroomSyncAt: users.lastClassroomSyncAt,
			})
			.from(users)
			.where(eq(users.id, userId))
			.limit(1);

		if (!user) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		const now = new Date();
		const retryAfterSeconds = computeClassroomCooldownRemainingSeconds(
			user.lastClassroomSyncAt,
			now,
		);
		const cachedExternal = externalClassroomCache.get(userId) ?? [];

		if (retryAfterSeconds > 0) {
			if (options.strict) {
				throw new AppError(
					'TOO_MANY_REQUESTS',
					'Google Classroom sync is on cooldown.',
					{ retryAfterSeconds },
				);
			}
			return {
				status: 'skipped_cooldown',
				syncedAt: user.lastClassroomSyncAt,
				retryAfterSeconds,
				updatedStatuses: 0,
				externalCount: cachedExternal.length,
				message: null,
			};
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

		if (!oauth) {
			if (options.strict) {
				throw new AppError('BAD_REQUEST', 'Google account is not linked.');
			}
			return {
				status: 'skipped_no_oauth',
				syncedAt: user.lastClassroomSyncAt,
				retryAfterSeconds: 0,
				updatedStatuses: 0,
				externalCount: 0,
				message: null,
			};
		}

		const cutoff = new Date(
			now.getTime() - CLASSROOM_SYNC_COOLDOWN_SECONDS * 1000,
		);
		const [claimed] = await db
			.update(users)
			.set({ lastClassroomSyncAt: now })
			.where(
				and(
					eq(users.id, userId),
					or(
						isNull(users.lastClassroomSyncAt),
						lte(users.lastClassroomSyncAt, cutoff),
					),
				),
			)
			.returning({ id: users.id });

		if (!claimed) {
			if (options.strict) {
				throw new AppError(
					'TOO_MANY_REQUESTS',
					'Google Classroom sync is on cooldown.',
					{ retryAfterSeconds: CLASSROOM_SYNC_COOLDOWN_SECONDS },
				);
			}
			return {
				status: 'skipped_cooldown',
				syncedAt: user.lastClassroomSyncAt,
				retryAfterSeconds: CLASSROOM_SYNC_COOLDOWN_SECONDS,
				updatedStatuses: 0,
				externalCount: cachedExternal.length,
				message: null,
			};
		}

		try {
			const accessToken = await this.resolveGoogleAccessToken(oauth);
			const snapshot = await this.fetchClassroomSnapshot(accessToken);

			const importedRows = await db
				.select()
				.from(assignments)
				.where(eq(assignments.source, 'classroom'));
			const importedByKey = new Map<string, (typeof importedRows)[number]>();
			for (const row of importedRows) {
				if (row.classroomCourseId && row.classroomItemId) {
					importedByKey.set(
						`${row.classroomCourseId}:${row.classroomItemId}`,
						row,
					);
				}
			}

			const existingSubmissions = await db
				.select()
				.from(assignmentSubmissions)
				.where(eq(assignmentSubmissions.userId, userId));
			const submissionByAssignmentId = new Map(
				existingSubmissions.map((sub) => [sub.assignmentId, sub]),
			);

			const externalItems: ExternalClassroomItem[] = [];
			let updatedStatuses = 0;

			for (const item of snapshot) {
				const imported = importedByKey.get(
					`${item.classroomCourseId}:${item.classroomItemId}`,
				);

				if (!imported) {
					externalItems.push(item);
					continue;
				}

				if (item.submissionState === null) {
					continue;
				}

				const isDone = isClassroomSubmissionDone(item.submissionState);
				const existing = submissionByAssignmentId.get(imported.id) ?? null;

				if (isDone && existing?.status !== 'done') {
					const completedAt = item.completedAt ?? now;
					const multiplier = await getActiveMultiplier(
						'assignment',
						completedAt,
					);
					const xpEarned = applyEventMultiplier(
						computeAssignmentXp(imported.deadline, completedAt),
						multiplier,
					);

					await db.transaction(async (tx) => {
						await tx
							.insert(assignmentSubmissions)
							.values({
								assignmentId: imported.id,
								userId,
								status: 'done',
								completedAt,
								xpEarned,
							})
							.onConflictDoUpdate({
								target: [
									assignmentSubmissions.assignmentId,
									assignmentSubmissions.userId,
								],
								set: {
									status: 'done',
									completedAt,
									xpEarned,
								},
							});

						await tx.insert(xpLogs).values({
							userId,
							sourceType: 'assignment',
							sourceId: imported.id,
							amount: xpEarned,
							description: `Completed Classroom assignment: ${imported.title}`,
						});

						await tx
							.update(users)
							.set({
								xp: sql`${users.xp} + ${xpEarned}`,
								updatedAt: now,
							})
							.where(eq(users.id, userId));

						const isEarly =
							imported.deadline !== null &&
							imported.deadline.getTime() - completedAt.getTime() >=
								24 * 60 * 60 * 1000;
						await adjustUserStats(
							userId,
							{
								completedAssignments: 1,
								...(isEarly ? { earlyAssignments: 1 } : {}),
							},
							tx,
						);
					});
					updatedStatuses += 1;
				} else if (!isDone && existing?.status === 'done') {
					const priorXp = existing.xpEarned;
					const wasEarly =
						existing.completedAt !== null &&
						imported.deadline !== null &&
						imported.deadline.getTime() - existing.completedAt.getTime() >=
							24 * 60 * 60 * 1000;

					await db.transaction(async (tx) => {
						await tx
							.update(assignmentSubmissions)
							.set({
								status: 'pending',
								completedAt: null,
								xpEarned: 0,
							})
							.where(eq(assignmentSubmissions.id, existing.id));

						await adjustUserStats(
							userId,
							{
								completedAssignments: -1,
								...(wasEarly ? { earlyAssignments: -1 } : {}),
							},
							tx,
						);

						if (priorXp > 0) {
							await tx.insert(xpLogs).values({
								userId,
								sourceType: 'assignment',
								sourceId: imported.id,
								amount: -priorXp,
								description: `Reverted Classroom assignment: ${imported.title}`,
							});

							await tx
								.update(users)
								.set({
									xp: sql`GREATEST(0, ${users.xp} - ${priorXp})`,
									updatedAt: now,
								})
								.where(eq(users.id, userId));
						}
					});
					updatedStatuses += 1;
				}
			}

			externalClassroomCache.set(userId, externalItems);

			return {
				status: 'synced',
				syncedAt: now,
				retryAfterSeconds: CLASSROOM_SYNC_COOLDOWN_SECONDS,
				updatedStatuses,
				externalCount: externalItems.length,
				message: null,
			};
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: 'Google Classroom sync failed.';
			if (options.strict) {
				if (error instanceof AppError) {
					throw error;
				}
				throw new AppError('BAD_REQUEST', message);
			}
			console.warn('[assignments] Classroom auto-sync failed:', message);
			return {
				status: 'failed',
				syncedAt: now,
				retryAfterSeconds: CLASSROOM_SYNC_COOLDOWN_SECONDS,
				updatedStatuses: 0,
				externalCount: cachedExternal.length,
				message,
			};
		}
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
	async fetchClassroomSnapshot(
		accessToken: string,
	): Promise<ClassroomSnapshotItem[]> {
		const configuredCourseId = process.env.GOOGLE_CLASSROOM_COURSE_ID?.trim();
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
		} else {
			courses = await this.fetchClassroomPages<ClassroomCourse>(
				accessToken,
				`${CLASSROOM_API_BASE_URL}/courses?courseStates=ACTIVE&studentId=me&pageSize=50`,
				'courses',
			);
		}

		const results: ClassroomSnapshotItem[] = [];

		for (const course of courses) {
			if (!course.id) {
				continue;
			}

			const courseId = course.id;
			const courseName = course.name ?? 'Google Classroom Course';
			const encodedCourseId = encodeURIComponent(courseId);

			const coursework = await this.fetchClassroomPages<ClassroomCourseWork>(
				accessToken,
				`${CLASSROOM_API_BASE_URL}/courses/${encodedCourseId}/courseWork?courseWorkStates=PUBLISHED&pageSize=50`,
				'courseWork',
			);

			const submissionByItemId = new Map<string, ClassroomStudentSubmission>();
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
				if (error instanceof AppError && error.code === 'FORBIDDEN') {
					// Skip submission lookup if the course disallows reading own submissions.
				} else {
					throw error;
				}
			}

			for (const work of coursework) {
				if (!work.id || !work.alternateLink) {
					continue;
				}

				const submission = submissionByItemId.get(work.id) ?? null;
				const submissionState = submission?.state ?? null;
				const isDone = submissionState
					? isClassroomSubmissionDone(submissionState)
					: false;
				const completedAt =
					isDone && submission?.updateTime
						? new Date(submission.updateTime)
						: null;

				results.push({
					classroomCourseId: courseId,
					courseName,
					classroomItemId: work.id,
					classroomUrl: work.alternateLink,
					title: work.title ?? 'Untitled Classroom Work',
					description: work.description ?? null,
					deadline: parseClassroomDueDate(work.dueDate, work.dueTime),
					attachments: mapClassroomMaterials(work.materials),
					myStatus: isDone ? 'done' : 'pending',
					completedAt:
						completedAt && !Number.isNaN(completedAt.getTime())
							? completedAt
							: null,
					submissionState,
				});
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
		const [allAssignments, doneRows] = await Promise.all([
			db
				.select({ id: assignments.id, deadline: assignments.deadline })
				.from(assignments),
			db
				.select({ assignmentId: assignmentSubmissions.assignmentId })
				.from(assignmentSubmissions)
				.where(
					and(
						eq(assignmentSubmissions.userId, userId),
						eq(assignmentSubmissions.status, 'done'),
					),
				),
		]);

		const doneSet = new Set(doneRows.map((row) => row.assignmentId));
		const total = allAssignments.length;
		const done = allAssignments.filter((item) => doneSet.has(item.id)).length;
		const overdue = allAssignments.filter(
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
	 * Computes class-wide assignment completion metrics across all active students.
	 */
	async getClassSummary() {
		const [studentRows, allAssignments, doneRows] = await Promise.all([
			db
				.select({ id: users.id })
				.from(users)
				.where(and(eq(users.role, 'student'), isNull(users.deletedAt))),
			db
				.select({
					id: assignments.id,
					title: assignments.title,
					source: assignments.source,
					deadline: assignments.deadline,
				})
				.from(assignments),
			db
				.select({
					assignmentId: assignmentSubmissions.assignmentId,
					userId: assignmentSubmissions.userId,
				})
				.from(assignmentSubmissions)
				.where(eq(assignmentSubmissions.status, 'done')),
		]);

		const studentIds = new Set(studentRows.map((row) => row.id));
		const activeStudents = studentIds.size;
		const doneCountByAssignment = new Map<string, number>();

		for (const row of doneRows) {
			if (!studentIds.has(row.userId)) continue;
			doneCountByAssignment.set(
				row.assignmentId,
				(doneCountByAssignment.get(row.assignmentId) ?? 0) + 1,
			);
		}

		let totalDonePairs = 0;
		const byAssignment = allAssignments.map((item) => {
			const doneCount = doneCountByAssignment.get(item.id) ?? 0;
			totalDonePairs += doneCount;
			return {
				id: item.id,
				title: item.title,
				source: item.source,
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
					id: assignments.id,
					title: assignments.title,
					deadline: assignments.deadline,
				})
				.from(assignments)
				.where(eq(assignments.id, assignmentId))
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
					userId: assignmentSubmissions.userId,
					status: assignmentSubmissions.status,
					completedAt: assignmentSubmissions.completedAt,
					xpEarned: assignmentSubmissions.xpEarned,
				})
				.from(assignmentSubmissions)
				.where(eq(assignmentSubmissions.assignmentId, assignmentId)),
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

interface SyncClassroomOptions {
	strict: boolean;
}

interface ClassroomSnapshotItem extends ExternalClassroomItem {
	submissionState: string | null;
}

interface ClassroomCourse {
	id?: string;
	name?: string;
}

interface ClassroomCourseWork {
	id?: string;
	title?: string;
	description?: string;
	alternateLink?: string;
	dueDate?: { year?: number; month?: number; day?: number };
	dueTime?: { hours?: number; minutes?: number };
	materials?: Array<{
		driveFile?: { driveFile?: { title?: string; alternateLink?: string } };
		youtubeVideo?: { title?: string; alternateLink?: string };
		link?: { title?: string; url?: string };
		form?: { title?: string; formUrl?: string };
	}>;
}

interface ClassroomStudentSubmission {
	courseWorkId?: string;
	state?: string;
	updateTime?: string;
}
