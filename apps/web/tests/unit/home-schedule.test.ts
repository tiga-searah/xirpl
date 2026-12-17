import { describe, expect, it } from 'bun:test';
import {
  fridaySchedule,
  mondaySchedule,
  scheduleData,
  timeSchedule,
} from '#lib/constants/subject-schedule.ts';
import {
  calculateLessonProgress,
  formatIndonesianDate,
  resolveTodaySchedule,
} from '#lib/features/home/today-schedule.ts';
import {
  buildTimelineItems,
  formatCountdown,
  getBellScheduleForDay,
  getScheduleStats,
} from '#lib/features/schedules/timeline.ts';

describe('today-schedule', () => {
  it('shows current weekday schedule during daytime', () => {
    // Wednesday 2026-04-15 10:15
    const now = new Date(2026, 3, 15, 10, 15, 0);
    const result = resolveTodaySchedule(now);

    expect(result.isToday).toBe(true);
    expect(result.targetDay).toBe(3);
    expect(result.daySchedule?.name).toBe('Rabu');
    expect(result.clock).toBe('10:15');
  });

  it('previews next weekday schedule at 18:00+ from Sunday through Thursday', () => {
    // Monday 2026-04-13 18:00 -> Tuesday
    const monEvening = new Date(2026, 3, 13, 18, 0, 0);
    const monResult = resolveTodaySchedule(monEvening);
    expect(monResult.isToday).toBe(false);
    expect(monResult.targetDay).toBe(2);
    expect(monResult.daySchedule?.name).toBe('Selasa');
    expect(monResult.shownDate.getDate()).toBe(14);

    // Sunday 2026-04-19 19:30 -> Monday
    const sunEvening = new Date(2026, 3, 19, 19, 30, 0);
    const sunResult = resolveTodaySchedule(sunEvening);
    expect(sunResult.isToday).toBe(false);
    expect(sunResult.targetDay).toBe(1);
    expect(sunResult.daySchedule?.name).toBe('Senin');
    expect(sunResult.shownDate.getDate()).toBe(20);
  });

  it('does not preview Saturday on Friday evening and returns null on weekends', () => {
    // Friday 2026-04-17 20:00 -> stays Friday
    const friEvening = new Date(2026, 3, 17, 20, 0, 0);
    const friResult = resolveTodaySchedule(friEvening);
    expect(friResult.isToday).toBe(true);
    expect(friResult.daySchedule?.name).toBe('Jumat');

    // Saturday 2026-04-18 10:00 -> no schedule
    const sat = new Date(2026, 3, 18, 10, 0, 0);
    const satResult = resolveTodaySchedule(sat);
    expect(satResult.isToday).toBe(true);
    expect(satResult.daySchedule).toBeNull();
  });

  it('calculates clamped lesson progress percentage and formats Indonesian dates', () => {
    expect(calculateLessonProgress('07:00', '09:00', '08:00')).toBe(50);
    expect(calculateLessonProgress('07:00', '09:00', '06:30')).toBe(0);
    expect(calculateLessonProgress('07:00', '09:00', '09:30')).toBe(100);
    expect(formatIndonesianDate(new Date(2026, 3, 13))).toContain('Senin');
  });
});

describe('schedules/timeline', () => {
  it('selects correct bell schedule by weekday name', () => {
    expect(getBellScheduleForDay('Senin')).toBe(mondaySchedule);
    expect(getBellScheduleForDay('Jumat')).toBe(fridaySchedule);
    expect(getBellScheduleForDay('Selasa')).toBe(timeSchedule);
  });

  it('splits lessons across overlapping breaks and includes Jam 0 events', () => {
    // Tuesday: RPL-PTGM 07:00-14:15 spans breaks at 09:00-09:30 and 11:30-12:30
    const tuesdayItems = buildTimelineItems(scheduleData[1], timeSchedule);
    const lessonItems = tuesdayItems.filter((item) => item.type === 'lesson');
    const breakItems = tuesdayItems.filter((item) => item.type === 'break');

    expect(breakItems).toHaveLength(2);
    expect(lessonItems.map((i) => i.displayTime)).toEqual([
      'Jam 1-3',
      'Jam 4-6',
      'Jam 7-9',
      'Jam 10-11',
    ]);

    // Monday includes Jam 0/Apel/Upacara event + non-overlapping breaks
    const mondayItems = buildTimelineItems(scheduleData[0], mondaySchedule);
    expect(mondayItems[0]).toMatchObject({
      type: 'event',
      startTime: '07:00',
    });
    expect(mondayItems.filter((i) => i.type === 'break')).toHaveLength(2);
  });

  it('derives schedule stats and formats countdown strings', () => {
    const stats = getScheduleStats(scheduleData);
    expect(stats.count).toBeGreaterThan(0);
    expect(stats.range).toBe('07:00 - 15:25 WIB');

    const now = new Date(2026, 3, 13, 8, 58, 30);
    expect(formatCountdown('09:00', now)).toBe('1m 30d');
    expect(formatCountdown('10:00', now)).toBe('1j 1m 30d');
    expect(formatCountdown('08:59', now)).toBe('30d');
    expect(formatCountdown('08:00', now)).toBeNull();
  });
});
