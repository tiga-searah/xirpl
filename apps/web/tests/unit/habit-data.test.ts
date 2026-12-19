import { afterEach, describe, expect, it } from 'bun:test';
import {
  ADMIN_ROLES,
  isAdminRole,
  isSidebarAdminRole,
  SIDEBAR_ADMIN_ROLES,
} from '#lib/constants/habit-admin.ts';
import {
  attendanceCopy,
  attendanceWindow,
  averageScore,
  checkinType,
  dailySeries,
  dayOf,
  emptyJournal,
  fmtDate,
  fmtMonth,
  isLateCheck,
  isWakeDay,
  isWeekend,
  lateLabel,
  level,
  levelsByDay,
  moduleStatus,
  parseDate,
  scoreLevel,
  setHolidays,
  streakForCheckStatus,
  toJournalBody,
  totalScore,
} from '#lib/constants/habit-data.ts';
import type { Check } from '#lib/types/habit.ts';

afterEach(() => {
  setHolidays([]);
});

describe('habit-data date and holiday helpers', () => {
  it('formats and parses YYYY-MM-DD and YYYY-MM cleanly', () => {
    const d = new Date(2026, 3, 7);
    expect(fmtDate(d)).toBe('2026-04-07');
    expect(fmtMonth(d)).toBe('2026-04');
    expect(dayOf('2026-04-07')).toBe(7);

    const parsed = parseDate('2026-04-07');
    expect(parsed?.getFullYear()).toBe(2026);
    expect(parsed?.getMonth()).toBe(3);
    expect(parsed?.getDate()).toBe(7);

    expect(parseDate('2026-02-30')).toBeNull();
    expect(parseDate('not-a-date')).toBeNull();
    expect(parseDate(null)).toBeNull();
  });

  it('distinguishes weekends and registered holidays as wake days', () => {
    const monday = new Date(2026, 3, 13);
    const saturday = new Date(2026, 3, 18);
    expect(isWeekend(monday)).toBe(false);
    expect(isWeekend(saturday)).toBe(true);
    expect(isWakeDay(monday)).toBe(false);
    expect(isWakeDay(saturday)).toBe(true);
    expect(checkinType(monday)).toBe('school');
    expect(checkinType(saturday)).toBe('morning');

    setHolidays(['2026-04-13']);
    expect(isWakeDay(monday)).toBe(true);
    expect(checkinType(monday)).toBe('morning');
    expect(attendanceCopy(monday).title).toBe('Bangun Pagi');
  });

  it('evaluates attendanceWindow and lateLabel thresholds', () => {
    expect(attendanceWindow(new Date(2026, 3, 13, 5, 59))).toBe('closed');
    expect(attendanceWindow(new Date(2026, 3, 13, 6, 0))).toBe('open');
    expect(attendanceWindow(new Date(2026, 3, 13, 7, 0))).toBe('open');
    expect(attendanceWindow(new Date(2026, 3, 13, 7, 1))).toBe('late');

    // Weekend stays open at 05:00
    expect(attendanceWindow(new Date(2026, 3, 18, 5, 0))).toBe('open');

    expect(lateLabel(new Date(2026, 3, 13, 7, 10))).toBe('Terlambat');
    expect(lateLabel(new Date(2026, 3, 18, 6, 15))).toBe('Kesiangan');
    expect(lateLabel(new Date(2026, 3, 18, 15, 0))).toBe('Kesorean');
    expect(lateLabel(new Date(2026, 3, 18, 18, 0))).toBe('Kemalaman');
  });

  it('checks isLateCheck and streakForCheckStatus accurately', () => {
    const makeCheck = (
      date: string,
      time: string | null,
      type: 'school' | 'morning' = 'school',
    ): Check => ({
      date,
      type,
      checked_in_at: time ? new Date(`${date}T${time}:00`) : null,
      checked_out_at: null,
      is_checked: !!time,
    });

    expect(isLateCheck(null)).toBe(false);
    expect(isLateCheck(makeCheck('2026-04-13', '07:00', 'school'))).toBe(false);
    expect(isLateCheck(makeCheck('2026-04-13', '07:01', 'school'))).toBe(true);
    expect(isLateCheck(makeCheck('2026-04-18', '06:00', 'morning'))).toBe(
      false,
    );
    expect(isLateCheck(makeCheck('2026-04-18', '06:01', 'morning'))).toBe(true);

    const streak = streakForCheckStatus(
      { streak: 5, since: '2026-04-09' },
      [
        makeCheck('2026-04-10', '07:05', 'school'), // late breaks streak
        makeCheck('2026-04-11', '05:50', 'morning'),
        makeCheck('2026-04-12', '05:55', 'morning'),
        makeCheck('2026-04-13', '06:45', 'school'),
      ],
      new Date(2026, 3, 13, 8, 0),
    );
    expect(streak).toEqual({ streak: 3, since: '2026-04-13' });
  });

  it('computes module status, levels, averages, and journal trimming', () => {
    const j = emptyJournal();
    j.prayed_dhuha = true;
    j.prayed_tahajud = true;
    j.prayed_qabliyah_fajr = true;
    j.prayed_badiyah_isya = true;
    j.did_sport = true;
    j.sport_type = '  Lari  ';
    j.sport_duration = 30;
    j.sport_proof_url = 'proof.jpg';
    j.sport_skip_reason = '   ';
    j.did_study = false;
    j.study_skip_reason = '  Sakit ';

    const check: Check = {
      date: '2026-04-13',
      type: 'school',
      checked_in_at: new Date('2026-04-13T06:30:00'),
      checked_out_at: null,
      is_checked: true,
    };

    expect(moduleStatus(j, check)).toEqual({
      ibadah: true,
      hadir: true,
      olahraga: true,
      belajar: false,
    });
    expect(level(j, check)).toBe(3);

    const trimmed = toJournalBody(j, '2026-04-13');
    expect(trimmed.date).toBe('2026-04-13');
    expect(trimmed.sport_type).toBe('Lari');
    expect(trimmed.sport_skip_reason).toBeNull();
    expect(trimmed.study_skip_reason).toBe('Sakit');

    expect(scoreLevel(0)).toBe(0);
    expect(scoreLevel(35)).toBe(1);
    expect(scoreLevel(50)).toBe(2);
    expect(scoreLevel(75)).toBe(3);
    expect(scoreLevel(100)).toBe(4);

    const scores = [
      { date: '2026-04-01', score: 100 },
      { date: '2026-04-02', score: 50 },
    ];
    expect(levelsByDay(scores).get(1)).toBe(4);
    expect(levelsByDay(scores).get(2)).toBe(2);
    expect(dailySeries(scores)).toEqual([
      { day: 1, value: 100 },
      { day: 2, value: 50 },
    ]);
    expect(averageScore(scores)).toBe(75);
    expect(totalScore(scores)).toBe(150);
  });
});

describe('habit-admin role checks', () => {
  it('enforces strict ADMIN_ROLES while allowing class leaders in SIDEBAR_ADMIN_ROLES', () => {
    expect(ADMIN_ROLES).toEqual(['developer', 'teacher', 'homeroom_teacher']);
    expect(SIDEBAR_ADMIN_ROLES).toEqual([
      'developer',
      'teacher',
      'homeroom_teacher',
      'leader',
      'vice_leader',
    ]);

    expect(isAdminRole('developer')).toBe(true);
    expect(isAdminRole('teacher')).toBe(true);
    expect(isAdminRole('homeroom_teacher')).toBe(true);
    expect(isAdminRole('leader')).toBe(false);
    expect(isAdminRole('vice_leader')).toBe(false);
    expect(isAdminRole('student')).toBe(false);

    expect(isSidebarAdminRole('leader')).toBe(true);
    expect(isSidebarAdminRole('vice_leader')).toBe(true);
    expect(isSidebarAdminRole('student')).toBe(false);
    expect(isSidebarAdminRole(null)).toBe(false);
  });
});
