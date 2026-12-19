import type { CheckinsModel } from '@be/modules/checkins/model';
import type { JournalModel } from '@be/modules/journal/model';
import type { LeaderboardModel } from '@be/modules/leaderboard/model';
import type { UserModel } from '@be/modules/user/model';

export type Journal = JournalModel['Journal'];
export type JournalBody = JournalModel['upsertBody'];

/** The three module answer states: yes, no, unanswered. */
export type Answer = Journal['did_sport'];
export type JournalRecap = JournalModel['recapResponse']['data'];
export type JournalStats = JournalModel['statsResponse']['data'];
export type ModuleAverages = JournalRecap['average_score_each'];
export type DayScore = JournalRecap['scores'][number];

export type Check = CheckinsModel['Check'];
export type CheckinType = CheckinsModel['checkInBody']['type'];
export type CheckinRecap = CheckinsModel['recapResponse']['data'];
export type StreakData = CheckinsModel['streakResponse']['data'];

export type LeaderboardEntry =
  LeaderboardModel['response']['data']['entries'][number];

export type AttendanceWindow = 'closed' | 'open' | 'late';
export type ModuleKey = 'ibadah' | 'hadir' | 'olahraga' | 'belajar';

export type Member = UserModel['Student'];
export type AdminRole = Extract<
  Member['role'],
  'developer' | 'teacher' | 'homeroom_teacher'
>;
export type SidebarAdminRole = Extract<
  Member['role'],
  'developer' | 'teacher' | 'homeroom_teacher' | 'leader' | 'vice_leader'
>;

export type ClassSummary = {
  score: number;
  totalScore: number;
  modules: Record<ModuleKey, number>;
  moduleTotals: Record<ModuleKey, number>;
  studentCount: number;
  elapsedDays: number;
  perfect: number;
  streaking: number;
  late: number;
  atRisk: number;
  trend: { day: number; value: number }[];
  buckets: { range: string; count: number }[];
};

export type MemberRow = {
  member: Member;
  score: number;
  totalScore: number;
  modules: Record<ModuleKey, number>;
  moduleTotals?: Record<ModuleKey, number>;
  elapsedDays?: number;
  late: number;
  absent: number;
  present: number;
};

export type MemberDetail = {
  scores: DayScore[];
  series: { day: number; value: number }[];
  levels: Map<number, number>;
  score: number;
  totalScore: number;
  modules: Record<ModuleKey, number>;
  moduleTotals: Record<ModuleKey, number>;
  elapsedDays: number;
  perfect: number;
  tracked: number;
  logged: number;
  late: number;
  absent: number;
  streak: number;
  since: string | null;
};

export type MemberDay = {
  journal: Journal | null;
  check: Check | null;
};
