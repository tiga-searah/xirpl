import { describe, expect, test, vi } from 'vitest';
import {
	ApiError,
	hasGamificationEvents,
	normalizeApiError,
	unwrapApi,
} from '../../src/lib/api/envelope';

describe('API envelope helper', () => {
	test('unwraps data, meta, and forwards non-empty gamification payload', () => {
		const hook = vi.fn();
		const gamification = {
			xpGained: 15,
			quests: [],
			achievements: [],
			badges: [],
			decorations: [],
		};

		const result = unwrapApi(
			{
				status: 200,
				error: null,
				data: {
					success: true,
					data: { ok: true },
					meta: { total: 1 },
					gamification,
				},
			},
			hook,
		);

		expect(result.data).toEqual({ ok: true });
		expect(result.meta).toEqual({ total: 1 });
		expect(hook).toHaveBeenCalledWith(gamification);
	});

	test('does not forward empty gamification payloads', () => {
		expect(
			hasGamificationEvents({
				xpGained: 0,
				quests: [
					{
						slug: 'q1',
						name: 'Q',
						description: 'D',
						kind: 'daily',
						progress: 1,
						target: 3,
						completed: false,
						rewardXp: 30,
					},
				],
				achievements: [],
				badges: [],
				decorations: [],
			}),
		).toBe(false);
	});

	test('normalizes nested backend error payloads and field details', () => {
		const err = normalizeApiError(422, {
			error: {
				code: 'VALIDATION_ERROR',
				message: 'Invalid input',
				details: { identifier: 'Required' },
			},
		});
		expect(err).toBeInstanceOf(ApiError);
		expect(err.status).toBe(422);
		expect(err.code).toBe('VALIDATION_ERROR');
		expect(err.message).toBe('Invalid input');
		expect(err.fieldErrors).toEqual({ identifier: 'Required' });
	});
});
