import { defineRelations } from 'drizzle-orm';
import { activities, bazaarOrders } from './schema/activities';
import { albumMedia, albums } from './schema/albums';
import {
	announcementRsvps,
	announcements,
	announcementTodoChecks,
	announcementTodos,
} from './schema/announcements';
import {
	assignmentRecipients,
	assignmentSubmissions,
	assignments,
} from './schema/assignments';
import {
	classPositions,
	oauthAccounts,
	sessions,
	userPermissions,
	userSettings,
	users,
} from './schema/auth';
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

export const relations = defineRelations(
	{
		users,
		userPermissions,
		userSettings,
		oauthAccounts,
		sessions,
		classPositions,
		userDecorations,
		userBadges,
		userAchievements,
		userQuests,
		userStats,
		events,
		leaderboardSnapshots,
		holidays,
		checkins,
		xpLogs,
		journals,
		journalWorshipEntries,
		journalExerciseEntries,
		journalStudyEntries,
		assignments,
		assignmentRecipients,
		assignmentSubmissions,
		announcements,
		announcementTodos,
		announcementTodoChecks,
		announcementRsvps,
		pushTokens,
		notifications,
		treasurySettings,
		treasuryWeekOverrides,
		treasuryTransactions,
		treasuryDues,
		treasuryDueAllocations,
		albums,
		albumMedia,
		scheduleSlots,
		lessonSchedules,
		dutySchedules,
		activities,
		bazaarOrders,
	},
	(r) => ({
		users: {
			permissions: r.many.userPermissions({
				from: r.users.id,
				to: r.userPermissions.userId,
			}),
			oauthAccounts: r.many.oauthAccounts({
				from: r.users.id,
				to: r.oauthAccounts.userId,
			}),
			sessions: r.many.sessions({
				from: r.users.id,
				to: r.sessions.userId,
			}),
			decorations: r.many.userDecorations({
				from: r.users.id,
				to: r.userDecorations.userId,
			}),
			badges: r.many.userBadges({
				from: r.users.id,
				to: r.userBadges.userId,
			}),
			achievements: r.many.userAchievements({
				from: r.users.id,
				to: r.userAchievements.userId,
			}),
			quests: r.many.userQuests({
				from: r.users.id,
				to: r.userQuests.userId,
			}),
			stats: r.one.userStats({
				from: r.users.id,
				to: r.userStats.userId,
			}),
			settings: r.one.userSettings({
				from: r.users.id,
				to: r.userSettings.userId,
			}),
			createdEvents: r.many.events({
				from: r.users.id,
				to: r.events.createdBy,
			}),
			leaderboardSnapshots: r.many.leaderboardSnapshots({
				from: r.users.id,
				to: r.leaderboardSnapshots.userId,
			}),
			checkins: r.many.checkins({
				from: r.users.id,
				to: r.checkins.userId,
			}),
			xpLogs: r.many.xpLogs({
				from: r.users.id,
				to: r.xpLogs.userId,
			}),
			createdHolidays: r.many.holidays({
				from: r.users.id,
				to: r.holidays.createdBy,
			}),
			journals: r.many.journals({
				from: r.users.id,
				to: r.journals.userId,
			}),
			createdAssignments: r.many.assignments({
				from: r.users.id,
				to: r.assignments.createdBy,
			}),
			assignmentSubmissions: r.many.assignmentSubmissions({
				from: r.users.id,
				to: r.assignmentSubmissions.userId,
			}),
			assignedAssignments: r.many.assignmentRecipients({
				from: r.users.id,
				to: r.assignmentRecipients.userId,
			}),
			createdAnnouncements: r.many.announcements({
				from: r.users.id,
				to: r.announcements.createdBy,
			}),
			announcementTodoChecks: r.many.announcementTodoChecks({
				from: r.users.id,
				to: r.announcementTodoChecks.userId,
			}),
			announcementRsvps: r.many.announcementRsvps({
				from: r.users.id,
				to: r.announcementRsvps.userId,
			}),
			pushTokens: r.many.pushTokens({
				from: r.users.id,
				to: r.pushTokens.userId,
			}),
			notifications: r.many.notifications({
				from: r.users.id,
				to: r.notifications.userId,
			}),
			createdAlbums: r.many.albums({
				from: r.users.id,
				to: r.albums.createdBy,
			}),
			uploadedAlbumMedia: r.many.albumMedia({
				from: r.users.id,
				to: r.albumMedia.uploadedBy,
			}),
			dutySchedules: r.many.dutySchedules({
				from: r.users.id,
				to: r.dutySchedules.userId,
			}),
			taughtLessons: r.many.lessonSchedules({
				from: r.users.id,
				to: r.lessonSchedules.teacherId,
			}),
			createdActivities: r.many.activities({
				from: r.users.id,
				to: r.activities.createdBy,
			}),
			recordedBazaarOrders: r.many.bazaarOrders({
				from: r.users.id,
				to: r.bazaarOrders.recordedBy,
			}),
			recordedTreasuryTransactions: r.many.treasuryTransactions({
				from: r.users.id,
				to: r.treasuryTransactions.recordedBy,
			}),
			treasuryTransactions: r.many.treasuryTransactions({
				from: r.users.id,
				to: r.treasuryTransactions.userId,
			}),
			treasuryDues: r.many.treasuryDues({
				from: r.users.id,
				to: r.treasuryDues.userId,
			}),
			classPositions: r.many.classPositions({
				from: r.users.id,
				to: r.classPositions.userId,
			}),
			updatedTreasuryWeekOverrides: r.many.treasuryWeekOverrides({
				from: r.users.id,
				to: r.treasuryWeekOverrides.updatedBy,
			}),
		},
		classPositions: {
			user: r.one.users({
				from: r.classPositions.userId,
				to: r.users.id,
			}),
			parent: r.one.classPositions({
				from: r.classPositions.parentId,
				to: r.classPositions.id,
			}),
			children: r.many.classPositions({
				from: r.classPositions.id,
				to: r.classPositions.parentId,
			}),
		},
		userPermissions: {
			user: r.one.users({
				from: r.userPermissions.userId,
				to: r.users.id,
			}),
		},
		oauthAccounts: {
			user: r.one.users({
				from: r.oauthAccounts.userId,
				to: r.users.id,
			}),
		},
		sessions: {
			user: r.one.users({
				from: r.sessions.userId,
				to: r.users.id,
			}),
		},
		userDecorations: {
			user: r.one.users({
				from: r.userDecorations.userId,
				to: r.users.id,
			}),
		},
		userBadges: {
			user: r.one.users({
				from: r.userBadges.userId,
				to: r.users.id,
			}),
		},
		userAchievements: {
			user: r.one.users({
				from: r.userAchievements.userId,
				to: r.users.id,
			}),
		},
		userQuests: {
			user: r.one.users({
				from: r.userQuests.userId,
				to: r.users.id,
			}),
		},
		userStats: {
			user: r.one.users({
				from: r.userStats.userId,
				to: r.users.id,
			}),
		},
		events: {
			creator: r.one.users({
				from: r.events.createdBy,
				to: r.users.id,
			}),
		},
		leaderboardSnapshots: {
			user: r.one.users({
				from: r.leaderboardSnapshots.userId,
				to: r.users.id,
			}),
		},
		holidays: {
			creator: r.one.users({
				from: r.holidays.createdBy,
				to: r.users.id,
			}),
		},
		checkins: {
			user: r.one.users({
				from: r.checkins.userId,
				to: r.users.id,
			}),
		},
		xpLogs: {
			user: r.one.users({
				from: r.xpLogs.userId,
				to: r.users.id,
			}),
		},
		journals: {
			user: r.one.users({
				from: r.journals.userId,
				to: r.users.id,
			}),
			checkin: r.one.checkins({
				from: r.journals.checkinId,
				to: r.checkins.id,
			}),
			worshipEntries: r.many.journalWorshipEntries({
				from: r.journals.id,
				to: r.journalWorshipEntries.journalId,
			}),
			exerciseEntry: r.one.journalExerciseEntries({
				from: r.journals.id,
				to: r.journalExerciseEntries.journalId,
			}),
			studyEntry: r.one.journalStudyEntries({
				from: r.journals.id,
				to: r.journalStudyEntries.journalId,
			}),
		},
		journalWorshipEntries: {
			journal: r.one.journals({
				from: r.journalWorshipEntries.journalId,
				to: r.journals.id,
			}),
		},
		journalExerciseEntries: {
			journal: r.one.journals({
				from: r.journalExerciseEntries.journalId,
				to: r.journals.id,
			}),
		},
		journalStudyEntries: {
			journal: r.one.journals({
				from: r.journalStudyEntries.journalId,
				to: r.journals.id,
			}),
		},
		assignments: {
			creator: r.one.users({
				from: r.assignments.createdBy,
				to: r.users.id,
			}),
			recipients: r.many.assignmentRecipients({
				from: r.assignments.id,
				to: r.assignmentRecipients.assignmentId,
			}),
			submissions: r.many.assignmentSubmissions({
				from: r.assignments.id,
				to: r.assignmentSubmissions.assignmentId,
			}),
		},
		assignmentRecipients: {
			assignment: r.one.assignments({
				from: r.assignmentRecipients.assignmentId,
				to: r.assignments.id,
			}),
			user: r.one.users({
				from: r.assignmentRecipients.userId,
				to: r.users.id,
			}),
		},
		assignmentSubmissions: {
			assignment: r.one.assignments({
				from: r.assignmentSubmissions.assignmentId,
				to: r.assignments.id,
			}),
			user: r.one.users({
				from: r.assignmentSubmissions.userId,
				to: r.users.id,
			}),
		},
		announcements: {
			creator: r.one.users({
				from: r.announcements.createdBy,
				to: r.users.id,
			}),
			todos: r.many.announcementTodos({
				from: r.announcements.id,
				to: r.announcementTodos.announcementId,
			}),
			rsvps: r.many.announcementRsvps({
				from: r.announcements.id,
				to: r.announcementRsvps.announcementId,
			}),
		},
		announcementTodos: {
			announcement: r.one.announcements({
				from: r.announcementTodos.announcementId,
				to: r.announcements.id,
			}),
			checks: r.many.announcementTodoChecks({
				from: r.announcementTodos.id,
				to: r.announcementTodoChecks.todoId,
			}),
		},
		announcementTodoChecks: {
			todo: r.one.announcementTodos({
				from: r.announcementTodoChecks.todoId,
				to: r.announcementTodos.id,
			}),
			user: r.one.users({
				from: r.announcementTodoChecks.userId,
				to: r.users.id,
			}),
		},
		announcementRsvps: {
			announcement: r.one.announcements({
				from: r.announcementRsvps.announcementId,
				to: r.announcements.id,
			}),
			user: r.one.users({
				from: r.announcementRsvps.userId,
				to: r.users.id,
			}),
		},
		pushTokens: {
			user: r.one.users({
				from: r.pushTokens.userId,
				to: r.users.id,
			}),
		},
		notifications: {
			user: r.one.users({
				from: r.notifications.userId,
				to: r.users.id,
			}),
		},
		treasurySettings: {
			updater: r.one.users({
				from: r.treasurySettings.updatedBy,
				to: r.users.id,
			}),
		},
		treasuryWeekOverrides: {
			updater: r.one.users({
				from: r.treasuryWeekOverrides.updatedBy,
				to: r.users.id,
			}),
		},
		treasuryTransactions: {
			student: r.one.users({
				from: r.treasuryTransactions.userId,
				to: r.users.id,
			}),
			recorder: r.one.users({
				from: r.treasuryTransactions.recordedBy,
				to: r.users.id,
			}),
			allocations: r.many.treasuryDueAllocations({
				from: r.treasuryTransactions.id,
				to: r.treasuryDueAllocations.transactionId,
			}),
		},
		treasuryDues: {
			user: r.one.users({
				from: r.treasuryDues.userId,
				to: r.users.id,
			}),
			allocations: r.many.treasuryDueAllocations({
				from: r.treasuryDues.id,
				to: r.treasuryDueAllocations.dueId,
			}),
		},
		treasuryDueAllocations: {
			transaction: r.one.treasuryTransactions({
				from: r.treasuryDueAllocations.transactionId,
				to: r.treasuryTransactions.id,
			}),
			due: r.one.treasuryDues({
				from: r.treasuryDueAllocations.dueId,
				to: r.treasuryDues.id,
			}),
		},
		albums: {
			creator: r.one.users({
				from: r.albums.createdBy,
				to: r.users.id,
			}),
			media: r.many.albumMedia({
				from: r.albums.id,
				to: r.albumMedia.albumId,
			}),
		},
		albumMedia: {
			album: r.one.albums({
				from: r.albumMedia.albumId,
				to: r.albums.id,
			}),
			uploader: r.one.users({
				from: r.albumMedia.uploadedBy,
				to: r.users.id,
			}),
		},
		scheduleSlots: {
			updater: r.one.users({
				from: r.scheduleSlots.updatedBy,
				to: r.users.id,
			}),
		},
		lessonSchedules: {
			teacher: r.one.users({
				from: r.lessonSchedules.teacherId,
				to: r.users.id,
			}),
			updater: r.one.users({
				from: r.lessonSchedules.updatedBy,
				to: r.users.id,
			}),
		},
		dutySchedules: {
			user: r.one.users({
				from: r.dutySchedules.userId,
				to: r.users.id,
			}),
			updater: r.one.users({
				from: r.dutySchedules.updatedBy,
				to: r.users.id,
			}),
		},
		activities: {
			creator: r.one.users({
				from: r.activities.createdBy,
				to: r.users.id,
			}),
			bazaarOrders: r.many.bazaarOrders({
				from: r.activities.id,
				to: r.bazaarOrders.activityId,
			}),
		},
		bazaarOrders: {
			activity: r.one.activities({
				from: r.bazaarOrders.activityId,
				to: r.activities.id,
			}),
			recorder: r.one.users({
				from: r.bazaarOrders.recordedBy,
				to: r.users.id,
			}),
		},
	}),
);
