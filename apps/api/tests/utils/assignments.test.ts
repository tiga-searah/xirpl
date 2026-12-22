import { describe, expect, test } from 'bun:test';
import {
	computeAssignmentXp,
	computeClassroomCooldownRemainingSeconds,
	isClassroomSubmissionDone,
	mapClassroomMaterials,
	parseClassroomDueDate,
} from '../../src/lib/utils/assignments';

describe('computeAssignmentXp', () => {
	const completedAt = new Date('2026-12-20T12:00:00Z');

	test('awards base XP when deadline is absent, late, or under 24h away', () => {
		expect(computeAssignmentXp(null, completedAt)).toBe(25);
		expect(
			computeAssignmentXp(new Date('2026-12-20T11:00:00Z'), completedAt),
		).toBe(25);
		expect(
			computeAssignmentXp(new Date('2026-12-21T11:59:59Z'), completedAt),
		).toBe(25);
	});

	test('awards early bonus when completed at least 24h before deadline', () => {
		expect(
			computeAssignmentXp(new Date('2026-12-21T12:00:00Z'), completedAt),
		).toBe(35);
		expect(
			computeAssignmentXp(new Date('2026-12-23T12:00:00Z'), completedAt),
		).toBe(35);
	});
});

describe('parseClassroomDueDate', () => {
	test('parses UTC dueDate with explicit and default dueTime', () => {
		expect(
			parseClassroomDueDate({ year: 2026, month: 12, day: 25 })?.toISOString(),
		).toBe('2026-12-25T23:59:00.000Z');
		expect(
			parseClassroomDueDate(
				{ year: 2026, month: 12, day: 25 },
				{ hours: 14, minutes: 30 },
			)?.toISOString(),
		).toBe('2026-12-25T14:30:00.000Z');
		expect(parseClassroomDueDate(undefined)).toBeNull();
		expect(parseClassroomDueDate({ year: 2026, month: 12 })).toBeNull();
	});
});

describe('mapClassroomMaterials', () => {
	test('maps all four material types and skips invalid URLs', () => {
		const mapped = mapClassroomMaterials([
			{
				driveFile: {
					driveFile: {
						title: 'Worksheet.pdf',
						alternateLink: 'https://drive.google.com/file/d/abc/view',
					},
				},
			},
			{
				youtubeVideo: {
					title: 'Lecture Video',
					alternateLink: 'https://www.youtube.com/watch?v=123',
				},
			},
			{
				link: {
					title: 'MDN Docs',
					url: 'https://developer.mozilla.org',
				},
			},
			{
				form: {
					title: 'Quiz Form',
					formUrl: 'https://docs.google.com/forms/d/xyz/viewform',
				},
			},
			{
				link: {
					title: 'Unsafe',
					url: 'javascript:alert(1)',
				},
			},
		]);

		expect(mapped).toEqual([
			{
				title: 'Worksheet.pdf',
				url: 'https://drive.google.com/file/d/abc/view',
				type: 'drive',
			},
			{
				title: 'Lecture Video',
				url: 'https://www.youtube.com/watch?v=123',
				type: 'youtube',
			},
			{
				title: 'MDN Docs',
				url: 'https://developer.mozilla.org',
				type: 'link',
			},
			{
				title: 'Quiz Form',
				url: 'https://docs.google.com/forms/d/xyz/viewform',
				type: 'form',
			},
		]);
	});
});

describe('isClassroomSubmissionDone', () => {
	test('matches turned-in and returned states only', () => {
		expect(isClassroomSubmissionDone('TURNED_IN')).toBe(true);
		expect(isClassroomSubmissionDone('RETURNED')).toBe(true);
		expect(isClassroomSubmissionDone('CREATED')).toBe(false);
		expect(isClassroomSubmissionDone('RECLAIMED_BY_STUDENT')).toBe(false);
		expect(isClassroomSubmissionDone(undefined)).toBe(false);
	});
});

describe('computeClassroomCooldownRemainingSeconds', () => {
	const now = new Date('2026-12-20T12:01:00Z');

	test('computes remaining cooldown seconds accurately', () => {
		expect(computeClassroomCooldownRemainingSeconds(null, now)).toBe(0);
		expect(
			computeClassroomCooldownRemainingSeconds(
				new Date('2026-12-20T12:00:00Z'),
				now,
			),
		).toBe(0);
		expect(
			computeClassroomCooldownRemainingSeconds(
				new Date('2026-12-20T12:00:25.200Z'),
				now,
			),
		).toBe(26);
		expect(
			computeClassroomCooldownRemainingSeconds(
				new Date('2026-12-20T12:00:59Z'),
				now,
			),
		).toBe(59);
	});
});
