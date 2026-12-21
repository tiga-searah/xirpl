import { t, type UnwrapSchema } from 'elysia';
import { checkinSelectSchema } from '../../lib/db/types';
import { GamificationModel } from '../gamification/model';

export const CheckinsModel = {
	userTargetParams: t.Object({
		id: t.String({
			minLength: 1,
			description: 'Target user UUID, username, or "me".',
		}),
	}),
	rfidBody: t.Object({
		rfidUid: t.String({
			minLength: 1,
			description: 'RFID card UID registered to an active user.',
		}),
	}),
	historyQuery: t.Object({
		page: t.Optional(t.Numeric({ minimum: 1 })),
		limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
		month: t.Optional(
			t.String({
				pattern: '^\\d{4}-\\d{2}$',
				description: 'Optional month filter in YYYY-MM format.',
			}),
		),
	}),
	todayResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			date: t.String(),
			mode: t.Union([t.Literal('attendance'), t.Literal('early_wake')]),
			label: t.String(),
			isHoliday: t.Boolean(),
			holidayName: t.Nullable(t.String()),
			isOpen: t.Boolean(),
			opensAt: t.String(),
			lateAfter: t.String(),
			checkin: t.Nullable(checkinSelectSchema),
			streakAlert: t.Object({
				kind: t.Union([
					t.Literal('none'),
					t.Literal('frozen'),
					t.Literal('lost'),
				]),
				previousStreak: t.Number(),
				freezesUsed: t.Number(),
				freezesRemaining: t.Number(),
			}),
		}),
	}),
	checkinResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			checkin: checkinSelectSchema,
			streakCount: t.Number(),
			streakFreezes: t.Number(),
			xp: t.Number(),
		}),
		gamification: t.Optional(GamificationModel.payloadSchema),
	}),
	summaryQuery: t.Object({
		month: t.Optional(
			t.String({
				pattern: '^\\d{4}-\\d{2}$',
				description: 'Optional month filter in YYYY-MM format.',
			}),
		),
	}),
	userSummaryResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			month: t.Nullable(t.String()),
			streakCount: t.Integer(),
			streakFreezes: t.Integer(),
			xp: t.Integer(),
			total: t.Integer(),
			onTime: t.Integer(),
			late: t.Integer(),
			freezeUsed: t.Integer(),
			attendanceRate: t.Number(),
		}),
	}),
	classSummaryResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			month: t.String(),
			totalStudents: t.Integer(),
			totalCheckins: t.Integer(),
			onTimeCount: t.Integer(),
			lateCount: t.Integer(),
			freezeUsedCount: t.Integer(),
			byDate: t.Array(
				t.Object({
					date: t.String(),
					total: t.Integer(),
					onTime: t.Integer(),
					late: t.Integer(),
					freezeUsed: t.Integer(),
				}),
			),
		}),
	}),
	historyResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			streakCount: t.Number(),
			streakFreezes: t.Number(),
			streakUpdatedAt: t.Nullable(t.Date()),
			xp: t.Number(),
			items: t.Array(checkinSelectSchema),
		}),
		meta: t.Object({
			page: t.Number(),
			limit: t.Number(),
			total: t.Number(),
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

export type CheckinHistoryQuery = UnwrapSchema<
	typeof CheckinsModel.historyQuery
>;
