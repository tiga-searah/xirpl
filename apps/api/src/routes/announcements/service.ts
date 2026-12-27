import { and, count, eq, inArray } from 'drizzle-orm';
import { db } from '../../lib/db';
import {
	announcementRsvps,
	announcements,
	announcementTodoChecks,
	announcementTodos,
} from '../../lib/db/schema/announcements';
import { evaluateGamification } from '../../lib/gamification/engine';
import type { GamificationPayload } from '../../lib/gamification/types';
import { AppError } from '../../lib/utils/errors';
import { Notifications } from '../notifications/service';
import type {
	CreateAnnouncementInput,
	ListAnnouncementsQuery,
	UpdateAnnouncementInput,
} from './model';

export const Announcements = {
	/**
	 * Lists paginated announcements with caller's todo checks and RSVP state.
	 * @param userId Authenticated user UUID.
	 * @param query Pagination parameters.
	 */
	async list(userId: string, query: ListAnnouncementsQuery) {
		const page = query.page ?? 1;
		const limit = query.limit ?? 20;
		const offset = (page - 1) * limit;

		const [countRow] = await db.select({ total: count() }).from(announcements);
		const rows = await db.query.announcements.findMany({
			limit,
			offset,
			orderBy: { createdAt: 'desc' },
			with: {
				creator: {
					columns: {
						id: true,
						username: true,
						displayName: true,
						avatarUrl: true,
					},
				},
				todos: {
					orderBy: { sortOrder: 'asc' },
					with: {
						checks: {
							where: { userId },
							limit: 1,
						},
					},
				},
				rsvps: {
					columns: { userId: true },
				},
			},
		});

		return {
			items: rows.map((row) => ({
				id: row.id,
				title: row.title,
				content: row.content,
				reminderAt: row.reminderAt,
				rsvpEnabled: row.rsvpEnabled,
				createdBy: row.createdBy,
				creator: row.creator ?? null,
				createdAt: row.createdAt,
				updatedAt: row.updatedAt,
				todos: row.todos.map((todo) => {
					const check = todo.checks[0] ?? null;
					return {
						id: todo.id,
						label: todo.label,
						sortOrder: todo.sortOrder,
						checked: check?.checked ?? false,
						checkedAt: check?.checkedAt ?? null,
					};
				}),
				rsvpCount: row.rsvps.length,
				myRsvp: row.rsvps.some((rsvp) => rsvp.userId === userId),
			})),
			meta: {
				page,
				limit,
				total: Number(countRow?.total ?? 0),
			},
		};
	},

	/**
	 * Fetches a single announcement with todo checks and the ordered RSVP attendee list.
	 * @param userId Authenticated user UUID.
	 * @param id Announcement UUID.
	 */
	async getById(userId: string, id: string) {
		const row = await db.query.announcements.findFirst({
			where: { id },
			with: {
				creator: {
					columns: {
						id: true,
						username: true,
						displayName: true,
						avatarUrl: true,
					},
				},
				todos: {
					orderBy: { sortOrder: 'asc' },
					with: {
						checks: {
							where: { userId },
							limit: 1,
						},
					},
				},
				rsvps: {
					orderBy: { createdAt: 'asc' },
					with: {
						user: {
							columns: {
								id: true,
								username: true,
								displayName: true,
								avatarUrl: true,
							},
						},
					},
				},
			},
		});

		if (!row) {
			throw new AppError('NOT_FOUND', 'Announcement not found.');
		}

		return {
			id: row.id,
			title: row.title,
			content: row.content,
			reminderAt: row.reminderAt,
			rsvpEnabled: row.rsvpEnabled,
			createdBy: row.createdBy,
			creator: row.creator ?? null,
			createdAt: row.createdAt,
			updatedAt: row.updatedAt,
			todos: row.todos.map((todo) => {
				const check = todo.checks[0] ?? null;
				return {
					id: todo.id,
					label: todo.label,
					sortOrder: todo.sortOrder,
					checked: check?.checked ?? false,
					checkedAt: check?.checkedAt ?? null,
				};
			}),
			rsvpCount: row.rsvps.length,
			myRsvp: row.rsvps.some((rsvp) => rsvp.userId === userId),
			attendees: row.rsvps.flatMap((rsvp) =>
				rsvp.user
					? [
							{
								id: rsvp.user.id,
								username: rsvp.user.username,
								displayName: rsvp.user.displayName,
								avatarUrl: rsvp.user.avatarUrl,
								rsvpedAt: rsvp.createdAt,
							},
						]
					: [],
			),
		};
	},

	/**
	 * Creates a new announcement with optional todos, then dispatches best-effort email
	 * and mobile push notifications to active students.
	 * @param createdBy Authenticated creator UUID.
	 * @param input Validated announcement creation payload.
	 */
	async create(createdBy: string, input: CreateAnnouncementInput) {
		const reminderAt = this.parseReminderInput(input.reminderAt);
		const title = input.title.trim();
		const content = input.content.trim();

		const createdId = await db.transaction(async (tx) => {
			const [created] = await tx
				.insert(announcements)
				.values({
					title,
					content,
					reminderAt,
					rsvpEnabled: input.rsvpEnabled ?? false,
					createdBy,
				})
				.returning({ id: announcements.id });

			if (!created) {
				throw new AppError(
					'INTERNAL_SERVER_ERROR',
					'Failed to create announcement.',
				);
			}

			if (input.todos && input.todos.length > 0) {
				await tx.insert(announcementTodos).values(
					input.todos.map((todo, index) => ({
						announcementId: created.id,
						label: todo.label.trim(),
						sortOrder: todo.sortOrder ?? index,
					})),
				);
			}

			return created.id;
		});

		const notifications = await Notifications.dispatchAnnouncement({
			id: createdId,
			title,
			content,
		});
		void evaluateGamification({
			type: 'announcement.created',
			userId: createdBy,
			now: new Date(),
			announcementId: createdId,
		}).catch((error) => {
			console.error('announcement.created gamification failed:', error);
		});
		const announcement = await this.getById(createdBy, createdId);

		return {
			announcement,
			notifications,
		};
	},

	/**
	 * Updates announcement fields and reconciles optional todo items while preserving
	 * check state for retained todo IDs.
	 * @param userId Authenticated user UUID for hydrating response state.
	 * @param id Announcement UUID.
	 * @param input Validated partial update payload.
	 */
	async update(userId: string, id: string, input: UpdateAnnouncementInput) {
		const patch: Partial<typeof announcements.$inferInsert> = {};

		if (input.title !== undefined) {
			patch.title = input.title.trim();
		}
		if (input.content !== undefined) {
			patch.content = input.content.trim();
		}
		if (input.reminderAt !== undefined) {
			patch.reminderAt = this.parseReminderInput(input.reminderAt);
		}
		if (input.rsvpEnabled !== undefined) {
			patch.rsvpEnabled = input.rsvpEnabled;
		}

		if (Object.keys(patch).length === 0 && input.todos === undefined) {
			throw new AppError('BAD_REQUEST', 'No fields provided to update.');
		}

		await db.transaction(async (tx) => {
			const [existing] = await tx
				.select({ id: announcements.id })
				.from(announcements)
				.where(eq(announcements.id, id))
				.limit(1);

			if (!existing) {
				throw new AppError('NOT_FOUND', 'Announcement not found.');
			}

			patch.updatedAt = new Date();
			await tx.update(announcements).set(patch).where(eq(announcements.id, id));

			if (input.todos !== undefined) {
				const currentTodos = await tx
					.select({ id: announcementTodos.id })
					.from(announcementTodos)
					.where(eq(announcementTodos.announcementId, id));
				const existingIds = new Set(currentTodos.map((row) => row.id));
				const keptIds = new Set<string>();

				for (let index = 0; index < input.todos.length; index++) {
					const item = input.todos[index];
					if (!item) continue;

					if (item.id) {
						if (!existingIds.has(item.id)) {
							throw new AppError(
								'BAD_REQUEST',
								`Todo item ${item.id} does not belong to this announcement.`,
							);
						}
						keptIds.add(item.id);
						await tx
							.update(announcementTodos)
							.set({
								label: item.label.trim(),
								sortOrder: item.sortOrder ?? index,
							})
							.where(eq(announcementTodos.id, item.id));
					} else {
						await tx.insert(announcementTodos).values({
							announcementId: id,
							label: item.label.trim(),
							sortOrder: item.sortOrder ?? index,
						});
					}
				}

				const removedIds = [...existingIds].filter(
					(todoId) => !keptIds.has(todoId),
				);
				if (removedIds.length > 0) {
					await tx
						.delete(announcementTodos)
						.where(inArray(announcementTodos.id, removedIds));
				}
			}
		});

		return this.getById(userId, id);
	},

	/**
	 * Permanently deletes an announcement and cascades its todos, checks, and RSVPs.
	 * @param id Announcement UUID.
	 */
	async remove(id: string) {
		const [deleted] = await db
			.delete(announcements)
			.where(eq(announcements.id, id))
			.returning({ id: announcements.id });

		if (!deleted) {
			throw new AppError('NOT_FOUND', 'Announcement not found.');
		}

		return {
			id: deleted.id,
			deleted: true as const,
		};
	},

	/**
	 * Toggles or explicitly sets the authenticated user's check state on an announcement todo.
	 * @param userId Authenticated user UUID.
	 * @param announcementId Parent announcement UUID.
	 * @param todoId Todo item UUID.
	 * @param explicitChecked Optional explicit boolean override.
	 */
	async toggleTodo(
		userId: string,
		announcementId: string,
		todoId: string,
		explicitChecked?: boolean,
	) {
		const [todo] = await db
			.select({ id: announcementTodos.id })
			.from(announcementTodos)
			.where(
				and(
					eq(announcementTodos.id, todoId),
					eq(announcementTodos.announcementId, announcementId),
				),
			)
			.limit(1);

		if (!todo) {
			throw new AppError('NOT_FOUND', 'Announcement todo item not found.');
		}

		const [existing] = await db
			.select({ checked: announcementTodoChecks.checked })
			.from(announcementTodoChecks)
			.where(
				and(
					eq(announcementTodoChecks.todoId, todoId),
					eq(announcementTodoChecks.userId, userId),
				),
			)
			.limit(1);

		const checked = explicitChecked ?? !existing?.checked;
		const checkedAt = checked ? new Date() : null;

		await db
			.insert(announcementTodoChecks)
			.values({
				todoId,
				userId,
				checked,
				checkedAt,
			})
			.onConflictDoUpdate({
				target: [announcementTodoChecks.todoId, announcementTodoChecks.userId],
				set: {
					checked,
					checkedAt,
				},
			});

		let gamification: GamificationPayload | undefined;
		if (checked && checkedAt) {
			const [ann] = await db
				.select({ reminderAt: announcements.reminderAt })
				.from(announcements)
				.where(eq(announcements.id, announcementId))
				.limit(1);
			const checkedBeforeH0 =
				!ann?.reminderAt || checkedAt.getTime() < ann.reminderAt.getTime();
			let completedAllBeforeH0 = false;
			if (checkedBeforeH0) {
				const [allTodos, checkedRows] = await Promise.all([
					db
						.select({ id: announcementTodos.id })
						.from(announcementTodos)
						.where(eq(announcementTodos.announcementId, announcementId)),
					db
						.select({
							todoId: announcementTodoChecks.todoId,
							checkedAt: announcementTodoChecks.checkedAt,
						})
						.from(announcementTodoChecks)
						.innerJoin(
							announcementTodos,
							eq(announcementTodoChecks.todoId, announcementTodos.id),
						)
						.where(
							and(
								eq(announcementTodos.announcementId, announcementId),
								eq(announcementTodoChecks.userId, userId),
								eq(announcementTodoChecks.checked, true),
							),
						),
				]);
				const validChecks = checkedRows.filter(
					(row) =>
						!ann?.reminderAt ||
						(row.checkedAt !== null && row.checkedAt < ann.reminderAt),
				);
				completedAllBeforeH0 =
					allTodos.length > 0 && validChecks.length >= allTodos.length;
			}

			gamification = await evaluateGamification({
				type: 'announcement.todo_checked',
				userId,
				now: checkedAt,
				announcementId,
				completedAllBeforeH0,
				checkedBeforeH0,
			});
		}

		return {
			data: {
				announcementId,
				todoId,
				checked,
				checkedAt,
			},
			gamification,
		};
	},

	/**
	 * Toggles the authenticated user's "Ikut" RSVP confirmation on an RSVP-enabled announcement.
	 * @param userId Authenticated user UUID.
	 * @param announcementId Announcement UUID.
	 */
	async toggleRsvp(userId: string, announcementId: string) {
		return db.transaction(async (tx) => {
			const [announcement] = await tx
				.select({
					id: announcements.id,
					rsvpEnabled: announcements.rsvpEnabled,
				})
				.from(announcements)
				.where(eq(announcements.id, announcementId))
				.limit(1);

			if (!announcement) {
				throw new AppError('NOT_FOUND', 'Announcement not found.');
			}

			if (!announcement.rsvpEnabled) {
				throw new AppError(
					'BAD_REQUEST',
					'RSVP is not enabled for this announcement.',
				);
			}

			const [existing] = await tx
				.select({ userId: announcementRsvps.userId })
				.from(announcementRsvps)
				.where(
					and(
						eq(announcementRsvps.announcementId, announcementId),
						eq(announcementRsvps.userId, userId),
					),
				)
				.limit(1);

			let rsvped: boolean;
			if (existing) {
				await tx
					.delete(announcementRsvps)
					.where(
						and(
							eq(announcementRsvps.announcementId, announcementId),
							eq(announcementRsvps.userId, userId),
						),
					);
				rsvped = false;
			} else {
				await tx.insert(announcementRsvps).values({
					announcementId,
					userId,
				});
				rsvped = true;
			}

			const [countRow] = await tx
				.select({ total: count() })
				.from(announcementRsvps)
				.where(eq(announcementRsvps.announcementId, announcementId));

			return {
				announcementId,
				rsvped,
				rsvpCount: Number(countRow?.total ?? 0),
			};
		});
	},

	/**
	 * Parses an optional nullable ISO-8601 reminder timestamp into a Date.
	 * @param raw Optional reminder timestamp string or null.
	 */
	parseReminderInput(raw: string | null | undefined) {
		if (!raw) {
			return null;
		}

		const parsed = new Date(raw);
		if (Number.isNaN(parsed.getTime())) {
			throw new AppError('BAD_REQUEST', 'Invalid reminderAt timestamp.');
		}

		return parsed;
	},
};
