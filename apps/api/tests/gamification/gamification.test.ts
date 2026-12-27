import { describe, expect, test } from 'bun:test';
import {
	achievementsByTrigger,
	badgesByTrigger,
	questsByTrigger,
} from '../../src/lib/gamification/catalog';
import {
	applyStatsDelta,
	computeStatsDelta,
	isGamificationPayloadEmpty,
} from '../../src/lib/gamification/engine';
import { invalidateMultiplierCache } from '../../src/lib/gamification/multiplier-cache';
import type { StatsSnapshot } from '../../src/lib/gamification/types';

const baseStats: StatsSnapshot = {
	onTimeCheckins: 1,
	freezeUsedCount: 0,
	totalJournalPoints: 50,
	perfectJournalDays: 0,
	fullCoreWorshipDays: 0,
	extraSunnahCount: 0,
	verifiedWorkouts: 0,
	totalStudyMinutes: 30,
	completedAssignments: 1,
	earlyAssignments: 1,
	paidDuesCount: 1,
	onTimeDuesCount: 1,
	recordedTxCount: 0,
	completedChecklistsBeforeH0: 0,
	completedQuestsCount: 0,
};

describe('gamification engine helpers', () => {
	test('applyStatsDelta increments and clamps negative deltas at 0', () => {
		const next = applyStatsDelta(baseStats, {
			totalJournalPoints: -120,
			onTimeCheckins: 2,
			completedAssignments: -1,
			totalStudyMinutes: 45,
		});
		expect(next.totalJournalPoints).toBe(0);
		expect(next.onTimeCheckins).toBe(3);
		expect(next.completedAssignments).toBe(0);
		expect(next.totalStudyMinutes).toBe(75);
	});

	test('computeStatsDelta derives signed deltas from event payloads', () => {
		const journalDelta = computeStatsDelta({
			type: 'journal.updated',
			userId: 'u1',
			now: new Date(),
			date: '2026-12-20',
			totalPoints: 100,
			deltaPoints: -15,
			deltaPerfectDay: 1,
			deltaFullCoreDay: 0,
			deltaExtraSunnah: 2,
			deltaVerifiedWorkout: -1,
			deltaStudyMinutes: 60,
			worshipCount: 4,
			hasExercise: true,
			exercisePerformed: true,
			exerciseDurationMinutes: 30,
			exerciseType: null,
			hasStudy: true,
			hasExtraSunnah: true,
		});
		expect(journalDelta).toEqual({
			totalJournalPoints: -15,
			perfectJournalDays: 1,
			extraSunnahCount: 2,
			verifiedWorkouts: -1,
			totalStudyMinutes: 60,
		});

		const profileDelta = computeStatsDelta({
			type: 'profile.updated',
			userId: 'u1',
			now: new Date(),
		});
		expect(profileDelta).toEqual({});
	});

	test('catalog trigger maps index only subscribed rules per event type', () => {
		const profileBadges = badgesByTrigger.get('profile.updated') ?? [];
		const profileAchievements =
			achievementsByTrigger.get('profile.updated') ?? [];
		expect(profileBadges.length).toBe(0);
		expect(profileAchievements.map((a) => a.slug)).toEqual([
			'rasa-punya-identitas-bronze',
		]);

		const checkinBadges = badgesByTrigger.get('checkin.submitted') ?? [];
		expect(checkinBadges.map((b) => b.slug).sort()).toEqual([
			'early-bird',
			'jalur-langit',
		]);

		const journalQuests = questsByTrigger.get('journal.updated') ?? [];
		expect(journalQuests.some((q) => q.slug === 'kejar-bonus-event')).toBe(
			true,
		);
		expect(journalQuests.some((q) => q.slug === 'kejar-deadline')).toBe(false);
	});

	test('isGamificationPayloadEmpty detects empty vs populated payloads', () => {
		expect(
			isGamificationPayloadEmpty({
				xpGained: 0,
				quests: [],
				achievements: [],
				badges: [],
				decorations: [],
			}),
		).toBe(true);

		expect(
			isGamificationPayloadEmpty({
				xpGained: 0,
				quests: [
					{
						slug: 'bangkit-lagi',
						name: 'Bangkit Lagi',
						description: 'Test',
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

	test('invalidateMultiplierCache clears cache cleanly without throwing', () => {
		expect(() => invalidateMultiplierCache()).not.toThrow();
	});
});
