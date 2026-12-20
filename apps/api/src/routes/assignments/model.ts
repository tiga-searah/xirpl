import { t, type UnwrapSchema } from 'elysia';
import { GamificationModel } from '../gamification/model';

const enums = {
	attachmentType: t.Union([
		t.Literal('link'),
		t.Literal('file'),
		t.Literal('drive'),
		t.Literal('youtube'),
		t.Literal('form'),
	]),
	source: t.Union([t.Literal('internal'), t.Literal('classroom')]),
	submissionStatus: t.Union([t.Literal('pending'), t.Literal('done')]),
	syncStatus: t.Union([
		t.Literal('synced'),
		t.Literal('skipped_cooldown'),
		t.Literal('skipped_no_oauth'),
		t.Literal('failed'),
	]),
};

export const AssignmentsModel = {
	enums,
	idParams: t.Object({
		id: t.String({ format: 'uuid' }),
	}),
	listQuery: t.Object({
		page: t.Optional(t.Numeric({ minimum: 1 })),
		limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
		source: t.Optional(enums.source),
		status: t.Optional(enums.submissionStatus),
	}),
	createBody: t.Object({
		title: t.String({ minLength: 1, maxLength: 200 }),
		description: t.Optional(t.Nullable(t.String({ maxLength: 10_000 }))),
		deadline: t.Optional(
			t.Nullable(
				t.String({
					description: 'Optional ISO-8601 deadline timestamp.',
				}),
			),
		),
		source: t.Optional(enums.source),
		classroomCourseId: t.Optional(t.Nullable(t.String({ minLength: 1 }))),
		classroomItemId: t.Optional(t.Nullable(t.String({ minLength: 1 }))),
		classroomUrl: t.Optional(
			t.Nullable(t.String({ format: 'uri', maxLength: 2000 })),
		),
		attachments: t.Optional(
			t.Array(
				t.Object({
					title: t.String({ minLength: 1, maxLength: 300 }),
					url: t.String({ format: 'uri', maxLength: 2000 }),
					type: t.Optional(enums.attachmentType),
				}),
			),
		),
	}),
	updateBody: t.Object({
		title: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
		description: t.Optional(t.Nullable(t.String({ maxLength: 10_000 }))),
		deadline: t.Optional(
			t.Nullable(
				t.String({
					description: 'Optional ISO-8601 deadline timestamp.',
				}),
			),
		),
		classroomUrl: t.Optional(
			t.Nullable(t.String({ format: 'uri', maxLength: 2000 })),
		),
		attachments: t.Optional(
			t.Array(
				t.Object({
					title: t.String({ minLength: 1, maxLength: 300 }),
					url: t.String({ format: 'uri', maxLength: 2000 }),
					type: t.Optional(enums.attachmentType),
				}),
			),
		),
	}),
	listResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			items: t.Array(
				t.Object({
					id: t.String({ format: 'uuid' }),
					title: t.String(),
					description: t.Nullable(t.String()),
					deadline: t.Nullable(t.Date()),
					source: enums.source,
					classroomCourseId: t.Nullable(t.String()),
					classroomItemId: t.Nullable(t.String()),
					classroomUrl: t.Nullable(t.String()),
					attachments: t.Array(
						t.Object({
							title: t.String({ minLength: 1, maxLength: 300 }),
							url: t.String({ format: 'uri', maxLength: 2000 }),
							type: t.Optional(enums.attachmentType),
						}),
					),
					createdBy: t.Nullable(t.String({ format: 'uuid' })),
					createdAt: t.Date(),
					updatedAt: t.Date(),
					mySubmission: t.Nullable(
						t.Object({
							status: enums.submissionStatus,
							completedAt: t.Nullable(t.Date()),
							xpEarned: t.Number(),
						}),
					),
				}),
			),
			externalClassroom: t.Array(
				t.Object({
					classroomCourseId: t.String(),
					courseName: t.String(),
					classroomItemId: t.String(),
					classroomUrl: t.String(),
					title: t.String(),
					description: t.Nullable(t.String()),
					deadline: t.Nullable(t.Date()),
					attachments: t.Array(
						t.Object({
							title: t.String({ minLength: 1, maxLength: 300 }),
							url: t.String({ format: 'uri', maxLength: 2000 }),
							type: t.Optional(enums.attachmentType),
						}),
					),
					myStatus: enums.submissionStatus,
					completedAt: t.Nullable(t.Date()),
				}),
			),
			sync: t.Object({
				status: enums.syncStatus,
				syncedAt: t.Nullable(t.Date()),
				retryAfterSeconds: t.Number(),
				updatedStatuses: t.Number(),
				externalCount: t.Number(),
				message: t.Nullable(t.String()),
			}),
		}),
		meta: t.Object({
			page: t.Number(),
			limit: t.Number(),
			total: t.Number(),
		}),
	}),
	itemResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			title: t.String(),
			description: t.Nullable(t.String()),
			deadline: t.Nullable(t.Date()),
			source: enums.source,
			classroomCourseId: t.Nullable(t.String()),
			classroomItemId: t.Nullable(t.String()),
			classroomUrl: t.Nullable(t.String()),
			attachments: t.Array(
				t.Object({
					title: t.String({ minLength: 1, maxLength: 300 }),
					url: t.String({ format: 'uri', maxLength: 2000 }),
					type: t.Optional(enums.attachmentType),
				}),
			),
			createdBy: t.Nullable(t.String({ format: 'uuid' })),
			createdAt: t.Date(),
			updatedAt: t.Date(),
			mySubmission: t.Nullable(
				t.Object({
					status: enums.submissionStatus,
					completedAt: t.Nullable(t.Date()),
					xpEarned: t.Number(),
				}),
			),
		}),
	}),
	deleteResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			deleted: t.Literal(true),
		}),
	}),
	submissionResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			assignmentId: t.String({ format: 'uuid' }),
			status: enums.submissionStatus,
			completedAt: t.Nullable(t.Date()),
			xpEarned: t.Number(),
			xp: t.Number(),
		}),
		gamification: t.Optional(GamificationModel.payloadSchema),
	}),
	syncResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			status: enums.syncStatus,
			syncedAt: t.Nullable(t.Date()),
			retryAfterSeconds: t.Number(),
			updatedStatuses: t.Number(),
			externalCount: t.Number(),
			message: t.Nullable(t.String()),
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

export type ListAssignmentsQuery = UnwrapSchema<
	typeof AssignmentsModel.listQuery
>;
export type CreateAssignmentInput = UnwrapSchema<
	typeof AssignmentsModel.createBody
>;
export type UpdateAssignmentInput = UnwrapSchema<
	typeof AssignmentsModel.updateBody
>;
export type ExternalClassroomItem = UnwrapSchema<
	typeof AssignmentsModel.listResponse
>['data']['externalClassroom'][number];
export type ClassroomSyncSummary = UnwrapSchema<
	typeof AssignmentsModel.syncResponse
>['data'];
