import { t, type UnwrapSchema } from 'elysia';

const enums = {
	targetModule: t.Union([
		t.Literal('journal'),
		t.Literal('checkin'),
		t.Literal('assignment'),
		t.Literal('all'),
	]),
};

export const EventsModel = {
	enums,
	idParam: t.Object({
		id: t.String({ format: 'uuid' }),
	}),
	listQuery: t.Object({
		includePast: t.Optional(t.BooleanString()),
		targetModule: t.Optional(enums.targetModule),
	}),
	createBody: t.Object({
		name: t.String({ minLength: 1, maxLength: 150 }),
		description: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
		multiplier: t.Number({ minimum: 0.1, maximum: 10 }),
		targetModule: enums.targetModule,
		startsAt: t.Date(),
		endsAt: t.Date(),
	}),
	updateBody: t.Object({
		name: t.Optional(t.String({ minLength: 1, maxLength: 150 })),
		description: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
		multiplier: t.Optional(t.Number({ minimum: 0.1, maximum: 10 })),
		targetModule: t.Optional(enums.targetModule),
		startsAt: t.Optional(t.Date()),
		endsAt: t.Optional(t.Date()),
	}),
	listResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(
			t.Object({
				id: t.String({ format: 'uuid' }),
				name: t.String(),
				description: t.Nullable(t.String()),
				multiplier: t.Number(),
				targetModule: t.String(),
				startsAt: t.Date(),
				endsAt: t.Date(),
				isActive: t.Boolean(),
				createdBy: t.Nullable(t.String({ format: 'uuid' })),
				createdAt: t.Date(),
			}),
		),
	}),
	mutateResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			event: t.Object({
				id: t.String({ format: 'uuid' }),
				name: t.String(),
				description: t.Nullable(t.String()),
				multiplier: t.Number(),
				targetModule: t.String(),
				startsAt: t.Date(),
				endsAt: t.Date(),
				isActive: t.Boolean(),
				createdBy: t.Nullable(t.String({ format: 'uuid' })),
				createdAt: t.Date(),
			}),
			warnings: t.Array(t.String()),
		}),
	}),
	deleteResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
			deleted: t.Literal(true),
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

export type ListEventsQuery = UnwrapSchema<typeof EventsModel.listQuery>;
export type CreateEventInput = UnwrapSchema<typeof EventsModel.createBody>;
export type UpdateEventInput = UnwrapSchema<typeof EventsModel.updateBody>;
