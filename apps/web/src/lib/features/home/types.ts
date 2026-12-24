import type { Treaty } from '@elysia/eden';
import type { api } from '#lib/api/client.js';

export type CheckinTodayData = Treaty.Data<
	typeof api.checkins.today.get
>['data'];

export type CheckinRecord = NonNullable<CheckinTodayData['checkin']>;

export type StreakAlert = CheckinTodayData['streakAlert'];

export type JournalTodayData = Treaty.Data<
	typeof api.journals.today.get
>['data'];

export type LessonScheduleItem = Treaty.Data<
	typeof api.schedules.lessons.get
>['data'][number];

export type DayOfWeek = LessonScheduleItem['day'];

export type AssignmentSummaryItem = Treaty.Data<
	typeof api.assignments.get
>['data']['items'][number];

export type QuestItem = Treaty.Data<
	typeof api.gamification.quests.get
>['data'][number];

export type AnnouncementSummaryItem = Treaty.Data<
	typeof api.announcements.get
>['data'][number];
