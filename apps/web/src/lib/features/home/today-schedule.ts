import { scheduleData } from '#lib/constants/subject-schedule.ts';
import type { Day } from '#lib/types/schedule.ts';

export interface TodayScheduleState {
  day: number;
  targetDay: number;
  shownDate: Date;
  isToday: boolean;
  daySchedule: Day | null;
  clock: string;
}

export function parseMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export function formatIndonesianDate(d: Date): string {
  return d.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function resolveTodaySchedule(
  now: Date,
  days: Day[] = scheduleData,
): TodayScheduleState {
  const day = now.getDay();
  const hour = now.getHours();

  // 6PM+ show next day's schedule, except Fri/Sat (next day no school).
  // Sunday (getDay()=0) counts too: it previews Monday.
  let targetDay = day;
  let shownDate = now;
  if (hour >= 18 && day <= 4) {
    targetDay = day + 1;
    shownDate = new Date(now);
    shownDate.setDate(shownDate.getDate() + 1);
  }

  const daySchedule =
    targetDay >= 1 && targetDay <= 5 ? (days[targetDay - 1] ?? null) : null;

  return {
    day,
    targetDay,
    shownDate,
    isToday: targetDay === day,
    daySchedule,
    clock: now.toTimeString().slice(0, 5),
  };
}

export function calculateLessonProgress(
  startTime: string,
  endTime: string,
  clock: string,
): number {
  return Math.min(
    100,
    Math.max(
      0,
      ((parseMinutes(clock) - parseMinutes(startTime)) /
        (parseMinutes(endTime) - parseMinutes(startTime) || 1)) *
        100,
    ),
  );
}
