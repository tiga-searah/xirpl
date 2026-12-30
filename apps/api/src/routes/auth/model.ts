import { t } from 'elysia';
import { sessionSelectSchema, userSelectSchema } from '#lib/db/types';

export const AuthModel = {
	loginBody: t.Object({
		identifier: t.String({
			minLength: 1,
			description: 'User email address or username.',
		}),
		password: t.String({
			minLength: 1,
			description: 'User account password.',
		}),
	}),
	googleQuery: t.Object({
		redirect_to: t.Optional(
			t.String({
				description:
					'Same-origin relative path to redirect to after successful OAuth login.',
			}),
		),
		classroom: t.Optional(
			t.BooleanString({
				description:
					'When true, also requests read-only Google Classroom scopes.',
			}),
		),
	}),
	googleCallbackQuery: t.Object({
		code: t.Optional(
			t.String({ description: 'Authorization code returned by Google.' }),
		),
		state: t.Optional(
			t.String({ description: 'CSRF state token echoed by Google.' }),
		),
		error: t.Optional(
			t.String({ description: 'OAuth error code returned by Google.' }),
		),
	}),
	refreshBody: t.Optional(
		t.Object({
			refreshToken: t.Optional(
				t.String({
					minLength: 1,
					description:
						'Fallback refresh token when the refresh_token cookie is absent.',
				}),
			),
		}),
	),
	sessionParams: t.Object({
		id: t.String({
			format: 'uuid',
			description: 'UUID of the session to revoke.',
		}),
	}),
	publicUser: t.Pick(userSelectSchema, [
		'id',
		'email',
		'username',
		'displayName',
		'role',
		'avatarUrl',
		'deletedAt',
	]),
	sessionItem: t.Intersect([
		t.Pick(sessionSelectSchema, [
			'id',
			'ip',
			'userAgent',
			'expiresAt',
			'refreshedAt',
			'lastUsedAt',
			'createdAt',
		]),
		t.Object({
			isCurrent: t.Boolean(),
		}),
	]),
	loginResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			accessToken: t.String(),
			refreshToken: t.String(),
			expiresIn: t.Number(),
			user: t.Pick(userSelectSchema, [
				'id',
				'email',
				'username',
				'displayName',
				'role',
				'avatarUrl',
				'deletedAt',
			]),
		}),
	}),
	refreshResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			accessToken: t.String(),
			refreshToken: t.String(),
			expiresIn: t.Number(),
		}),
	}),
	logoutResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			revoked: t.Boolean(),
		}),
	}),
	sessionsResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(
			t.Intersect([
				t.Pick(sessionSelectSchema, [
					'id',
					'ip',
					'userAgent',
					'expiresAt',
					'refreshedAt',
					'lastUsedAt',
					'createdAt',
				]),
				t.Object({
					isCurrent: t.Boolean(),
				}),
			]),
		),
	}),
	revokeSessionResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			id: t.String({ format: 'uuid' }),
		}),
	}),
	switchAccountBody: t.Object({
		sessionId: t.String({
			format: 'uuid',
			description: 'Saved session UUID to switch into.',
		}),
	}),
	savedAccountParams: t.Object({
		sessionId: t.String({
			format: 'uuid',
			description: 'Saved session UUID to remove and revoke.',
		}),
	}),
	savedAccountsResponse: t.Object({
		success: t.Literal(true),
		data: t.Array(
			t.Object({
				sessionId: t.String({ format: 'uuid' }),
				isCurrent: t.Boolean(),
				user: t.Object({
					id: t.String({ format: 'uuid' }),
					username: t.String(),
					displayName: t.String(),
					role: t.UnionEnum(['student', 'teacher', 'admin']),
					avatarUrl: t.Nullable(t.String()),
				}),
			}),
		),
	}),
	switchAccountResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			sessionId: t.String({ format: 'uuid' }),
			user: t.Pick(userSelectSchema, [
				'id',
				'email',
				'username',
				'displayName',
				'role',
				'avatarUrl',
				'deletedAt',
			]),
		}),
	}),
	removeAccountResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			sessionId: t.String({ format: 'uuid' }),
			removed: t.Literal(true),
			wasCurrent: t.Boolean(),
		}),
	}),
	setPasswordBody: t.Object({
		currentPassword: t.Optional(t.String({ minLength: 1 })),
		newPassword: t.String({ minLength: 8, maxLength: 128 }),
	}),
	accountStatusResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			hasPassword: t.Boolean(),
			googleLinked: t.Boolean(),
			classroomConnected: t.Boolean(),
		}),
	}),
	accountActionResponse: t.Object({
		success: t.Literal(true),
		data: t.Object({
			hasPassword: t.Boolean(),
			googleLinked: t.Boolean(),
			classroomConnected: t.Boolean(),
		}),
	}),
	errorResponse: t.Object({
		success: t.Literal(false),
		error: t.Object({
			code: t.String(),
			message: t.String(),
			details: t.Unknown(),
		}),
	}),
};
