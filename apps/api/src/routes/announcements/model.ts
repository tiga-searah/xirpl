import { t, type UnwrapSchema } from 'elysia';

const creatorSummarySchema = t.Object({
	id: t.String({ format: 'uuid' }),
	username: t.String(),
	displayName: t.String(),
	avatarUrl: t.Nullable(t.String()),
});

const todoItemSchema = t.Object({
	id: t.String({ format: 'uuid' }),
	label: t.String(),
	sortOrder: t.Number(),
	checked: t.Boolean(),
	checkedAt: t.Nullable(t.Date()),
});

const attendeeSchema = t.Object({
	id: t.String({ format: 'uuid' }),
	username: t.String(),
	displayName: t.String(),
	avatarUrl: t.Nullable(t.String()),
	rsvpedAt: t.Date(),
});

const announcementSummarySchema = t.Object({
	id: t.String({ format: 'uuid' }),
	title: t.String(),
	content: t.String(),
	reminderAt: t.Nullable(t.Date()),
	rsvpEnabled: t.Boolean(),
	createdBy: t.Nullable(t.String({ format: 'uuid' })),
	creator: t.Nullable(creatorSummarySchema),
	createdAt: t.Date(),
	updatedAt: t.Date(),
	todos: t.Array(todoItemSchema),
	rsvpCount: t.Number(),
	myRsvp: t.Boolean(),
});

const announcementDetailSchema = t.Object({
	id: t.String({ format: 'uuid' }),
	title: t.String(),
	content: t.String(),
	reminderAt: t.Nullable(t.Date()),
	rsvpEnabled: t.Boolean(),
	createdBy: t.Nullable(t.String({ format: 'uuid' })),
	creator: t.Nullable(creatorSummarySchema),
	createdAt: t.Date(),
	updatedAt: t.Date(),
	todos: t.Array(todoItemSchema),
	rsvpCount: t.Number(),
	myRsvp: t.Boolean(),
	attendees: t.Array(attendeeSchema),
});

const deliveryStatusSchema = t.Union([
	t.Literal('sent'),
	t.Literal('partial'),
	t.Literal('failed'),
	t.Literal('skipped_unconfigured'),
	t.Literal('skipped_no_recipients'),
]);

export const AnnouncementsModel = {
	idParams: t.Object({
		id: t.String({ format: 'uuid' }),
	}),
	todoParams: t.Object({
		id: t.String({ format: 'uuid' }),
		todoId: t.String({ format: 'uuid' }),
	}),
	listQuery: t.Object({
		page: t.Optional(t.Numeric({ minimum: 1 })),
		limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
	}),
	createBody: t.Object({
		title: t.String({ minLength: 1, maxLength: 200 }),
		content: t.String({ minLength: 1, maxLength: 10_000 }),
		reminderAt: t.Optional(
			t.Nullable(
				t.String({
					description: 'Optional ISO-8601 reminder timestamp.',
				}),
			),
		),
		rsvpEnabled: t.Optional(t.Boolean()),
		todos: t.Optional(
			t.Array(
				t.Object({
					label: t.String({ minLength: 1, maxLength: 200 }),
					sortOrder: t.Optional(t.Integer({ minimum: 0 })),
				}),
				{ maxItems: 50 },
			),
		),
	}),
	updateBody: t.Object({
		title: t.Optional(t.String({ minLength: 1, maxLength: 200 })),
		content: t.Optional(t.String({ minLength: 1, maxLength: 10_000 })),
		reminderAt: t.Optional(
			t.Nullable(
				t.String({
					description: 'Optional ISO-8601 reminder timestamp.',
				}),
			),
		),
		rsvpEnabled: t.Optional(t.Boolean()),
		todos: t.Optional(
			t.Array(
				t.Object({
					id: t.Optional(t.String({ format: 'uuid' })),
					label: t.String({ minLength: 1, maxLength: 200 }),
					sortOrder: t.Optional(t.Integer({ minimum: 0 })),
				}),
				{ maxItems: 50 },
			),
		),
	}),
	toggleTodoBody: t.Optional(
		t.Object({
			checked: t.Optional(t.Boolean()),
		}),
	),
	listResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(announcementSummarySchema),
		meta: t.Object({
			page: t.Number(),
			limit: t.Number(),
			total: t.Number(),
		}),
	}),
	detailResponse: t.Object({
		success: t.Literal(true),
		data: announcementDetailSchema,
	}),
	createResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			announcement: announcementDetailSchema,
			notifications: t.Object({
				email: t.Object({
					status: deliveryStatusSchema,
					sent: t.Number(),
					failed: t.Number(),
				}),
				push: t.Object({
					status: deliveryStatusSchema,
					sent: t.Number(),
					failed: t.Number(),
					pruned: t.Number(),
				}),
			}),
		}),
	}),
	deleteResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			deleted: t.Literal(true),
		}),
	}),
	toggleTodoResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			announcementId: t.String({ format: 'uuid' }),
			todoId: t.String({ format: 'uuid' }),
			checked: t.Boolean(),
			checkedAt: t.Nullable(t.Date()),
		}),
	}),
	toggleRsvpResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			announcementId: t.String({ format: 'uuid' }),
			rsvped: t.Boolean(),
			rsvpCount: t.Number(),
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

export type ListAnnouncementsQuery = UnwrapSchema<
	typeof AnnouncementsModel.listQuery
>;
export type CreateAnnouncementInput = UnwrapSchema<
	typeof AnnouncementsModel.createBody
>;
export type UpdateAnnouncementInput = UnwrapSchema<
	typeof AnnouncementsModel.updateBody
>;
