import { t, type UnwrapSchema } from 'elysia';
import { holidaySelectSchema } from '../../lib/db/types';

export const HolidaysModel = {
	listQuery: t.Object({
		year: t.Optional(
			t.String({
				pattern: '^\\d{4}$',
				description: 'Filter holidays by 4-digit year.',
			}),
		),
		source: t.Optional(t.Union([t.Literal('api'), t.Literal('manual')])),
	}),
	idParams: t.Object({
		id: t.String({ format: 'uuid' }),
	}),
	createBody: t.Object({
		date: t.String({
			pattern: '^\\d{4}-\\d{2}-\\d{2}$',
			description: 'Holiday date in YYYY-MM-DD format.',
		}),
		name: t.String({ minLength: 1, maxLength: 120 }),
	}),
	updateBody: t.Object({
		date: t.Optional(
			t.String({
				pattern: '^\\d{4}-\\d{2}-\\d{2}$',
				description: 'Holiday date in YYYY-MM-DD format.',
			}),
		),
		name: t.Optional(t.String({ minLength: 1, maxLength: 120 })),
	}),
	fetchBody: t.Optional(
		t.Object({
			year: t.Optional(
				t.String({
					pattern: '^\\d{4}$',
					description: 'Target year to fetch (defaults to current WIB year).',
				}),
			),
		}),
	),
	listResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(holidaySelectSchema),
	}),
	holidayResponse: t.Object({
		success: t.Literal(true),
		data: holidaySelectSchema,
	}),
	fetchResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			year: t.String(),
			fetched: t.Number(),
			inserted: t.Number(),
			updated: t.Number(),
			skippedManual: t.Number(),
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

export type ListHolidaysQuery = UnwrapSchema<typeof HolidaysModel.listQuery>;
export type CreateHolidayInput = UnwrapSchema<typeof HolidaysModel.createBody>;
export type UpdateHolidayInput = UnwrapSchema<typeof HolidaysModel.updateBody>;
