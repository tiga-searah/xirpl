import { t } from 'elysia';
import { sessionSelectSchema, userSelectSchema } from '../../lib/db/types';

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
	errorResponse: t.Object({
		success: t.Literal(false),
		error: t.Object({
			code: t.String(),
			message: t.String(),
			details: t.Unknown(),
		}),
	}),
};
