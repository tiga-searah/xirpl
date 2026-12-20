import { t, type UnwrapSchema } from 'elysia';

const attachmentSchema = t.Object({
	title: t.String({ minLength: 1, maxLength: 300 }),
	url: t.String({ format: 'uri', maxLength: 2000 }),
	type: t.Optional(
		t.Union([
			t.Literal('link'),
			t.Literal('file'),
			t.Literal('drive'),
			t.Literal('youtube'),
			t.Literal('form'),
		]),
	),
});

const mySubmissionSchema = t.Object({
	status: t.Union([t.Literal('pending'), t.Literal('done')]),
	completedAt: t.Nullable(t.Date()),
	xpEarned: t.Number(),
});

const assignmentItemSchema = t.Object({
	id: t.String({ format: 'uuid' }),
	title: t.String(),
	description: t.Nullable(t.String()),
	deadline: t.Nullable(t.Date()),
	source: t.Union([t.Literal('internal'), t.Literal('classroom')]),
	classroomCourseId: t.Nullable(t.String()),
	classroomItemId: t.Nullable(t.String()),
	classroomUrl: t.Nullable(t.String()),
	attachments: t.Array(attachmentSchema),
	createdBy: t.Nullable(t.String({ format: 'uuid' })),
	createdAt: t.Date(),
	updatedAt: t.Date(),
	mySubmission: t.Nullable(mySubmissionSchema),
});

const externalClassroomItemSchema = t.Object({
	classroomCourseId: t.String(),
	courseName: t.String(),
	classroomItemId: t.String(),
	classroomUrl: t.String(),
	title: t.String(),
	description: t.Nullable(t.String()),
	deadline: t.Nullable(t.Date()),
	attachments: t.Array(attachmentSchema),
	myStatus: t.Union([t.Literal('pending'), t.Literal('done')]),
	completedAt: t.Nullable(t.Date()),
});

const syncSummarySchema = t.Object({
	status: t.Union([
		t.Literal('synced'),
		t.Literal('skipped_cooldown'),
		t.Literal('skipped_no_oauth'),
		t.Literal('failed'),
	]),
	syncedAt: t.Nullable(t.Date()),
	retryAfterSeconds: t.Number(),
	updatedStatuses: t.Number(),
	externalCount: t.Number(),
	message: t.Nullable(t.String()),
});

export const AssignmentsModel = {
	idParams: t.Object({
		id: t.String({ format: 'uuid' }),
	}),
	listQuery: t.Object({
		page: t.Optional(t.Numeric({ minimum: 1 })),
		limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
		source: t.Optional(
			t.Union([t.Literal('internal'), t.Literal('classroom')]),
		),
		status: t.Optional(t.Union([t.Literal('pending'), t.Literal('done')])),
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
		source: t.Optional(
			t.Union([t.Literal('internal'), t.Literal('classroom')]),
		),
		classroomCourseId: t.Optional(t.Nullable(t.String({ minLength: 1 }))),
		classroomItemId: t.Optional(t.Nullable(t.String({ minLength: 1 }))),
		classroomUrl: t.Optional(
			t.Nullable(t.String({ format: 'uri', maxLength: 2000 })),
		),
		attachments: t.Optional(t.Array(attachmentSchema)),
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
		attachments: t.Optional(t.Array(attachmentSchema)),
	}),
	listResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			items: t.Array(assignmentItemSchema),
			externalClassroom: t.Array(externalClassroomItemSchema),
			sync: syncSummarySchema,
		}),
		meta: t.Object({
			page: t.Number(),
			limit: t.Number(),
			total: t.Number(),
		}),
	}),
	itemResponse: t.Object({
		success: t.Literal(true),
		data: assignmentItemSchema,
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
			status: t.Union([t.Literal('pending'), t.Literal('done')]),
			completedAt: t.Nullable(t.Date()),
			xpEarned: t.Number(),
			xp: t.Number(),
		}),
	}),
	syncResponse: t.Object({
		success: t.Literal(true),
		data: syncSummarySchema,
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
	typeof externalClassroomItemSchema
>;
export type ClassroomSyncSummary = UnwrapSchema<typeof syncSummarySchema>;
