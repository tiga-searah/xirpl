import { Elysia } from 'elysia';
import {
	ACCESS_TOKEN_COOKIE,
	ACCESS_TOKEN_TTL_SECONDS,
	OAUTH_COOKIE_TTL_SECONDS,
	OAUTH_STATE_COOKIE,
	REFRESH_TOKEN_COOKIE,
	REFRESH_TOKEN_TTL_SECONDS,
} from '../../lib/constants';
import { cookieOptions, resolveClientIp } from '../../lib/utils/http';
import { authGuard } from '../../plugins/auth';
import { AuthModel } from './model';
import { Auth } from './service';

export const auth = new Elysia({ prefix: '/auth', tags: ['Auth'] })
	.use(authGuard())

	// POST /api/auth/login - Authenticate with email or username and password
	.post(
		'/login',
		{
			body: AuthModel.loginBody,
			response: {
				200: AuthModel.loginResponse,
				401: AuthModel.errorResponse,
				422: AuthModel.errorResponse,
			},
			detail: {
				summary: 'Login with credentials',
				description:
					'Authenticates a user by email or username and password. Sets HttpOnly access_token (1h) and refresh_token (30d) cookies and returns both tokens in the response body.',
			},
		},
		async (context) => {
			const result = await Auth.login({
				identifier: context.body.identifier,
				password: context.body.password,
				ip: resolveClientIp(
					context.headers,
					context.server?.requestIP(context.request)?.address,
				),
				userAgent: context.headers['user-agent'] ?? null,
				signAccessToken(payload) {
					return context.jwt.sign(payload);
				},
			});

			context.cookie[ACCESS_TOKEN_COOKIE]?.set({
				value: result.accessToken,
				...cookieOptions(ACCESS_TOKEN_TTL_SECONDS),
			});
			context.cookie[REFRESH_TOKEN_COOKIE]?.set({
				value: result.refreshToken,
				...cookieOptions(REFRESH_TOKEN_TTL_SECONDS),
			});

			return {
				success: true as const,
				data: {
					accessToken: result.accessToken,
					refreshToken: result.refreshToken,
					expiresIn: ACCESS_TOKEN_TTL_SECONDS,
					user: result.user,
				},
			};
		},
	)

	// GET /api/auth/google - Start Google OAuth flow with PKCE
	.get(
		'/google',
		{
			query: AuthModel.googleQuery,
			detail: {
				summary: 'Start Google OAuth flow',
				description:
					'Stores PKCE verifier, CSRF state, and sanitized redirect path in a short-lived HttpOnly oauth_state cookie (10m), then redirects (302) to Google OAuth consent screen with profile and Classroom read-only scopes.',
				responses: {
					302: { description: 'Redirect to Google OAuth consent screen.' },
					500: { description: 'Google OAuth is not configured.' },
				},
			},
		},
		(context) => {
			const result = Auth.buildGoogleAuthUrl(context.query.redirect_to);
			context.cookie[OAUTH_STATE_COOKIE]?.set({
				value: result.oauthStateCookie,
				...cookieOptions(OAUTH_COOKIE_TTL_SECONDS),
			});

			return context.redirect(result.url);
		},
	)

	// GET /api/auth/google/callback - Handle Google OAuth callback and issue session
	.get(
		'/google/callback',
		{
			query: AuthModel.googleCallbackQuery,
			detail: {
				summary: 'Handle Google OAuth callback',
				description:
					'Validates OAuth state and exchanges the authorization code for tokens using PKCE. Encrypts and stores Google tokens for existing active users, issues session cookies, and redirects (302) to the frontend (or error page on failure).',
				responses: {
					302: {
						description:
							'Redirect to the sanitized frontend path on success, or /error?code=OAUTH_FAILED | NOT_ALLOWED on failure.',
					},
				},
			},
		},
		async (context) => {
			const rawStateCookie = context.cookie[OAUTH_STATE_COOKIE]?.value;
			context.cookie[OAUTH_STATE_COOKIE]?.set({
				value: '',
				...cookieOptions(0),
			});

			const result = await Auth.handleGoogleCallback({
				code: context.query.code,
				state: context.query.state,
				error: context.query.error,
				oauthStateCookie:
					typeof rawStateCookie === 'string' ? rawStateCookie : undefined,
				ip: resolveClientIp(
					context.headers,
					context.server?.requestIP(context.request)?.address,
				),
				userAgent: context.headers['user-agent'] ?? null,
				signAccessToken(payload) {
					return context.jwt.sign(payload);
				},
			});

			if (result.ok) {
				context.cookie[ACCESS_TOKEN_COOKIE]?.set({
					value: result.accessToken,
					...cookieOptions(ACCESS_TOKEN_TTL_SECONDS),
				});
				context.cookie[REFRESH_TOKEN_COOKIE]?.set({
					value: result.refreshToken,
					...cookieOptions(REFRESH_TOKEN_TTL_SECONDS),
				});
			}

			return context.redirect(result.redirectUrl);
		},
	)

	// POST /api/auth/refresh - Rotate access and refresh tokens
	.post(
		'/refresh',
		{
			body: AuthModel.refreshBody,
			response: {
				200: AuthModel.refreshResponse,
				401: AuthModel.errorResponse,
				422: AuthModel.errorResponse,
			},
			detail: {
				summary: 'Rotate access and refresh tokens',
				description:
					'Atomically rotates the active session refresh token from the refresh_token cookie (or optional request body refreshToken). Issues new access_token (1h) and refresh_token (30d) cookies and body tokens; replaying an old refresh token returns 401.',
			},
		},
		async (context) => {
			const cookieRefresh = context.cookie[REFRESH_TOKEN_COOKIE]?.value;
			const refreshToken =
				typeof cookieRefresh === 'string'
					? cookieRefresh
					: context.body?.refreshToken;

			let result: Awaited<ReturnType<typeof Auth.refresh>>;
			try {
				result = await Auth.refresh({
					refreshToken,
					signAccessToken(payload) {
						return context.jwt.sign(payload);
					},
				});
			} catch (error) {
				context.cookie[ACCESS_TOKEN_COOKIE]?.set({
					value: '',
					...cookieOptions(0),
				});
				context.cookie[REFRESH_TOKEN_COOKIE]?.set({
					value: '',
					...cookieOptions(0),
				});
				throw error;
			}

			context.cookie[ACCESS_TOKEN_COOKIE]?.set({
				value: result.accessToken,
				...cookieOptions(ACCESS_TOKEN_TTL_SECONDS),
			});
			context.cookie[REFRESH_TOKEN_COOKIE]?.set({
				value: result.refreshToken,
				...cookieOptions(REFRESH_TOKEN_TTL_SECONDS),
			});

			return {
				success: true as const,
				data: {
					accessToken: result.accessToken,
					refreshToken: result.refreshToken,
					expiresIn: ACCESS_TOKEN_TTL_SECONDS,
				},
			};
		},
	)

	// POST /api/auth/logout - Revoke current session and clear cookies
	.post(
		'/logout',
		{
			auth: true,
			response: {
				200: AuthModel.logoutResponse,
				401: AuthModel.errorResponse,
			},
			detail: {
				summary: 'Log out current session',
				description:
					'Revokes the current session in the database and clears the access_token and refresh_token cookies.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			const result = await Auth.logout(context.authSession.id);
			context.cookie[ACCESS_TOKEN_COOKIE]?.set({
				value: '',
				...cookieOptions(0),
			});
			context.cookie[REFRESH_TOKEN_COOKIE]?.set({
				value: '',
				...cookieOptions(0),
			});

			return {
				success: true as const,
				data: result,
			};
		},
	)

	// GET /api/auth/sessions - List active sessions for the current user
	.get(
		'/sessions',
		{
			auth: true,
			response: {
				200: AuthModel.sessionsResponse,
				401: AuthModel.errorResponse,
			},
			detail: {
				summary: 'List active sessions',
				description:
					'Returns all active, non-revoked sessions for the authenticated user, marking the session used for this request with isCurrent: true.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Auth.listSessions(
				context.authUser.id,
				context.authSession.id,
			),
		}),
	)

	// DELETE /api/auth/sessions/:id - Revoke a specific owned session
	.delete(
		'/sessions/:id',
		{
			auth: true,
			params: AuthModel.sessionParams,
			response: {
				200: AuthModel.revokeSessionResponse,
				401: AuthModel.errorResponse,
				404: AuthModel.errorResponse,
				422: AuthModel.errorResponse,
			},
			detail: {
				summary: 'Revoke a specific session',
				description:
					'Revokes an active session owned by the authenticated user by session UUID. Returns 404 when the session does not exist or belongs to another user.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Auth.revokeSession(context.authUser.id, context.params.id),
		}),
	);
