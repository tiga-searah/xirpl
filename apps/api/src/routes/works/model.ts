import { t, type UnwrapSchema } from 'elysia';
import { GamificationModel } from '#/routes/gamification/model';

const enums = {
	workType: t.UnionEnum(['assignment', 'question', 'material']),
	attachmentType: t.UnionEnum(['link', 'file', 'drive', 'youtube', 'form']),
	submissionStatus: t.UnionEnum(['pending', 'done']),
	classroomFeedStatus: t.UnionEnum([
		'ok',
		'no_oauth',
		'not_connected',
		'not_enrolled',
		'forbidden',
		'failed',
	]),
	classroomViewMode: t.UnionEnum(['student', 'teacher']),
};

export const WorksModel = {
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
		type: t.Optional(enums.workType),
		status: t.Optional(enums.submissionStatus),
	}),
	createBody: t.Object({
		type: t.Optional(enums.workType),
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
		type: t.Optional(enums.workType),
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
	classroomItemParams: t.Object({
		id: t.String({ minLength: 1, maxLength: 512 }),
	}),
	classroomQuery: t.Object({
		refresh: t.Optional(t.BooleanString()),
	}),
	linkPreviewQuery: t.Object({
		url: t.String({ format: 'uri', maxLength: 2000 }),
	}),
	linkPreviewResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			imageUrl: t.Nullable(t.String()),
			faviconUrl: t.Nullable(t.String()),
		}),
	}),
	listResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			items: t.Array(
				t.Object({
					id: t.String({ format: 'uuid' }),
					type: enums.workType,
					title: t.String(),
					description: t.Nullable(t.String()),
					topic: t.Nullable(t.String()),
					maxPoints: t.Nullable(t.Integer()),
					recipientUserIds: t.Array(t.String({ format: 'uuid' })),
					deadline: t.Nullable(t.Date()),
					attachments: t.Array(
						t.Object({
							title: t.String({ minLength: 1, maxLength: 300 }),
							url: t.String({ format: 'uri', maxLength: 2000 }),
							type: t.Optional(enums.attachmentType),
							thumbnailUrl: t.Optional(
								t.String({ format: 'uri', maxLength: 2000 }),
							),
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
		}),
		meta: t.Object({
			page: t.Number(),
			limit: t.Number(),
			total: t.Number(),
		}),
	}),
	classroomResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			items: t.Array(
				t.Object({
					classroomCourseId: t.String(),
					courseName: t.String(),
					classroomItemId: t.String(),
					classroomUrl: t.String(),
					type: enums.workType,
					topicName: t.Nullable(t.String()),
					title: t.String(),
					description: t.Nullable(t.String()),
					maxPoints: t.Nullable(t.Number()),
					grade: t.Nullable(t.Number()),
					postedAt: t.Nullable(t.Date()),
					deadline: t.Nullable(t.Date()),
					attachments: t.Array(
						t.Object({
							title: t.String({ minLength: 1, maxLength: 300 }),
							url: t.String({ format: 'uri', maxLength: 2000 }),
							type: t.Optional(enums.attachmentType),
							thumbnailUrl: t.Optional(
								t.String({ format: 'uri', maxLength: 2000 }),
							),
						}),
					),
					myAttachments: t.Array(
						t.Object({
							title: t.String({ minLength: 1, maxLength: 300 }),
							url: t.String({ format: 'uri', maxLength: 2000 }),
							type: t.Optional(enums.attachmentType),
							thumbnailUrl: t.Optional(
								t.String({ format: 'uri', maxLength: 2000 }),
							),
						}),
					),
					viewMode: enums.classroomViewMode,
					myStatus: t.Nullable(enums.submissionStatus),
					isLate: t.Boolean(),
					completedAt: t.Nullable(t.Date()),
					xpEarned: t.Number(),
					completion: t.Nullable(
						t.Object({
							doneCount: t.Integer(),
							totalCount: t.Integer(),
						}),
					),
				}),
			),
			status: enums.classroomFeedStatus,
			syncedAt: t.Nullable(t.Date()),
			message: t.Nullable(t.String()),
			joinUrl: t.Nullable(t.String()),
		}),
	}),
	classroomItemResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			classroomCourseId: t.String(),
			courseName: t.String(),
			classroomItemId: t.String(),
			classroomUrl: t.String(),
			type: enums.workType,
			topicName: t.Nullable(t.String()),
			title: t.String(),
			description: t.Nullable(t.String()),
			maxPoints: t.Nullable(t.Number()),
			grade: t.Nullable(t.Number()),
			postedAt: t.Nullable(t.Date()),
			deadline: t.Nullable(t.Date()),
			attachments: t.Array(
				t.Object({
					title: t.String({ minLength: 1, maxLength: 300 }),
					url: t.String({ format: 'uri', maxLength: 2000 }),
					type: t.Optional(enums.attachmentType),
					thumbnailUrl: t.Optional(
						t.String({ format: 'uri', maxLength: 2000 }),
					),
				}),
			),
			myAttachments: t.Array(
				t.Object({
					title: t.String({ minLength: 1, maxLength: 300 }),
					url: t.String({ format: 'uri', maxLength: 2000 }),
					type: t.Optional(enums.attachmentType),
					thumbnailUrl: t.Optional(
						t.String({ format: 'uri', maxLength: 2000 }),
					),
				}),
			),
			viewMode: enums.classroomViewMode,
			myStatus: t.Nullable(enums.submissionStatus),
			isLate: t.Boolean(),
			completedAt: t.Nullable(t.Date()),
			xpEarned: t.Number(),
			completion: t.Nullable(
				t.Object({
					doneCount: t.Integer(),
					totalCount: t.Integer(),
				}),
			),
			students: t.Array(
				t.Object({
					userId: t.String(),
					username: t.Nullable(t.String()),
					displayName: t.String(),
					avatarUrl: t.Nullable(t.String()),
					status: enums.submissionStatus,
					isLate: t.Boolean(),
					grade: t.Nullable(t.Number()),
					completedAt: t.Nullable(t.Date()),
				}),
			),
		}),
	}),
	itemResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			type: enums.workType,
			title: t.String(),
			description: t.Nullable(t.String()),
			topic: t.Nullable(t.String()),
			maxPoints: t.Nullable(t.Integer()),
			recipientUserIds: t.Array(t.String({ format: 'uuid' })),
			deadline: t.Nullable(t.Date()),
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
					type: enums.workType,
					title: t.String(),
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
	errorResponse: t.Object({
		success: t.Literal(false),
		error: t.Object({
			code: t.String(),
			message: t.String(),
			details: t.Unknown(),
		}),
	}),
};

export type ListWorksQuery = UnwrapSchema<typeof WorksModel.listQuery>;
export type CreateWorkInput = UnwrapSchema<typeof WorksModel.createBody>;
export type UpdateWorkInput = UnwrapSchema<typeof WorksModel.updateBody>;
export type ClassroomFeedData = UnwrapSchema<
	typeof WorksModel.classroomResponse
>['data'];
export type ClassroomWorkItem = ClassroomFeedData['items'][number];
