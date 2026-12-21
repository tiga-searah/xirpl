import { t, type UnwrapSchema } from 'elysia';
import {
	checkinSelectSchema,
	journalExerciseEntrySelectSchema,
	journalSelectSchema,
	journalStudyEntrySelectSchema,
	journalWorshipEntrySelectSchema,
} from '../../lib/db/types';
import { GamificationModel } from '../gamification/model';

export const JournalsModel = {
	dateParams: t.Object({
		date: t.String({
			pattern: '^\\d{4}-\\d{2}-\\d{2}$',
			description: 'WIB calendar date in YYYY-MM-DD format.',
		}),
	}),
	userTargetParams: t.Object({
		id: t.String({
			minLength: 1,
			description: 'Target user UUID, username, or "me".',
		}),
	}),
	userDateParams: t.Object({
		id: t.String({
			minLength: 1,
			description: 'Target user UUID, username, or "me".',
		}),
		date: t.String({
			pattern: '^\\d{4}-\\d{2}-\\d{2}$',
			description: 'WIB calendar date in YYYY-MM-DD format.',
		}),
	}),
	worshipBody: t.Object({
		core: t.Object({
			tahajud: t.Boolean(),
			dhuha: t.Boolean(),
			qobliyahSubuh: t.Boolean(),
			badiyahIsya: t.Boolean(),
		}),
		extras: t.Optional(
			t.Array(
				t.Object({
					name: t.String({ minLength: 1, maxLength: 100 }),
					completed: t.Boolean(),
				}),
				{ maxItems: 20 },
			),
		),
	}),
	exerciseBody: t.Object({
		performed: t.Boolean(),
		skipReason: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
		exerciseType: t.Optional(t.Nullable(t.String({ maxLength: 100 }))),
		intensity: t.Optional(
			t.Nullable(
				t.Union([t.Literal('light'), t.Literal('medium'), t.Literal('heavy')]),
			),
		),
		durationMinutes: t.Optional(
			t.Nullable(t.Integer({ minimum: 1, maximum: 1440 })),
		),
		proofUrl: t.Optional(
			t.Nullable(
				t.String({
					maxLength: 500,
					description: 'Private storage object_key for exercise proof media.',
				}),
			),
		),
	}),
	studyBody: t.Object({
		performed: t.Boolean(),
		skipReason: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
		topic: t.Optional(t.Nullable(t.String({ maxLength: 200 }))),
		media: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
		durationMinutes: t.Optional(
			t.Nullable(t.Integer({ minimum: 1, maximum: 1440 })),
		),
		startProofUrl: t.Optional(
			t.Nullable(
				t.String({
					maxLength: 500,
					description: 'Private storage object_key for start proof media.',
				}),
			),
		),
		finishProofUrl: t.Optional(
			t.Nullable(
				t.String({
					maxLength: 500,
					description: 'Private storage object_key for finish proof media.',
				}),
			),
		),
	}),
	recapQuery: t.Object({
		from: t.Optional(
			t.String({
				pattern: '^\\d{4}-\\d{2}-\\d{2}$',
				description:
					'Range start date (defaults to start of current WIB month).',
			}),
		),
		to: t.Optional(
			t.String({
				pattern: '^\\d{4}-\\d{2}-\\d{2}$',
				description: 'Range end date (defaults to today in WIB).',
			}),
		),
		userId: t.Optional(
			t.String({
				format: 'uuid',
				description: 'Optional student UUID filter.',
			}),
		),
	}),
	exportQuery: t.Object({
		from: t.Optional(
			t.String({
				pattern: '^\\d{4}-\\d{2}-\\d{2}$',
				description:
					'Range start date (defaults to start of current WIB month).',
			}),
		),
		to: t.Optional(
			t.String({
				pattern: '^\\d{4}-\\d{2}-\\d{2}$',
				description: 'Range end date (defaults to today in WIB).',
			}),
		),
		userId: t.Optional(
			t.String({
				format: 'uuid',
				description: 'Optional student UUID filter.',
			}),
		),
		format: t.Optional(
			t.Literal('xlsx', {
				description:
					'Export format. Backend renders XLSX only; PDF is rendered by the frontend from GET /api/journals/summary.',
			}),
		),
	}),
	journalResponse: t.Object({
		success: t.Literal(true),
		data: t.Intersect([
			journalSelectSchema,
			t.Object({
				isEditable: t.Boolean(),
				checkin: t.Nullable(checkinSelectSchema),
				worshipEntries: t.Array(journalWorshipEntrySelectSchema),
				exerciseEntry: t.Nullable(journalExerciseEntrySelectSchema),
				studyEntry: t.Nullable(journalStudyEntrySelectSchema),
				breakdown: t.Object({
					checkin: t.Number(),
					worship: t.Number(),
					exercise: t.Number(),
					study: t.Number(),
				}),
			}),
		]),
	}),
	journalMutateResponse: t.Object({
		success: t.Literal(true),
		data: t.Intersect([
			journalSelectSchema,
			t.Object({
				isEditable: t.Boolean(),
				checkin: t.Nullable(checkinSelectSchema),
				worshipEntries: t.Array(journalWorshipEntrySelectSchema),
				exerciseEntry: t.Nullable(journalExerciseEntrySelectSchema),
				studyEntry: t.Nullable(journalStudyEntrySelectSchema),
				breakdown: t.Object({
					checkin: t.Number(),
					worship: t.Number(),
					exercise: t.Number(),
					study: t.Number(),
				}),
			}),
		]),
		gamification: t.Optional(GamificationModel.payloadSchema),
	}),
	userSummaryQuery: t.Object({
		from: t.Optional(
			t.String({
				pattern: '^\\d{4}-\\d{2}-\\d{2}$',
				description:
					'Range start date (defaults to start of current WIB month).',
			}),
		),
		to: t.Optional(
			t.String({
				pattern: '^\\d{4}-\\d{2}-\\d{2}$',
				description: 'Range end date (defaults to today in WIB).',
			}),
		),
	}),
	userSummaryResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			from: t.String(),
			to: t.String(),
			daysCount: t.Number(),
			user: t.Object({
				id: t.String({ format: 'uuid' }),
				username: t.String(),
				displayName: t.String(),
				avatarUrl: t.Nullable(t.String()),
			}),
			averageScore: t.Number(),
			totalScore: t.Number(),
			totalModules: t.Object({
				checkin: t.Number(),
				worship: t.Number(),
				exercise: t.Number(),
				study: t.Number(),
			}),
			averageModules: t.Object({
				checkin: t.Number(),
				worship: t.Number(),
				exercise: t.Number(),
				study: t.Number(),
			}),
			perfectDays: t.Number(),
			lateCount: t.Number(),
			absentCount: t.Number(),
			maxStreak: t.Number(),
			days: t.Optional(
				t.Array(
					t.Object({
						date: t.String(),
						totalPoints: t.Number(),
						checkinPoints: t.Number(),
						worshipPoints: t.Number(),
						exercisePoints: t.Number(),
						studyPoints: t.Number(),
						checkinAt: t.Nullable(t.Date()),
						isLate: t.Boolean(),
						worship: t.Object({
							tahajud: t.Boolean(),
							dhuha: t.Boolean(),
							qobliyahSubuh: t.Boolean(),
							badiyahIsya: t.Boolean(),
							extraCount: t.Number(),
							points: t.Number(),
						}),
						exercise: t.Nullable(journalExerciseEntrySelectSchema),
						study: t.Nullable(journalStudyEntrySelectSchema),
					}),
				),
			),
		}),
	}),
	recapResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			from: t.String(),
			to: t.String(),
			daysCount: t.Number(),
			studentCount: t.Number(),
			summary: t.Object({
				averageScore: t.Number(),
				averageModules: t.Object({
					checkin: t.Number(),
					worship: t.Number(),
					exercise: t.Number(),
					study: t.Number(),
				}),
				completedDays: t.Number(),
				lateCount: t.Number(),
				needAttentionCount: t.Number(),
				scoreDistribution: t.Object({
					'0-20': t.Number(),
					'21-40': t.Number(),
					'41-60': t.Number(),
					'61-80': t.Number(),
					'81-100': t.Number(),
				}),
			}),
			students: t.Array(
				t.Object({
					user: t.Object({
						id: t.String({ format: 'uuid' }),
						username: t.String(),
						displayName: t.String(),
						avatarUrl: t.Nullable(t.String()),
					}),
					averageScore: t.Number(),
					totalScore: t.Number(),
					totalModules: t.Object({
						checkin: t.Number(),
						worship: t.Number(),
						exercise: t.Number(),
						study: t.Number(),
					}),
					averageModules: t.Object({
						checkin: t.Number(),
						worship: t.Number(),
						exercise: t.Number(),
						study: t.Number(),
					}),
					perfectDays: t.Number(),
					lateCount: t.Number(),
					absentCount: t.Number(),
					maxStreak: t.Number(),
					days: t.Array(
						t.Object({
							date: t.String(),
							totalPoints: t.Number(),
							checkinPoints: t.Number(),
							worshipPoints: t.Number(),
							exercisePoints: t.Number(),
							studyPoints: t.Number(),
							checkinAt: t.Nullable(t.Date()),
							isLate: t.Boolean(),
							worship: t.Object({
								tahajud: t.Boolean(),
								dhuha: t.Boolean(),
								qobliyahSubuh: t.Boolean(),
								badiyahIsya: t.Boolean(),
								extraCount: t.Number(),
								points: t.Number(),
							}),
							exercise: t.Nullable(journalExerciseEntrySelectSchema),
							study: t.Nullable(journalStudyEntrySelectSchema),
						}),
					),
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

export type WorshipBodyInput = UnwrapSchema<typeof JournalsModel.worshipBody>;
export type ExerciseBodyInput = UnwrapSchema<typeof JournalsModel.exerciseBody>;
export type StudyBodyInput = UnwrapSchema<typeof JournalsModel.studyBody>;
export type JournalRecapQuery = UnwrapSchema<typeof JournalsModel.recapQuery>;
