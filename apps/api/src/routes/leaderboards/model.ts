import { t, type UnwrapSchema } from 'elysia';

const enums = {
	category: t.Union([
		t.Literal('xp'),
		t.Literal('assignments'),
		t.Literal('journal'),
		t.Literal('streaks'),
	]),
};

export const LeaderboardsModel = {
	enums,
	currentQuery: t.Object({
		category: t.Optional(enums.category),
	}),
	monthParam: t.Object({
		month: t.String({
			pattern: '^\\d{4}-(0[1-9]|1[0-2])$',
			description: 'Archived month in YYYY-MM format.',
		}),
	}),
	boardResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			periodMonth: t.String(),
			category: enums.category,
			archived: t.Boolean(),
			entries: t.Array(
				t.Object({
					rank: t.Integer(),
					userId: t.String({ format: 'uuid' }),
					username: t.String(),
					displayName: t.String(),
					nis: t.Nullable(t.String()),
					avatarUrl: t.Nullable(t.String()),
					score: t.Integer(),
					tieBreakerTs: t.Date(),
				}),
			),
		}),
	}),
	monthsResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(t.String()),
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

export type LeaderboardQuery = UnwrapSchema<
	typeof LeaderboardsModel.currentQuery
>;
