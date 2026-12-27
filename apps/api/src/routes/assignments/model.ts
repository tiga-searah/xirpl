import { t, type UnwrapSchema } from 'elysia';
import { GamificationModel } from '#/routes/gamification/model';

const enums = {
	attachmentType: t.UnionEnum(['link', 'file', 'drive', 'youtube', 'form']),
	source: t.UnionEnum(['internal', 'classroom']),
	submissionStatus: t.UnionEnum(['pending', 'done']),
	syncStatus: t.UnionEnum([
		'synced',
		'skipped',
		'skipped_cooldown',
		'skipped_no_oauth',
		'failed',
	]),
};

export const AssignmentsModel = {
	enums,
	idParams: t.Object({
		id: t.String({ format: 'uuid' }),
	}),
	userTargetParams: t.Object({
		id: t.String({
			minLength: 1,
			description: 'Target user UUID, username, or "me".',
		}),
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
		topic: t.Optional(t.Nullable(t.String({ maxLength: 100 }))),
		maxPoints: t.Optional(t.Nullable(t.Integer({ minimum: 0, maximum: 1000 }))),
		recipientUserIds: t.Optional(t.Array(t.String({ format: 'uuid' }))),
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
		topic: t.Optional(t.Nullable(t.String({ maxLength: 100 }))),
		maxPoints: t.Optional(t.Nullable(t.Integer({ minimum: 0, maximum: 1000 }))),
		recipientUserIds: t.Optional(t.Array(t.String({ format: 'uuid' }))),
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
					topic: t.Nullable(t.String()),
					maxPoints: t.Nullable(t.Integer()),
					recipientUserIds: t.Array(t.String({ format: 'uuid' })),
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
			topic: t.Nullable(t.String()),
			maxPoints: t.Nullable(t.Integer()),
			recipientUserIds: t.Array(t.String({ format: 'uuid' })),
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
	userSummaryResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			total: t.Integer(),
			done: t.Integer(),
			pending: t.Integer(),
			overdue: t.Integer(),
			completionRate: t.Number(),
		}),
	}),
	classSummaryResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			totalAssignments: t.Integer(),
			activeStudents: t.Integer(),
			overallCompletionRate: t.Number(),
			byAssignment: t.Array(
				t.Object({
					id: t.String({ format: 'uuid' }),
					title: t.String(),
					source: enums.source,
					deadline: t.Nullable(t.Date()),
					doneCount: t.Integer(),
					pendingCount: t.Integer(),
					completionRate: t.Number(),
				}),
			),
		}),
	}),
	rosterResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			assignmentId: t.String({ format: 'uuid' }),
			title: t.String(),
			deadline: t.Nullable(t.Date()),
			totalStudents: t.Integer(),
			doneCount: t.Integer(),
			students: t.Array(
				t.Object({
					user: t.Object({
						id: t.String({ format: 'uuid' }),
						username: t.String(),
						displayName: t.String(),
						nis: t.Nullable(t.String()),
						avatarUrl: t.Nullable(t.String()),
					}),
					status: enums.submissionStatus,
					completedAt: t.Nullable(t.Date()),
					xpEarned: t.Integer(),
				}),
			),
		}),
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
