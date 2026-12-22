import { describe, expect, test } from 'vitest';
import {
	formatShortClock,
	getCountdownLabel,
	getIndonesianDayLabel,
	getLessonProgress,
	getWibClockMinutes,
	getWibDayKey,
	parseTimeMinutes,
} from '../../src/lib/features/home/schedule-clock';

describe('schedule-clock helper', () => {
	test('resolves WIB day key and clock minutes across UTC midnight', () => {
		const instant = new Date('2026-12-21T20:15:00Z');
		expect(getWibDayKey(instant)).toBe('tuesday');
		expect(getIndonesianDayLabel('tuesday')).toBe('Selasa');
		expect(getWibClockMinutes(instant)).toBe(3 * 60 + 15);
	});

	test('parses valid HH:MM and HH:MM:SS clock strings and rejects invalid values', () => {
		expect(parseTimeMinutes('07:30')).toBe(450);
		expect(parseTimeMinutes('14:45:00')).toBe(885);
		expect(parseTimeMinutes('25:00')).toBeNull();
		expect(parseTimeMinutes(null)).toBeNull();
		expect(formatShortClock('07:30:00')).toBe('07:30');
	});

	test('clamps lesson progress between 0 and 100', () => {
		expect(getLessonProgress('07:00', '08:00', 400)).toBe(0);
		expect(getLessonProgress('07:00', '08:00', 450)).toBe(50);
		expect(getLessonProgress('07:00', '08:00', 500)).toBe(100);
		expect(getLessonProgress('08:00', '07:00', 450)).toBe(0);
	});

	test('formats Indonesian countdown labels until cutoff', () => {
		expect(getCountdownLabel('07:00', 5 * 60 + 45)).toBe('1 jam 15 mnt lagi');
		expect(getCountdownLabel('07:00', 6 * 60)).toBe('1 jam lagi');
		expect(getCountdownLabel('07:00', 6 * 60 + 42)).toBe('18 mnt lagi');
		expect(getCountdownLabel('07:00', 7 * 60)).toBeNull();
	});
});
