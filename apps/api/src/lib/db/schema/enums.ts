import { pgEnum } from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', [
	'student',
	'teacher',
	'admin',
]);
export const userGenderEnum = pgEnum('user_gender', ['male', 'female']);
export const decorationTypeEnum = pgEnum('decoration_type', [
	'frame',
	'banner',
	'title',
	'color',
]);
export const holidaySourceEnum = pgEnum('holiday_source', ['api', 'manual']);
export const checkinModeEnum = pgEnum('checkin_mode', [
	'attendance',
	'early_wake',
]);
export const checkinMethodEnum = pgEnum('checkin_method', ['app', 'rfid']);
export const journalTypeEnum = pgEnum('journal_type', ['habit', 'ramadan']);
export const exerciseIntensityEnum = pgEnum('exercise_intensity', [
	'light',
	'medium',
	'heavy',
]);
export const assignmentSourceEnum = pgEnum('assignment_source', [
	'internal',
	'classroom',
]);
export const submissionStatusEnum = pgEnum('submission_status', [
	'pending',
	'done',
]);
export const pushPlatformEnum = pgEnum('push_platform', ['android', 'ios']);
export const treasuryTxTypeEnum = pgEnum('treasury_tx_type', [
	'income',
	'expense',
]);
export const treasuryIncomeSourceEnum = pgEnum('treasury_income_source', [
	'dues',
	'external',
]);
export const dueStatusEnum = pgEnum('due_status', [
	'unpaid',
	'partial',
	'paid',
]);
export const questStatusEnum = pgEnum('quest_status', [
	'active',
	'completed',
	'expired',
]);
export const leaderboardCategoryEnum = pgEnum('leaderboard_category', [
	'xp',
	'assignments',
	'journal',
	'streaks',
]);
export const notificationTypeEnum = pgEnum('notification_type', [
	'announcement',
	'announcement_reminder',
	'checkin_reminder',
	'journal_reminder',
	'badge_awarded',
]);
export const mediaTypeEnum = pgEnum('media_type', ['image', 'video']);
export const dayOfWeekEnum = pgEnum('day_of_week', [
	'monday',
	'tuesday',
	'wednesday',
	'thursday',
	'friday',
	'saturday',
	'sunday',
]);
export const scheduleSlotTypeEnum = pgEnum('schedule_slot_type', [
	'lesson',
	'break',
	'activity',
]);
export const activityStatusEnum = pgEnum('activity_status', [
	'active',
	'archived',
]);
