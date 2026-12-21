import { t, type UnwrapSchema } from 'elysia';

const enums = {
	decorationType: t.Union([
		t.Literal('frame'),
		t.Literal('banner'),
		t.Literal('title'),
		t.Literal('color'),
	]),
};

export const GamificationModel = {
	enums,
	userTargetParams: t.Object({
		id: t.String({
			minLength: 1,
			description: 'Target user UUID, username, or "me".',
		}),
	}),
	payloadSchema: t.Object({
		xpGained: t.Integer({
			description:
				'Bonus XP awarded by the gamification engine from completed quests and unlocked achievements.',
		}),
		quests: t.Array(
			t.Object({
				slug: t.String(),
				name: t.String(),
				description: t.String(),
				kind: t.Union([t.Literal('daily'), t.Literal('weekly')]),
				progress: t.Integer(),
				target: t.Integer(),
				completed: t.Boolean(),
				rewardXp: t.Integer(),
			}),
		),
		achievements: t.Array(
			t.Object({
				slug: t.String(),
				name: t.String(),
				description: t.String(),
				tier: t.Union([
					t.Literal('bronze'),
					t.Literal('silver'),
					t.Literal('gold'),
				]),
				rewardXp: t.Integer(),
				decorationSlug: t.Nullable(t.String()),
			}),
		),
		badges: t.Array(
			t.Object({
				slug: t.String(),
				name: t.String(),
				description: t.String(),
				periodMonth: t.Nullable(t.String()),
			}),
		),
		decorations: t.Array(
			t.Object({
				slug: t.String(),
				name: t.String(),
				type: enums.decorationType,
			}),
		),
	}),
	slugParam: t.Object({
		slug: t.String({ minLength: 1, maxLength: 100 }),
	}),
	equipBody: t.Object({
		isEquipped: t.Optional(t.Boolean()),
	}),
	xpLogsQuery: t.Object({
		page: t.Optional(t.Numeric({ minimum: 1 })),
		limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
		sourceType: t.Optional(t.String({ maxLength: 50 })),
	}),
	decorationsResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(
			t.Object({
				slug: t.String(),
				name: t.String(),
				type: enums.decorationType,
				description: t.String(),
				unlockHint: t.String(),
				owned: t.Boolean(),
				isEquipped: t.Boolean(),
				unlockedAt: t.Nullable(t.Date()),
			}),
		),
	}),
	equipResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			decoration: t.Object({
				id: t.String({ format: 'uuid' }),
				userId: t.String({ format: 'uuid' }),
				decorationSlug: t.String(),
				decorationType: enums.decorationType,
				isEquipped: t.Boolean(),
				unlockedAt: t.Date(),
			}),
			equippedDecorations: t.Array(
				t.Object({
					id: t.String({ format: 'uuid' }),
					decorationSlug: t.String(),
					decorationType: enums.decorationType,
					isEquipped: t.Boolean(),
					unlockedAt: t.Date(),
				}),
			),
		}),
		gamification: t.Optional(
			t.Object({
				xpGained: t.Integer({
					description:
						'Bonus XP awarded by the gamification engine from completed quests and unlocked achievements.',
				}),
				quests: t.Array(
					t.Object({
						slug: t.String(),
						name: t.String(),
						description: t.String(),
						kind: t.Union([t.Literal('daily'), t.Literal('weekly')]),
						progress: t.Integer(),
						target: t.Integer(),
						completed: t.Boolean(),
						rewardXp: t.Integer(),
					}),
				),
				achievements: t.Array(
					t.Object({
						slug: t.String(),
						name: t.String(),
						description: t.String(),
						tier: t.Union([
							t.Literal('bronze'),
							t.Literal('silver'),
							t.Literal('gold'),
						]),
						rewardXp: t.Integer(),
						decorationSlug: t.Nullable(t.String()),
					}),
				),
				badges: t.Array(
					t.Object({
						slug: t.String(),
						name: t.String(),
						description: t.String(),
						periodMonth: t.Nullable(t.String()),
					}),
				),
				decorations: t.Array(
					t.Object({
						slug: t.String(),
						name: t.String(),
						type: enums.decorationType,
					}),
				),
			}),
		),
	}),
	unseenResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			badges: t.Array(
				t.Object({
					id: t.String({ format: 'uuid' }),
					slug: t.String(),
					name: t.String(),
					description: t.String(),
					periodMonth: t.Nullable(t.String()),
					awardedAt: t.Date(),
				}),
			),
			achievements: t.Array(
				t.Object({
					id: t.String({ format: 'uuid' }),
					slug: t.String(),
					name: t.String(),
					description: t.String(),
					tier: t.Union([
						t.Literal('bronze'),
						t.Literal('silver'),
						t.Literal('gold'),
					]),
					rewardXp: t.Integer(),
					decorationSlug: t.Nullable(t.String()),
					unlockedAt: t.Date(),
				}),
			),
			decorations: t.Array(
				t.Object({
					id: t.String({ format: 'uuid' }),
					slug: t.String(),
					name: t.String(),
					type: enums.decorationType,
					unlockedAt: t.Date(),
				}),
			),
		}),
	}),
	ackUnseenResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			acknowledgedCount: t.Integer(),
		}),
	}),
	summaryResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			xp: t.Integer(),
			streakCount: t.Integer(),
			streakFreezes: t.Optional(t.Integer()),
			rank: t.Nullable(t.Integer()),
			totalStudents: t.Integer(),
			badges: t.Object({
				awarded: t.Integer(),
				total: t.Integer(),
			}),
			achievements: t.Object({
				unlocked: t.Integer(),
				total: t.Integer(),
			}),
			quests: t.Object({
				active: t.Integer(),
				completed: t.Integer(),
			}),
			unseenCount: t.Optional(t.Integer()),
		}),
	}),
	badgesResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(
			t.Object({
				slug: t.String(),
				name: t.String(),
				description: t.String(),
				category: t.String(),
				awarded: t.Boolean(),
				awardCount: t.Integer(),
				awards: t.Array(
					t.Object({
						id: t.String({ format: 'uuid' }),
						periodMonth: t.Nullable(t.String()),
						awardedAt: t.Date(),
					}),
				),
			}),
		),
	}),
	achievementsResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(
			t.Object({
				slug: t.String(),
				family: t.String(),
				name: t.String(),
				description: t.String(),
				tier: t.String(),
				target: t.Integer(),
				xpReward: t.Integer(),
				decorationSlug: t.Nullable(t.String()),
				progress: t.Integer(),
				unlocked: t.Boolean(),
				unlockedAt: t.Nullable(t.Date()),
			}),
		),
	}),
	questsResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(
			t.Object({
				id: t.String({ format: 'uuid' }),
				slug: t.String(),
				name: t.String(),
				description: t.String(),
				kind: t.String(),
				target: t.Integer(),
				xpReward: t.Integer(),
				assignedDate: t.String(),
				expiresAt: t.Date(),
				progress: t.Integer(),
				status: t.Union([
					t.Literal('active'),
					t.Literal('completed'),
					t.Literal('expired'),
				]),
				completedAt: t.Nullable(t.Date()),
			}),
		),
	}),
	xpLogsResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(
			t.Object({
				id: t.String({ format: 'uuid' }),
				userId: t.String({ format: 'uuid' }),
				sourceType: t.String(),
				sourceId: t.Nullable(t.String({ format: 'uuid' })),
				amount: t.Integer(),
				description: t.Nullable(t.String()),
				createdAt: t.Date(),
			}),
		),
		meta: t.Object({
			page: t.Integer(),
			limit: t.Integer(),
			total: t.Integer(),
			totalPages: t.Integer(),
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

export type XpLogsQuery = UnwrapSchema<typeof GamificationModel.xpLogsQuery>;
