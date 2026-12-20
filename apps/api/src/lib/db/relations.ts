import { defineRelations } from 'drizzle-orm';
import { oauthAccounts, sessions, userPermissions, users } from './schema/auth';
import { userDecorations } from './schema/gamification';

export const relations = defineRelations(
	{ users, userPermissions, oauthAccounts, sessions, userDecorations },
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
	}),
);
