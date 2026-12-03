import { toDateStr, wibHour } from '@be/lib/utils';
import { checkinsTable, db, habitJournalsTable } from '@xirpl/db';
import { applyMonthBonus, computeDayScore, isBonusMonth } from '@xirpl/shared';
import { and, between, gte, inArray } from 'drizzle-orm';
import { User } from '../user/service';

type JournalRow = typeof habitJournalsTable.$inferSelect;

const DAY_MS = 86_400_000;
const RETRO = 180; // streak window in days

/** Late if check-in minute in WIB is at/after this, per type: 07:01 / 06:01. */
const LATE_MINUTES: Record<'school' | 'morning', number> = {
  school: 7 * 60 + 1,
  morning: 6 * 60 + 1,
};
const isLate = (at: Date | null, type: 'school' | 'morning') =>
  !!at && wibHour(at) * 60 + at.getUTCMinutes() >= LATE_MINUTES[type];

/** `YYYY-MM` -> inclusive `{ first, last }` bounds of that month. */
const monthBounds = (month: string) => {
  const [y = 0, m = 0] = month.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  return {
    first: `${month}-01`,
    last: `${month}-${String(last).padStart(2, '0')}`,
  };
};

/** Days of `month` that count toward the target: the whole bonus month, else elapsed. */
const elapsedDays = (month: string) => {
  const [y = 0, m = 0] = month.split('-').map(Number);
  const full = new Date(y, m, 0).getDate();
  // Bonus month: every day is open, so the target stays the full 30 x 100.
  if (isBonusMonth(month)) return full;
  const today = toDateStr();
  if (month > today.slice(0, 7)) return 0;
  return month === today.slice(0, 7)
    ? Math.min(full, Number(today.slice(8, 10)))
    : full;
};

export const Leaderboard = {
  /**
   * Students ranked by monthly points — every finished module is worth 25 per
   * day, so a perfect day earns 100 — each with their current streak.
   */
  async getBoard(month: string) {
    const students = await User.getStudents();
    const ids = students.map((s) => s.id);
    const today = toDateStr();
    const { first, last } = monthBounds(month);
    const retroStart = toDateStr(
      new Date(new Date(`${today}T00:00:00`).getTime() - (RETRO - 1) * DAY_MS),
    );

    const [jrows, crows, hrows] = await Promise.all([
      ids.length
        ? db
            .select()
            .from(habitJournalsTable)
            .where(
              and(
                inArray(habitJournalsTable.user_id, ids),
                between(habitJournalsTable.date, first, last),
              ),
            )
        : [],
      ids.length
        ? db
            .select({
              date: checkinsTable.date,
              user_id: checkinsTable.user_id,
              checked_in_at: checkinsTable.checked_in_at,
              type: checkinsTable.type,
            })
            .from(checkinsTable)
            .where(
              and(
                inArray(checkinsTable.user_id, ids),
                between(checkinsTable.date, first, last),
              ),
            )
        : [],
      ids.length
        ? db
            .select({
              user_id: checkinsTable.user_id,
              date: checkinsTable.date,
              checked_in_at: checkinsTable.checked_in_at,
              type: checkinsTable.type,
            })
            .from(checkinsTable)
            .where(
              and(
                inArray(checkinsTable.user_id, ids),
                gte(checkinsTable.date, retroStart),
              ),
            )
        : [],
    ]);

    const jByUser = new Map<string, Map<string, JournalRow>>();
    for (const r of jrows) {
      if (!jByUser.has(r.user_id)) jByUser.set(r.user_id, new Map());
      jByUser.get(r.user_id)!.set(r.date, r);
    }
    const cByUser = new Map<
      string,
      Map<
        string,
        {
          date: string;
          checked_in_at: Date | null;
          type: 'school' | 'morning';
        }
      >
    >();
    for (const r of crows) {
      if (!cByUser.has(r.user_id)) cByUser.set(r.user_id, new Map());
      cByUser.get(r.user_id)!.set(r.date, r);
    }
    const onTimeByUser = new Map<string, Set<string>>();
    for (const r of hrows) {
      if (isLate(r.checked_in_at, r.type)) continue;
      if (!onTimeByUser.has(r.user_id)) onTimeByUser.set(r.user_id, new Set());
      onTimeByUser.get(r.user_id)!.add(r.date);
    }

    const cap = elapsedDays(month);
    const todayMs = new Date(`${today}T00:00:00`).getTime();

    const entries = students.map((s) => {
      const journals = jByUser.get(s.id) ?? new Map();
      const checkins = cByUser.get(s.id) ?? new Map();
      let points = 0;
      for (let d = 1; d <= cap; d++) {
        const date = `${month}-${String(d).padStart(2, '0')}`;
        const sScore = computeDayScore(journals.get(date), checkins.get(date));
        points += sScore.total;
      }
      points = applyMonthBonus(points, month);

      // Same semantics as Checkins.getStreak: consecutive on-time days ending
      // at the most recent on-time check-in.
      const set = onTimeByUser.get(s.id) ?? new Set();
      const done: boolean[] = [];
      for (let i = 0; i < RETRO; i++)
        done.push(set.has(toDateStr(new Date(todayMs - i * DAY_MS))));
      let streak = 0;
      for (let i = done[0] ? 0 : 1; i < done.length && done[i]; i++) streak++;

      return {
        user_id: s.id,
        nis: s.nis,
        name: s.name,
        avatar_url: s.avatar_url,
        streak,
        points,
      };
    });

    entries.sort(
      (a, b) => b.points - a.points || b.streak - a.streak || a.nis - b.nis,
    );
    return { month, entries: entries.map((e, i) => ({ ...e, rank: i + 1 })) };
  },
};
