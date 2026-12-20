import { defineRelations } from 'drizzle-orm';
import { oauthAccounts, sessions, userPermissions, users } from './schema/auth';
import { checkins, holidays } from './schema/checkins';
import { userDecorations, xpLogs } from './schema/gamification';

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
	}),
);
