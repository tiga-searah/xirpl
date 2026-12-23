import { describe, expect, test } from 'vitest';
import {
	formatIndonesianMonth,
	formatJournalDateHeading,
	getHeatmapLevel,
	getMonthCalendarCells,
	getMonthRange,
	shiftDateString,
	shiftMonth,
	toWibDateString,
} from '../../src/lib/features/journals/journal-dates';

describe('journal-dates', () => {
	test('rolls WIB date over at 17:00 UTC', () => {
		expect(toWibDateString(new Date('2026-12-22T16:59:59Z'))).toBe(
			'2026-12-22',
		);
		expect(toWibDateString(new Date('2026-12-22T17:00:00Z'))).toBe(
			'2026-12-23',
		);
	});

	test('shifts dates and months across year boundaries', () => {
		expect(shiftDateString('2026-01-01', -1)).toBe('2025-12-31');
		expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
		expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
	});

	test('computes month boundaries and Monday-first calendar blanks', () => {
		expect(getMonthRange(2026, 2)).toEqual({
			from: '2026-02-01',
			to: '2026-02-28',
		});
		const cells = getMonthCalendarCells(2026, 12);
		expect(cells.leadingBlanks).toBe(1); // 2026-12-01 is Tuesday
		expect(cells.days).toHaveLength(31);
		expect(cells.days[0]).toEqual({ day: 1, date: '2026-12-01' });
	});

	test('maps visual heatmap buckets and Indonesian labels', () => {
		expect(getHeatmapLevel(0)).toBe(0);
		expect(getHeatmapLevel(20)).toBe(1);
		expect(getHeatmapLevel(45)).toBe(2);
		expect(getHeatmapLevel(70)).toBe(3);
		expect(getHeatmapLevel(95)).toBe(4);
		expect(formatIndonesianMonth(2026, 12)).toBe('Desember 2026');
		expect(formatJournalDateHeading('2026-12-22')).toBe('Selasa, 22 Des 2026');
	});
});
