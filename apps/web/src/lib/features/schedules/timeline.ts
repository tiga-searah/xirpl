import {
  type Day,
  fridaySchedule,
  type Lesson,
  mondaySchedule,
  type TimeSlot,
  timeSchedule,
} from '#lib/constants/subject-schedule.ts';

export type TimelineItem =
  | {
      type: 'lesson';
      data: Lesson;
      startTime: string;
      displayTime?: string;
    }
  | {
      type: 'break';
      data: TimeSlot;
      startTime: string;
    }
  | {
      type: 'event';
      data: TimeSlot;
      startTime: string;
    };

export const WEEKDAY_NAMES = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
] as const;

export function getBellScheduleForDay(dayName: string): TimeSlot[] {
  if (dayName === 'Senin') return mondaySchedule;
  if (dayName === 'Jumat') return fridaySchedule;
  return timeSchedule;
}

export function getScheduleStats(days: Day[]): {
  count: number;
  range: string;
} {
  const all = days.flatMap((d) => d.lessons);
  const subjects = new Set(all.map((l) => l.subject));
  const start = all.reduce(
    (min, l) => (l.startTime.localeCompare(min) < 0 ? l.startTime : min),
    '23:59',
  );
  const end = all.reduce(
    (max, l) => (l.endTime.localeCompare(max) > 0 ? l.endTime : max),
    '00:00',
  );
  return { count: subjects.size, range: `${start} - ${end} WIB` };
}

export function getClassPeriodsInRange(
  schedule: TimeSlot[],
  startTime: string,
  endTime: string,
): TimeSlot[] {
  const classPeriods = schedule.filter(
    (slot) => slot.type === 'class' && slot.period.startsWith('Jam'),
  );
  return classPeriods.filter(
    (period) => period.start >= startTime && period.end <= endTime,
  );
}

export function formatClassPeriods(periods: TimeSlot[]): string {
  if (periods.length === 0) return '';
  if (periods.length === 1) return periods[0].period;

  const firstNum = periods[0].period.replace('Jam ', '');
  const lastNum = periods[periods.length - 1].period.replace('Jam ', '');
  return `Jam ${firstNum}-${lastNum}`;
}

export function buildTimelineItems(
  todaySchedule: Day | undefined,
  currentSchedule: TimeSlot[],
): TimelineItem[] {
  if (!todaySchedule) return [];

  const breaks = currentSchedule.filter((slot) => slot.type === 'break');
  const events = currentSchedule.filter((slot) => slot.type === 'event');
  const finalItems: TimelineItem[] = [];

  for (const lesson of todaySchedule.lessons) {
    const overlappingBreaks = breaks.filter(
      (b) => b.start < lesson.endTime && b.end > lesson.startTime,
    );

    if (overlappingBreaks.length === 0) {
      const periods = getClassPeriodsInRange(
        currentSchedule,
        lesson.startTime,
        lesson.endTime,
      );
      finalItems.push({
        type: 'lesson',
        data: lesson,
        startTime: lesson.startTime,
        displayTime: formatClassPeriods(periods),
      });
    } else {
      overlappingBreaks.sort((a, b) => a.start.localeCompare(b.start));

      let currentStart = lesson.startTime;

      for (const breakSlot of overlappingBreaks) {
        if (currentStart < breakSlot.start) {
          const periods = getClassPeriodsInRange(
            currentSchedule,
            currentStart,
            breakSlot.start,
          );
          finalItems.push({
            type: 'lesson',
            data: {
              ...lesson,
              startTime: currentStart,
              endTime: breakSlot.start,
            },
            startTime: currentStart,
            displayTime: formatClassPeriods(periods),
          });
        }

        finalItems.push({
          type: 'break',
          data: breakSlot,
          startTime: breakSlot.start,
        });

        currentStart = breakSlot.end;
      }

      if (currentStart < lesson.endTime) {
        const periods = getClassPeriodsInRange(
          currentSchedule,
          currentStart,
          lesson.endTime,
        );
        finalItems.push({
          type: 'lesson',
          data: {
            ...lesson,
            startTime: currentStart,
            endTime: lesson.endTime,
          },
          startTime: currentStart,
          displayTime: formatClassPeriods(periods),
        });
      }
    }
  }

  for (const breakSlot of breaks) {
    const isOverlapping = todaySchedule.lessons.some(
      (lesson) =>
        breakSlot.start < lesson.endTime && breakSlot.end > lesson.startTime,
    );

    if (!isOverlapping) {
      finalItems.push({
        type: 'break',
        data: breakSlot,
        startTime: breakSlot.start,
      });
    }
  }

  for (const eventSlot of events) {
    finalItems.push({
      type: 'event',
      data: eventSlot,
      startTime: eventSlot.start,
    });
  }

  finalItems.sort((a, b) => a.startTime.localeCompare(b.startTime));

  return finalItems;
}

export function formatCountdown(endTime: string, now: Date): string | null {
  const [hours, minutes] = endTime.split(':').map(Number);
  const end = new Date(now);
  end.setHours(hours ?? 0, minutes ?? 0, 0, 0);

  const diff = end.getTime() - now.getTime();
  if (diff <= 0) return null;

  const totalMinutes = Math.floor(diff / 60000);
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const secs = Math.floor((diff % 60000) / 1000);

  if (hrs > 0) {
    return `${hrs}j ${mins}m ${secs}d`;
  }
  if (mins > 0) {
    return `${mins}m ${secs}d`;
  }
  return `${secs}d`;
}
