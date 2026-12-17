import { describe, expect, it } from 'bun:test';
import { albums } from '#lib/constants/albums.ts';
import { photoSizes } from '#lib/constants/photo-sizes.ts';
import { picketSchedule } from '#lib/constants/picket-schedule.ts';
import {
  fridaySchedule,
  mondaySchedule,
  periodSpan,
  scheduleData,
  TIMETABLE_PERIODS,
  timeSchedule,
  timetableCells,
} from '#lib/constants/subject-schedule.ts';

describe('subject-schedule', () => {
  it('parses periodSpan ranges and single periods', () => {
    expect(periodSpan('Jam 6-10')).toEqual([6, 10]);
    expect(periodSpan('Jam 5')).toEqual([5, 5]);
    expect(periodSpan('Istirahat')).toEqual([0, 0]);
  });

  it('builds 11-period timetableCells rows for every weekday', () => {
    expect(scheduleData).toHaveLength(5);

    for (const day of scheduleData) {
      const cells = timetableCells(day.lessons);
      const totalSpan = cells.reduce((sum, cell) => sum + cell.span, 0);
      expect(totalSpan).toBe(TIMETABLE_PERIODS);
    }

    // Monday has lessons for periods 1-10 and an empty cell for period 11
    const mondayCells = timetableCells(scheduleData[0].lessons);
    expect(mondayCells).toHaveLength(4);
    expect(mondayCells.at(-1)).toEqual({
      period: 11,
      span: 1,
      lesson: null,
    });

    // Friday ends at period 7, leaving 4 empty trailing periods (8..11)
    const fridayCells = timetableCells(scheduleData[4].lessons);
    expect(fridayCells.filter((c) => c.lesson === null)).toHaveLength(4);
  });

  it('includes valid bell schedules for Monday, regular days, and Friday', () => {
    expect(mondaySchedule[0].type).toBe('event');
    expect(timeSchedule[0].period).toBe('Jam 1');
    expect(fridaySchedule[0].type).toBe('event');
  });
});

describe('picket-schedule and albums constants', () => {
  it('covers 5 picket days with mascot poses and tools', () => {
    expect(picketSchedule.map((d) => d.day)).toEqual([
      'Senin',
      'Selasa',
      'Rabu',
      'Kamis',
      'Jumat',
    ]);
    for (const day of picketSchedule) {
      expect(day.members.length).toBeGreaterThan(0);
      expect(day.pose).toBeTruthy();
      expect(day.tool).toBeTruthy();
    }
  });

  it('matches every album photo to a recorded natural dimension', () => {
    expect(albums.length).toBe(8);
    for (const album of albums) {
      expect(photoSizes[album.cover]).toBeDefined();
      for (const photo of album.photos) {
        const size = photoSizes[photo];
        expect(size).toBeDefined();
        expect(size[0]).toBeGreaterThan(0);
        expect(size[1]).toBeGreaterThan(0);
      }
    }
  });
});
