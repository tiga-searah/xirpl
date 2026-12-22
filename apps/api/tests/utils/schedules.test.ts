import { describe, expect, test } from 'bun:test';
import {
	isValidClockTime,
	validateDutyEntries,
	validateLessonMappings,
	validateScheduleSlots,
} from '../../src/lib/utils/schedules';

describe('isValidClockTime', () => {
	test('accepts valid 24-hour HH:mm times and rejects invalid values', () => {
		expect(isValidClockTime('00:00')).toBe(true);
		expect(isValidClockTime('07:30')).toBe(true);
		expect(isValidClockTime('23:59')).toBe(true);
		expect(isValidClockTime('24:00')).toBe(false);
		expect(isValidClockTime('7:30')).toBe(false);
		expect(isValidClockTime('12:60')).toBe(false);
		expect(isValidClockTime('07:30:00')).toBe(false);
	});
});

describe('validateScheduleSlots', () => {
	test('accepts valid lesson, break, and activity slots', () => {
		const err = validateScheduleSlots(
			[
				{
					day: 'monday',
					slotType: 'lesson',
					periodNumber: 0,
					label: '0',
					startTime: '07:00',
					endTime: '07:45',
					sortOrder: 0,
				},
				{
					day: 'monday',
					slotType: 'break',
					periodNumber: null,
					label: 'Rest I',
					startTime: '09:15',
					endTime: '09:30',
					sortOrder: 1,
				},
				{
					day: 'monday',
					slotType: 'activity',
					label: 'Check',
					startTime: '15:00',
					endTime: '15:15',
					sortOrder: 2,
				},
			],
			'monday',
		);
		expect(err).toBeNull();
	});

	test('rejects scope mismatch, inverted times, bad periodNumber, and duplicates', () => {
		expect(
			validateScheduleSlots(
				[
					{
						day: 'tuesday',
						slotType: 'break',
						label: 'Rest',
						startTime: '09:00',
						endTime: '09:15',
						sortOrder: 0,
					},
				],
				'monday',
			),
		).toContain('does not match');

		expect(
			validateScheduleSlots([
				{
					day: 'monday',
					slotType: 'lesson',
					periodNumber: 1,
					label: '1',
					startTime: '09:00',
					endTime: '08:00',
					sortOrder: 0,
				},
			]),
		).toContain('end after');

		expect(
			validateScheduleSlots([
				{
					day: 'monday',
					slotType: 'lesson',
					periodNumber: null,
					label: '1',
					startTime: '08:00',
					endTime: '08:45',
					sortOrder: 0,
				},
			]),
		).toContain('requires a non-negative');

		expect(
			validateScheduleSlots([
				{
					day: 'monday',
					slotType: 'break',
					periodNumber: 2,
					label: 'Rest',
					startTime: '09:00',
					endTime: '09:15',
					sortOrder: 0,
				},
			]),
		).toContain('cannot set periodNumber');

		expect(
			validateScheduleSlots([
				{
					day: 'monday',
					slotType: 'lesson',
					periodNumber: 1,
					label: '1',
					startTime: '08:00',
					endTime: '08:45',
					sortOrder: 0,
				},
				{
					day: 'monday',
					slotType: 'lesson',
					periodNumber: 2,
					label: '2',
					startTime: '08:45',
					endTime: '09:30',
					sortOrder: 0,
				},
			]),
		).toContain('Duplicate sortOrder');

		expect(
			validateScheduleSlots([
				{
					day: 'monday',
					slotType: 'lesson',
					periodNumber: 1,
					label: '1',
					startTime: '08:00',
					endTime: '08:45',
					sortOrder: 0,
				},
				{
					day: 'monday',
					slotType: 'lesson',
					periodNumber: 1,
					label: '1b',
					startTime: '08:45',
					endTime: '09:30',
					sortOrder: 1,
				},
			]),
		).toContain('Duplicate periodNumber');
	});
});

describe('validateLessonMappings', () => {
	const periods = new Map([
		['monday' as const, new Set([0, 1, 2, 3])],
		['tuesday' as const, new Set([1, 2])],
	]);

	test('accepts non-overlapping lessons covering existing periods', () => {
		expect(
			validateLessonMappings(
				[
					{ day: 'monday', startPeriod: 0, endPeriod: 0, subject: 'Upacara' },
					{ day: 'monday', startPeriod: 1, endPeriod: 2, subject: 'PBO' },
					{
						day: 'monday',
						startPeriod: 3,
						endPeriod: 3,
						subject: 'Basis Data',
					},
				],
				periods,
				'monday',
			),
		).toBeNull();
	});

	test('rejects overlaps, missing periods, and inverted ranges', () => {
		expect(
			validateLessonMappings(
				[
					{ day: 'monday', startPeriod: 1, endPeriod: 2, subject: 'PBO' },
					{ day: 'monday', startPeriod: 2, endPeriod: 3, subject: 'Web' },
				],
				periods,
			),
		).toContain('Overlapping');

		expect(
			validateLessonMappings(
				[{ day: 'monday', startPeriod: 3, endPeriod: 4, subject: 'Web' }],
				periods,
			),
		).toContain('missing lesson period 4');

		expect(
			validateLessonMappings(
				[{ day: 'monday', startPeriod: 2, endPeriod: 1, subject: 'Web' }],
				periods,
			),
		).toContain('0 <= startPeriod <= endPeriod');
	});
});

describe('validateDutyEntries', () => {
	test('rejects duplicate (day, userId) and mismatched scopeDay', () => {
		const uid = '11111111-1111-4111-8111-111111111111';
		expect(
			validateDutyEntries([
				{ day: 'monday', userId: uid },
				{ day: 'tuesday', userId: uid },
			]),
		).toBeNull();

		expect(
			validateDutyEntries([
				{ day: 'monday', userId: uid },
				{ day: 'monday', userId: uid },
			]),
		).toContain('Duplicate duty');

		expect(
			validateDutyEntries([{ day: 'tuesday', userId: uid }], 'monday'),
		).toContain('does not match');
	});
});
