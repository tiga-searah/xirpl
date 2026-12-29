import { t, type UnwrapSchema } from 'elysia';
import { holidaySelectSchema } from '#lib/db/types';

export const HolidaysModel = {
	listQuery: t.Object({
		year: t.Optional(
			t.String({
				pattern: '^\\d{4}$',
				description: 'Filter holidays by 4-digit year.',
			}),
		),
		source: t.Optional(t.UnionEnum(['api', 'manual'])),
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
	createRangeBody: t.Object({
		startDate: t.String({
			pattern: '^\\d{4}-\\d{2}-\\d{2}$',
			description: 'Inclusive start date in YYYY-MM-DD format.',
		}),
		endDate: t.String({
			pattern: '^\\d{4}-\\d{2}-\\d{2}$',
			description: 'Inclusive end date in YYYY-MM-DD format.',
		}),
		name: t.String({ minLength: 1, maxLength: 120 }),
	}),
	deleteRangeBody: t.Object({
		ids: t.Array(t.String({ format: 'uuid' }), { minItems: 1, maxItems: 120 }),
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
	createRangeResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			created: t.Number(),
			skipped: t.Number(),
			items: t.Array(holidaySelectSchema),
		}),
	}),
	deleteRangeResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			deletedCount: t.Number(),
			deletedIds: t.Array(t.String({ format: 'uuid' })),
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
export type CreateHolidayRangeInput = UnwrapSchema<
	typeof HolidaysModel.createRangeBody
>;
export type DeleteHolidayRangeInput = UnwrapSchema<
	typeof HolidaysModel.deleteRangeBody
>;
export type UpdateHolidayInput = UnwrapSchema<typeof HolidaysModel.updateBody>;
