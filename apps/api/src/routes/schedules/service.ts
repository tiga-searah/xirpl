import { and, eq, inArray, isNull } from 'drizzle-orm';
import { schedulesCache } from '#lib/cache';
import { DAY_ORDER } from '#lib/constants';
import { db } from '#lib/db/index';
import { users } from '#lib/db/schema/auth';
import {
	dutySchedules,
	lessonSchedules,
	scheduleSlots,
} from '#lib/db/schema/schedules';
import type { LessonSchedule, ScheduleSlot } from '#lib/db/types';
import { AppError } from '#lib/utils/errors';
import {
	validateDutyEntries,
	validateLessonMappings,
	validateScheduleSlots,
} from '#lib/utils/schedules';
import type {
	DayOfWeek,
	ReplaceDutyInput,
	ReplaceLessonsInput,
	ReplaceSlotsInput,
	ScheduleDayQuery,
} from './model';

export const Schedules = {
	/**
	 * Lists daily bell/time slot templates ordered by day of week and `sortOrder`.
	 * @param query Optional day filter.
	 */
	async listSlots(query: ScheduleDayQuery) {
		const cacheKey = `slots:${query.day ?? 'all'}`;
		const cached = schedulesCache.get(cacheKey) as ScheduleSlot[] | undefined;
		if (cached) {
			return cached;
		}

		const rows = query.day
			? await db
					.select()
					.from(scheduleSlots)
					.where(eq(scheduleSlots.day, query.day))
			: await db.select().from(scheduleSlots);

		const sorted = rows.sort(
			(a, b) =>
				DAY_ORDER[a.day] - DAY_ORDER[b.day] || a.sortOrder - b.sortOrder,
		);
		schedulesCache.set(cacheKey, sorted);
		return sorted;
	},

	/**
	 * Replaces daily bell/time slot templates for a single day or the entire week.
	 * Does not block on existing lessons referencing older periods so admins can replace slots before lessons.
	 * @param userId Authenticated editor UUID.
	 * @param input Optional `day` scope and replacement slot template items.
	 */
	async replaceSlots(userId: string, input: ReplaceSlotsInput) {
		const validationError = validateScheduleSlots(input.items, input.day);
		if (validationError) {
			throw new AppError('BAD_REQUEST', validationError);
		}

		const now = new Date();
		const rows = await db.transaction(async (tx) => {
			if (input.day) {
				await tx.delete(scheduleSlots).where(eq(scheduleSlots.day, input.day));
			} else {
				await tx.delete(scheduleSlots);
			}

			if (input.items.length === 0) {
				return [];
			}

			return tx
				.insert(scheduleSlots)
				.values(
					input.items.map((item) => ({
						day: item.day,
						slotType: item.slotType,
						periodNumber:
							item.slotType === 'lesson' ? (item.periodNumber ?? null) : null,
						label: item.label.trim(),
						startTime: item.startTime,
						endTime: item.endTime,
						note: item.note?.trim() || null,
						sortOrder: item.sortOrder,
						updatedBy: userId,
						updatedAt: now,
					})),
				)
				.returning();
		});

		schedulesCache.clear();
		return rows.sort(
			(a, b) =>
				DAY_ORDER[a.day] - DAY_ORDER[b.day] || a.sortOrder - b.sortOrder,
		);
	},

	/**
	 * Lists weekly lesson schedules joined with their matching `schedule_slots`.
	 * @param query Optional day filter.
	 */
	async listLessons(query: ScheduleDayQuery) {
		const cacheKey = `lessons:${query.day ?? 'all'}`;
		const cached = schedulesCache.get(cacheKey) as
			| ReturnType<typeof this.joinLessonsWithSlots>
			| undefined;
		if (cached) {
			return cached;
		}

		const [lessonRows, slotRows] = await Promise.all([
			db.query.lessonSchedules.findMany({
				...(query.day ? { where: { day: query.day } } : {}),
				with: {
					teacher: {
						columns: {
							id: true,
							username: true,
							displayName: true,
							avatarUrl: true,
						},
					},
				},
			}),
			query.day
				? db
						.select()
						.from(scheduleSlots)
						.where(eq(scheduleSlots.day, query.day))
				: db.select().from(scheduleSlots),
		]);

		const joined = this.joinLessonsWithSlots(lessonRows, slotRows);
		schedulesCache.set(cacheKey, joined);
		return joined;
	},

	/**
	 * Lists weekly lesson schedules joined with slots plus summary metadata.
	 * @param query Optional day filter.
	 */
	async listLessonsWithMeta(query: ScheduleDayQuery) {
		const items = await this.listLessons(query);
		const subjects = new Set<string>();
		let startTime: string | null = null;
		let endTime: string | null = null;

		for (const item of items) {
			subjects.add(item.subject.trim().toLowerCase());
			if (
				item.startTime &&
				(startTime === null || item.startTime < startTime)
			) {
				startTime = item.startTime;
			}
			if (item.endTime && (endTime === null || item.endTime > endTime)) {
				endTime = item.endTime;
			}
		}

		return {
			items,
			meta: {
				subjectCount: subjects.size,
				startTime,
				endTime,
			},
		};
	},

	/**
	 * Replaces lesson-to-period mappings for a single day or the entire week.
	 * Validates non-overlapping period ranges against existing `'lesson'` slots.
	 * @param userId Authenticated editor UUID.
	 * @param input Optional `day` scope and replacement lesson mappings.
	 */
	async replaceLessons(userId: string, input: ReplaceLessonsInput) {
		const slotRows = input.day
			? await db
					.select()
					.from(scheduleSlots)
					.where(eq(scheduleSlots.day, input.day))
			: await db.select().from(scheduleSlots);

		const lessonPeriodsByDay = new Map<DayOfWeek, Set<number>>();
		for (const slot of slotRows) {
			if (slot.slotType === 'lesson' && slot.periodNumber !== null) {
				const set = lessonPeriodsByDay.get(slot.day) ?? new Set<number>();
				set.add(slot.periodNumber);
				lessonPeriodsByDay.set(slot.day, set);
			}
		}

		const validationError = validateLessonMappings(
			input.items,
			lessonPeriodsByDay,
			input.day,
		);
		if (validationError) {
			throw new AppError('BAD_REQUEST', validationError);
		}

		const uniqueTeacherIds = [
			...new Set(
				input.items
					.map((item) => item.teacherId)
					.filter((id): id is string => Boolean(id)),
			),
		];
		if (uniqueTeacherIds.length > 0) {
			const existingTeachers = await db
				.select({ id: users.id })
				.from(users)
				.where(
					and(inArray(users.id, uniqueTeacherIds), isNull(users.deletedAt)),
				);
			const existingIds = new Set(existingTeachers.map((row) => row.id));
			const missingIds = uniqueTeacherIds.filter((id) => !existingIds.has(id));
			if (missingIds.length > 0) {
				throw new AppError(
					'BAD_REQUEST',
					`Unknown or inactive teacher(s): ${missingIds.join(', ')}.`,
				);
			}
		}

		const now = new Date();
		const inserted = await db.transaction(async (tx) => {
			if (input.day) {
				await tx
					.delete(lessonSchedules)
					.where(eq(lessonSchedules.day, input.day));
			} else {
				await tx.delete(lessonSchedules);
			}

			if (input.items.length > 0) {
				await tx.insert(lessonSchedules).values(
					input.items.map((item) => ({
						day: item.day,
						startPeriod: item.startPeriod,
						endPeriod: item.endPeriod,
						subject: item.subject.trim(),
						color: item.color?.trim() || null,
						teacherId: item.teacherId ?? null,
						room: item.room?.trim() || null,
						updatedBy: userId,
						updatedAt: now,
					})),
				);
			}

			return tx.query.lessonSchedules.findMany({
				...(input.day ? { where: { day: input.day } } : {}),
				with: {
					teacher: {
						columns: {
							id: true,
							username: true,
							displayName: true,
							avatarUrl: true,
						},
					},
				},
			});
		});

		schedulesCache.clear();
		return this.joinLessonsWithSlots(inserted, slotRows);
	},

	/**
	 * Lists weekly class duty assignments (_Jadwal Piket_) with student summaries.
	 * @param query Optional day filter.
	 */
	async listDuty(query: ScheduleDayQuery) {
		const cacheKey = `duty:${query.day ?? 'all'}`;
		const cached = schedulesCache.get(cacheKey) as
			| {
					id: string;
					day: DayOfWeek;
					userId: string;
					user: {
						id: string;
						username: string;
						displayName: string;
						avatarUrl: string | null;
					} | null;
					notes: string | null;
					updatedBy: string | null;
					createdAt: Date;
			  }[]
			| undefined;
		if (cached) {
			return cached;
		}

		const rows = await db.query.dutySchedules.findMany({
			...(query.day ? { where: { day: query.day } } : {}),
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
		});

		const sorted = rows
			.map((row) => ({
				id: row.id,
				day: row.day,
				userId: row.userId,
				user: row.user,
				notes: row.notes,
				updatedBy: row.updatedBy,
				createdAt: row.createdAt,
			}))
			.sort(
				(a, b) =>
					DAY_ORDER[a.day] - DAY_ORDER[b.day] ||
					(a.user?.displayName ?? '').localeCompare(b.user?.displayName ?? ''),
			);
		schedulesCache.set(cacheKey, sorted);
		return sorted;
	},

	/**
	 * Replaces duty roster entries for a single day or the entire week after verifying active users.
	 * @param userId Authenticated editor UUID.
	 * @param input Optional `day` scope and replacement duty rows.
	 */
	async replaceDuty(userId: string, input: ReplaceDutyInput) {
		const validationError = validateDutyEntries(input.items, input.day);
		if (validationError) {
			throw new AppError('BAD_REQUEST', validationError);
		}

		const uniqueUserIds = [...new Set(input.items.map((item) => item.userId))];
		if (uniqueUserIds.length > 0) {
			const existingUsers = await db
				.select({ id: users.id })
				.from(users)
				.where(and(inArray(users.id, uniqueUserIds), isNull(users.deletedAt)));
			const existingIds = new Set(existingUsers.map((row) => row.id));
			const missingIds = uniqueUserIds.filter((id) => !existingIds.has(id));
			if (missingIds.length > 0) {
				throw new AppError(
					'BAD_REQUEST',
					`Unknown or inactive user(s): ${missingIds.join(', ')}.`,
				);
			}
		}

		const rows = await db.transaction(async (tx) => {
			if (input.day) {
				await tx.delete(dutySchedules).where(eq(dutySchedules.day, input.day));
			} else {
				await tx.delete(dutySchedules);
			}

			if (input.items.length > 0) {
				await tx.insert(dutySchedules).values(
					input.items.map((item) => ({
						day: item.day,
						userId: item.userId,
						notes: item.notes?.trim() || null,
						updatedBy: userId,
					})),
				);
			}

			return tx.query.dutySchedules.findMany({
				...(input.day ? { where: { day: input.day } } : {}),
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
			});
		});

		schedulesCache.clear();
		return rows
			.map((row) => ({
				id: row.id,
				day: row.day,
				userId: row.userId,
				user: row.user,
				notes: row.notes,
				updatedBy: row.updatedBy,
				createdAt: row.createdAt,
			}))
			.sort(
				(a, b) =>
					DAY_ORDER[a.day] - DAY_ORDER[b.day] ||
					(a.user?.displayName ?? '').localeCompare(b.user?.displayName ?? ''),
			);
	},

	/**
	 * Attaches matching `'lesson'` slots and resolved `startTime`/`endTime` bounds to lesson rows.
	 * @param lessonRows Raw `lesson_schedules` rows.
	 * @param slotRows Relevant `schedule_slots` rows.
	 */
	joinLessonsWithSlots(
		lessonRows: Array<
			LessonSchedule & {
				teacher: {
					id: string;
					username: string;
					displayName: string;
					avatarUrl: string | null;
				} | null;
			}
		>,
		slotRows: ScheduleSlot[],
	) {
		const slotsByDay = new Map<DayOfWeek, ScheduleSlot[]>();
		for (const slot of slotRows) {
			if (slot.slotType !== 'lesson' || slot.periodNumber === null) {
				continue;
			}
			const list = slotsByDay.get(slot.day) ?? [];
			list.push(slot);
			slotsByDay.set(slot.day, list);
		}

		for (const list of slotsByDay.values()) {
			list.sort((a, b) => a.sortOrder - b.sortOrder);
		}

		return lessonRows
			.map((lesson) => {
				const daySlots = slotsByDay.get(lesson.day) ?? [];
				const matched = daySlots.filter(
					(slot) =>
						slot.periodNumber !== null &&
						slot.periodNumber >= lesson.startPeriod &&
						slot.periodNumber <= lesson.endPeriod,
				);
				const first = matched.find(
					(slot) => slot.periodNumber === lesson.startPeriod,
				);
				const last = matched.find(
					(slot) => slot.periodNumber === lesson.endPeriod,
				);

				return {
					id: lesson.id,
					day: lesson.day,
					startPeriod: lesson.startPeriod,
					endPeriod: lesson.endPeriod,
					subject: lesson.subject,
					color: lesson.color,
					teacherId: lesson.teacherId,
					teacher: lesson.teacher,
					room: lesson.room,
					startTime: first?.startTime ?? null,
					endTime: last?.endTime ?? null,
					slots: matched.map((slot) => ({
						id: slot.id,
						slotType: slot.slotType,
						periodNumber: slot.periodNumber,
						label: slot.label,
						startTime: slot.startTime,
						endTime: slot.endTime,
						note: slot.note,
						sortOrder: slot.sortOrder,
					})),
					updatedBy: lesson.updatedBy,
					updatedAt: lesson.updatedAt,
				};
			})
			.sort(
				(a, b) =>
					DAY_ORDER[a.day] - DAY_ORDER[b.day] || a.startPeriod - b.startPeriod,
			);
	},
};
