import { createSelectSchema } from 'drizzle-orm/typebox';
import { activities, bazaarOrders } from './schema/activities';
import { albumMedia, albums } from './schema/albums';
import {
	announcementRsvps,
	announcements,
	announcementTodoChecks,
	announcementTodos,
} from './schema/announcements';
import {
	type AssignmentAttachment as AssignmentAttachmentType,
	assignmentSubmissions,
	assignments,
} from './schema/assignments';
import { classPositions, sessions, userSettings, users } from './schema/auth';
import { checkins, holidays } from './schema/checkins';
import {
	events,
	leaderboardSnapshots,
	userAchievements,
	userBadges,
	userDecorations,
	userQuests,
	userStats,
	xpLogs,
} from './schema/gamification';
import {
	journalExerciseEntries,
	journalStudyEntries,
	journals,
	journalWorshipEntries,
} from './schema/journals';
import { notifications, pushTokens } from './schema/notifications';
import {
	dutySchedules,
	lessonSchedules,
	scheduleSlots,
} from './schema/schedules';
import {
	treasuryDueAllocations,
	treasuryDues,
	treasurySettings,
	treasuryTransactions,
	treasuryWeekOverrides,
} from './schema/treasury';

export const userSelectSchema = createSelectSchema(users);
export const sessionSelectSchema = createSelectSchema(sessions);
export const classPositionSelectSchema = createSelectSchema(classPositions);
export const userSettingsSelectSchema = createSelectSchema(userSettings);
export const userDecorationSelectSchema = createSelectSchema(userDecorations);
export const userBadgeSelectSchema = createSelectSchema(userBadges);
export const userAchievementSelectSchema = createSelectSchema(userAchievements);
export const userQuestSelectSchema = createSelectSchema(userQuests);
export const userStatsSelectSchema = createSelectSchema(userStats);
export const eventSelectSchema = createSelectSchema(events);
export const leaderboardSnapshotSelectSchema =
	createSelectSchema(leaderboardSnapshots);
export const holidaySelectSchema = createSelectSchema(holidays);
export const checkinSelectSchema = createSelectSchema(checkins);
export const xpLogSelectSchema = createSelectSchema(xpLogs);
export const journalSelectSchema = createSelectSchema(journals);
export const journalWorshipEntrySelectSchema = createSelectSchema(
	journalWorshipEntries,
);
export const journalExerciseEntrySelectSchema = createSelectSchema(
	journalExerciseEntries,
);
export const journalStudyEntrySelectSchema =
	createSelectSchema(journalStudyEntries);
export const assignmentSelectSchema = createSelectSchema(assignments);
export const assignmentSubmissionSelectSchema = createSelectSchema(
	assignmentSubmissions,
);
export const announcementSelectSchema = createSelectSchema(announcements);
export const announcementTodoSelectSchema =
	createSelectSchema(announcementTodos);
export const announcementTodoCheckSelectSchema = createSelectSchema(
	announcementTodoChecks,
);
export const announcementRsvpSelectSchema =
	createSelectSchema(announcementRsvps);
export const pushTokenSelectSchema = createSelectSchema(pushTokens);
export const notificationSelectSchema = createSelectSchema(notifications);
export const treasurySettingsSelectSchema =
	createSelectSchema(treasurySettings);
export const treasuryWeekOverrideSelectSchema = createSelectSchema(
	treasuryWeekOverrides,
);
export const treasuryTransactionSelectSchema =
	createSelectSchema(treasuryTransactions);
export const treasuryDueSelectSchema = createSelectSchema(treasuryDues);
export const treasuryDueAllocationSelectSchema = createSelectSchema(
	treasuryDueAllocations,
);
export const albumSelectSchema = createSelectSchema(albums);
export const albumMediaSelectSchema = createSelectSchema(albumMedia);
export const scheduleSlotSelectSchema = createSelectSchema(scheduleSlots);
export const lessonScheduleSelectSchema = createSelectSchema(lessonSchedules);
export const dutyScheduleSelectSchema = createSelectSchema(dutySchedules);
export const activitySelectSchema = createSelectSchema(activities);
export const bazaarOrderSelectSchema = createSelectSchema(bazaarOrders);

export type User = typeof users.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type ClassPosition = typeof classPositions.$inferSelect;
export type UserDecoration = typeof userDecorations.$inferSelect;
export type UserBadge = typeof userBadges.$inferSelect;
export type UserAchievement = typeof userAchievements.$inferSelect;
export type UserQuest = typeof userQuests.$inferSelect;
export type UserStats = typeof userStats.$inferSelect;
export type EventRow = typeof events.$inferSelect;
export type LeaderboardSnapshot = typeof leaderboardSnapshots.$inferSelect;
export type Holiday = typeof holidays.$inferSelect;
export type Checkin = typeof checkins.$inferSelect;
export type XpLog = typeof xpLogs.$inferSelect;
export type Journal = typeof journals.$inferSelect;
export type JournalWorshipEntry = typeof journalWorshipEntries.$inferSelect;
export type JournalExerciseEntry = typeof journalExerciseEntries.$inferSelect;
export type JournalStudyEntry = typeof journalStudyEntries.$inferSelect;
export type Assignment = typeof assignments.$inferSelect;
export type AssignmentSubmission = typeof assignmentSubmissions.$inferSelect;
export type Announcement = typeof announcements.$inferSelect;
export type AnnouncementTodo = typeof announcementTodos.$inferSelect;
export type AnnouncementTodoCheck = typeof announcementTodoChecks.$inferSelect;
export type AnnouncementRsvp = typeof announcementRsvps.$inferSelect;
export type PushToken = typeof pushTokens.$inferSelect;
export type NotificationRow = typeof notifications.$inferSelect;
export type TreasurySettings = typeof treasurySettings.$inferSelect;
export type TreasuryWeekOverride = typeof treasuryWeekOverrides.$inferSelect;
export type TreasuryTransaction = typeof treasuryTransactions.$inferSelect;
export type TreasuryDue = typeof treasuryDues.$inferSelect;
export type TreasuryDueAllocation = typeof treasuryDueAllocations.$inferSelect;
export type Album = typeof albums.$inferSelect;
export type AlbumMedia = typeof albumMedia.$inferSelect;
export type ScheduleSlot = typeof scheduleSlots.$inferSelect;
export type LessonSchedule = typeof lessonSchedules.$inferSelect;
export type DutySchedule = typeof dutySchedules.$inferSelect;
export type Activity = typeof activities.$inferSelect;
export type BazaarOrder = typeof bazaarOrders.$inferSelect;
export type AssignmentAttachment = AssignmentAttachmentType;
