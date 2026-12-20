import { defineRelations } from 'drizzle-orm';
import { assignmentSubmissions, assignments } from './schema/assignments';
import { oauthAccounts, sessions, userPermissions, users } from './schema/auth';
import { checkins, holidays } from './schema/checkins';
import { userDecorations, xpLogs } from './schema/gamification';
import {
	journalExerciseEntries,
	journalStudyEntries,
	journals,
	journalWorshipEntries,
} from './schema/journals';

export const relations = defineRelations(
	{
		users,
		userPermissions,
		oauthAccounts,
		sessions,
		userDecorations,
		holidays,
		checkins,
		xpLogs,
		journals,
		journalWorshipEntries,
		journalExerciseEntries,
		journalStudyEntries,
		assignments,
		assignmentSubmissions,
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
			submissions: r.many.assignmentSubmissions({
				from: r.assignments.id,
				to: r.assignmentSubmissions.assignmentId,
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
	}),
);
