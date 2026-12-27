import { t, type UnwrapSchema } from 'elysia';

const enums = {
	dayOfWeek: t.UnionEnum([
		'monday',
		'tuesday',
		'wednesday',
		'thursday',
		'friday',
		'saturday',
		'sunday',
	]),
	slotType: t.UnionEnum(['lesson', 'break', 'activity']),
};

export const SchedulesModel = {
	enums,
	dayQuery: t.Object({
		day: t.Optional(enums.dayOfWeek),
	}),
	replaceSlotsBody: t.Object({
		day: t.Optional(enums.dayOfWeek),
		items: t.Array(
			t.Object({
				day: enums.dayOfWeek,
				slotType: enums.slotType,
				periodNumber: t.Optional(t.Nullable(t.Integer({ minimum: 0 }))),
				label: t.String({ minLength: 1, maxLength: 50 }),
				startTime: t.String({
					pattern: '^([01]\\d|2[0-3]):[0-5]\\d$',
					description: 'Start time in 24-hour HH:mm (WIB).',
				}),
				endTime: t.String({
					pattern: '^([01]\\d|2[0-3]):[0-5]\\d$',
					description: 'End time in 24-hour HH:mm (WIB).',
				}),
				note: t.Optional(t.Nullable(t.String({ maxLength: 200 }))),
				sortOrder: t.Integer({ minimum: 0 }),
			}),
		),
	}),
	replaceLessonsBody: t.Object({
		day: t.Optional(enums.dayOfWeek),
		items: t.Array(
			t.Object({
				day: enums.dayOfWeek,
				startPeriod: t.Integer({ minimum: 0 }),
				endPeriod: t.Integer({ minimum: 0 }),
				subject: t.String({ minLength: 1, maxLength: 150 }),
				color: t.Optional(t.Nullable(t.String({ maxLength: 32 }))),
				teacherId: t.Optional(t.Nullable(t.String({ format: 'uuid' }))),
				room: t.Optional(t.Nullable(t.String({ maxLength: 100 }))),
			}),
		),
	}),
	replaceDutyBody: t.Object({
		day: t.Optional(enums.dayOfWeek),
		items: t.Array(
			t.Object({
				day: enums.dayOfWeek,
				userId: t.String({ format: 'uuid' }),
				notes: t.Optional(t.Nullable(t.String({ maxLength: 200 }))),
			}),
		),
	}),
	slotsResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(
			t.Object({
				id: t.String({ format: 'uuid' }),
				day: enums.dayOfWeek,
				slotType: enums.slotType,
				periodNumber: t.Nullable(t.Integer()),
				label: t.String(),
				startTime: t.String(),
				endTime: t.String(),
				note: t.Nullable(t.String()),
				sortOrder: t.Integer(),
				updatedBy: t.Nullable(t.String({ format: 'uuid' })),
				updatedAt: t.Date(),
			}),
		),
	}),
	lessonsResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(
			t.Object({
				id: t.String({ format: 'uuid' }),
				day: enums.dayOfWeek,
				startPeriod: t.Integer(),
				endPeriod: t.Integer(),
				subject: t.String(),
				color: t.Nullable(t.String()),
				teacherId: t.Nullable(t.String({ format: 'uuid' })),
				teacher: t.Nullable(
					t.Object({
						id: t.String({ format: 'uuid' }),
						username: t.String(),
						displayName: t.String(),
						avatarUrl: t.Nullable(t.String()),
					}),
				),
				room: t.Nullable(t.String()),
				startTime: t.Nullable(t.String()),
				endTime: t.Nullable(t.String()),
				slots: t.Array(
					t.Object({
						id: t.String({ format: 'uuid' }),
						slotType: enums.slotType,
						periodNumber: t.Nullable(t.Integer()),
						label: t.String(),
						startTime: t.String(),
						endTime: t.String(),
						note: t.Nullable(t.String()),
						sortOrder: t.Integer(),
					}),
				),
				updatedBy: t.Nullable(t.String({ format: 'uuid' })),
				updatedAt: t.Date(),
			}),
		),
		meta: t.Optional(
			t.Object({
				subjectCount: t.Integer(),
				startTime: t.Nullable(t.String()),
				endTime: t.Nullable(t.String()),
			}),
		),
	}),
	dutyResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(
			t.Object({
				id: t.String({ format: 'uuid' }),
				day: enums.dayOfWeek,
				userId: t.String({ format: 'uuid' }),
				user: t.Nullable(
					t.Object({
						id: t.String({ format: 'uuid' }),
						username: t.String(),
						displayName: t.String(),
						avatarUrl: t.Nullable(t.String()),
					}),
				),
				notes: t.Nullable(t.String()),
				updatedBy: t.Nullable(t.String({ format: 'uuid' })),
				createdAt: t.Date(),
			}),
		),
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

export type DayOfWeek = UnwrapSchema<typeof SchedulesModel.enums.dayOfWeek>;
export type ScheduleDayQuery = UnwrapSchema<typeof SchedulesModel.dayQuery>;
export type ReplaceSlotsInput = UnwrapSchema<
	typeof SchedulesModel.replaceSlotsBody
>;
export type ReplaceLessonsInput = UnwrapSchema<
	typeof SchedulesModel.replaceLessonsBody
>;
export type ReplaceDutyInput = UnwrapSchema<
	typeof SchedulesModel.replaceDutyBody
>;
