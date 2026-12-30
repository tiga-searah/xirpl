import { Elysia } from 'elysia';
import { authGuard } from '#/plugins/auth';
import { Works } from '#/routes/works/service';
import {
	ACCESS_TOKEN_COOKIE,
	ACCESS_TOKEN_TTL_SECONDS,
	ACCOUNT_SESSIONS_COOKIE,
	OAUTH_COOKIE_TTL_SECONDS,
	OAUTH_STATE_COOKIE,
	REFRESH_TOKEN_COOKIE,
	REFRESH_TOKEN_TTL_SECONDS,
} from '#lib/constants';
import {
	parseAccountVault,
	removeAccountVault,
	serializeAccountVault,
	upsertAccountVault,
} from '#lib/utils/account-vault';
import { AppError } from '#lib/utils/errors';
import { cookieOptions, resolveClientIp } from '#lib/utils/http';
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
			const vaultRaw = context.cookie[ACCOUNT_SESSIONS_COOKIE]?.value;
			const nextVault = upsertAccountVault(
				parseAccountVault(typeof vaultRaw === 'string' ? vaultRaw : null),
				{ sessionId: result.sessionId, refreshToken: result.refreshToken },
			);
			context.cookie[ACCOUNT_SESSIONS_COOKIE]?.set({
				value: serializeAccountVault(nextVault),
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
					'Stores PKCE verifier, CSRF state, and sanitized redirect path in a short-lived HttpOnly oauth_state cookie (10m), then redirects (302) to Google OAuth consent screen. Requests only profile scopes by default; pass classroom=true to also request read-only Classroom scopes.',
				responses: {
					302: { description: 'Redirect to Google OAuth consent screen.' },
					500: { description: 'Google OAuth is not configured.' },
				},
			},
		},
		async (context) => {
			let role: 'student' | 'teacher' | 'admin' | undefined;
			if (context.query.classroom === true) {
				const accessRaw = context.cookie[ACCESS_TOKEN_COOKIE]?.value;
				if (typeof accessRaw === 'string' && accessRaw.length > 0) {
					try {
						const resolved = await Auth.resolveSession({
							token: accessRaw,
							verifyAccessToken: (token) => context.jwt.verify(token),
						});
						role = resolved.user.role;
					} catch {
						// Ignore expired/invalid session; fall back to full Classroom scopes.
					}
				}
			}
			const result = Auth.buildGoogleAuthUrl(context.query.redirect_to, {
				includeClassroom: context.query.classroom === true,
				role,
			});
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

			let currentUserId: string | undefined;
			const accessRaw = context.cookie[ACCESS_TOKEN_COOKIE]?.value;
			if (typeof accessRaw === 'string' && accessRaw.length > 0) {
				try {
					const payload = await context.jwt.verify(accessRaw);
					if (payload && typeof payload.sub === 'string') {
						currentUserId = payload.sub;
					}
				} catch {
					// Ignore invalid/expired access token.
				}
			}

			const result = await Auth.handleGoogleCallback({
				code: context.query.code,
				state: context.query.state,
				error: context.query.error,
				oauthStateCookie:
					typeof rawStateCookie === 'string'
						? rawStateCookie
						: rawStateCookie && typeof rawStateCookie === 'object'
							? JSON.stringify(rawStateCookie)
							: undefined,
				currentUserId,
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
				Works.invalidateClassroomCache(result.userId);
				if (!result.reusedSession) {
					context.cookie[ACCESS_TOKEN_COOKIE]?.set({
						value: result.accessToken,
						...cookieOptions(ACCESS_TOKEN_TTL_SECONDS),
					});
					context.cookie[REFRESH_TOKEN_COOKIE]?.set({
						value: result.refreshToken,
						...cookieOptions(REFRESH_TOKEN_TTL_SECONDS),
					});
					const vaultRaw = context.cookie[ACCOUNT_SESSIONS_COOKIE]?.value;
					const nextVault = upsertAccountVault(
						parseAccountVault(typeof vaultRaw === 'string' ? vaultRaw : null),
						{ sessionId: result.sessionId, refreshToken: result.refreshToken },
					);
					context.cookie[ACCOUNT_SESSIONS_COOKIE]?.set({
						value: serializeAccountVault(nextVault),
						...cookieOptions(REFRESH_TOKEN_TTL_SECONDS),
					});
				}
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
			const vaultRaw = context.cookie[ACCOUNT_SESSIONS_COOKIE]?.value;
			const nextVault = upsertAccountVault(
				parseAccountVault(typeof vaultRaw === 'string' ? vaultRaw : null),
				{ sessionId: result.sessionId, refreshToken: result.refreshToken },
			);
			context.cookie[ACCOUNT_SESSIONS_COOKIE]?.set({
				value: serializeAccountVault(nextVault),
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
			const vaultRaw = context.cookie[ACCOUNT_SESSIONS_COOKIE]?.value;
			const nextVault = removeAccountVault(
				parseAccountVault(typeof vaultRaw === 'string' ? vaultRaw : null),
				context.authSession.id,
			);
			context.cookie[ACCOUNT_SESSIONS_COOKIE]?.set({
				value: nextVault.length > 0 ? serializeAccountVault(nextVault) : '',
				...cookieOptions(nextVault.length > 0 ? REFRESH_TOKEN_TTL_SECONDS : 0),
			});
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
	)

	// GET /api/auth/account - Get sign-in methods and Classroom status
	.get(
		'/account',
		{
			auth: true,
			response: {
				200: AuthModel.accountStatusResponse,
				401: AuthModel.errorResponse,
				404: AuthModel.errorResponse,
			},
			detail: {
				summary: 'Get account sign-in options',
				description:
					'Returns whether password login, Google OAuth, and Google Classroom scopes are enabled.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Auth.getAccountStatus(context.authUser.id),
		}),
	)

	// PATCH /api/auth/account/password - Set or change password
	.patch(
		'/account/password',
		{
			auth: true,
			body: AuthModel.setPasswordBody,
			response: {
				200: AuthModel.accountActionResponse,
				400: AuthModel.errorResponse,
				401: AuthModel.errorResponse,
				404: AuthModel.errorResponse,
				422: AuthModel.errorResponse,
			},
			detail: {
				summary: 'Set or change account password',
				description:
					'Sets a password when disabled, or updates an existing password after verifying currentPassword.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Auth.setPassword(context.authUser.id, context.body),
		}),
	)

	// DELETE /api/auth/account/password - Disable password sign-in
	.delete(
		'/account/password',
		{
			auth: true,
			response: {
				200: AuthModel.accountActionResponse,
				400: AuthModel.errorResponse,
				401: AuthModel.errorResponse,
				404: AuthModel.errorResponse,
			},
			detail: {
				summary: 'Disable password sign-in',
				description:
					'Removes passwordHash when Google OAuth is linked so the account cannot be locked out.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => ({
			success: true as const,
			data: await Auth.disablePassword(context.authUser.id),
		}),
	)

	// DELETE /api/auth/account/google - Unlink Google OAuth
	.delete(
		'/account/google',
		{
			auth: true,
			response: {
				200: AuthModel.accountActionResponse,
				400: AuthModel.errorResponse,
				401: AuthModel.errorResponse,
				404: AuthModel.errorResponse,
			},
			detail: {
				summary: 'Unlink Google OAuth',
				description:
					'Removes the linked Google OAuth account when password sign-in is enabled.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			Works.invalidateClassroomCache(context.authUser.id);
			return {
				success: true as const,
				data: await Auth.unlinkGoogle(context.authUser.id),
			};
		},
	)

	// DELETE /api/auth/account/classroom - Disconnect Classroom sync only
	.delete(
		'/account/classroom',
		{
			auth: true,
			response: {
				200: AuthModel.accountActionResponse,
				401: AuthModel.errorResponse,
				404: AuthModel.errorResponse,
			},
			detail: {
				summary: 'Disconnect Google Classroom sync',
				description:
					'Disables Classroom sync for the authenticated user while keeping Google OAuth sign-in linked.',
				security: [{ bearerAuth: [] }, { cookieAuth: [] }],
			},
		},
		async (context) => {
			Works.invalidateClassroomCache(context.authUser.id);
			return {
				success: true as const,
				data: await Auth.disconnectClassroom(context.authUser.id),
			};
		},
	)

	// GET /api/auth/accounts - List active saved accounts on this browser
	.get(
		'/accounts',
		{
			response: {
				200: AuthModel.savedAccountsResponse,
				401: AuthModel.errorResponse,
			},
			detail: {
				summary: 'List saved accounts',
				description:
					'Lists active accounts stored in the encrypted HttpOnly account_sessions cookie and prunes revoked or expired sessions.',
			},
		},
		async (context) => {
			const vaultRaw = context.cookie[ACCOUNT_SESSIONS_COOKIE]?.value;
			const entries = parseAccountVault(
				typeof vaultRaw === 'string' ? vaultRaw : null,
			);

			let currentSessionId: string | null = null;
			const accessRaw = context.cookie[ACCESS_TOKEN_COOKIE]?.value;
			if (typeof accessRaw === 'string' && accessRaw.length > 0) {
				const payload = await context.jwt.verify(accessRaw);
				if (payload && typeof payload.sid === 'string') {
					currentSessionId = payload.sid;
				}
			}

			const { accounts, activeSessionIds } = await Auth.listSavedAccounts(
				entries.map((entry) => entry.sessionId),
				currentSessionId,
			);

			if (activeSessionIds.size !== entries.length) {
				const pruned = entries.filter((entry) =>
					activeSessionIds.has(entry.sessionId),
				);
				context.cookie[ACCOUNT_SESSIONS_COOKIE]?.set({
					value: pruned.length > 0 ? serializeAccountVault(pruned) : '',
					...cookieOptions(pruned.length > 0 ? REFRESH_TOKEN_TTL_SECONDS : 0),
				});
			}

			return {
				success: true as const,
				data: accounts,
			};
		},
	)

	// POST /api/auth/accounts/switch - Switch active session to another saved account
	.post(
		'/accounts/switch',
		{
			body: AuthModel.switchAccountBody,
			response: {
				200: AuthModel.switchAccountResponse,
				401: AuthModel.errorResponse,
				404: AuthModel.errorResponse,
				422: AuthModel.errorResponse,
			},
			detail: {
				summary: 'Switch active account',
				description:
					'Rotates tokens for a saved session inside account_sessions and swaps the active access_token and refresh_token cookies.',
			},
		},
		async (context) => {
			const vaultRaw = context.cookie[ACCOUNT_SESSIONS_COOKIE]?.value;
			const entries = parseAccountVault(
				typeof vaultRaw === 'string' ? vaultRaw : null,
			);
			const target = entries.find(
				(entry) => entry.sessionId === context.body.sessionId,
			);
			if (!target) {
				throw new AppError('NOT_FOUND', 'Saved account not found.');
			}

			let result: Awaited<ReturnType<typeof Auth.refresh>>;
			try {
				result = await Auth.refresh({
					refreshToken: target.refreshToken,
					signAccessToken(payload) {
						return context.jwt.sign(payload);
					},
				});
			} catch (error) {
				const pruned = removeAccountVault(entries, target.sessionId);
				context.cookie[ACCOUNT_SESSIONS_COOKIE]?.set({
					value: pruned.length > 0 ? serializeAccountVault(pruned) : '',
					...cookieOptions(pruned.length > 0 ? REFRESH_TOKEN_TTL_SECONDS : 0),
				});
				throw error;
			}

			const user = await Auth.getSessionPublicUser(result.sessionId);
			const nextVault = upsertAccountVault(entries, {
				sessionId: result.sessionId,
				refreshToken: result.refreshToken,
			});

			context.cookie[ACCESS_TOKEN_COOKIE]?.set({
				value: result.accessToken,
				...cookieOptions(ACCESS_TOKEN_TTL_SECONDS),
			});
			context.cookie[REFRESH_TOKEN_COOKIE]?.set({
				value: result.refreshToken,
				...cookieOptions(REFRESH_TOKEN_TTL_SECONDS),
			});
			context.cookie[ACCOUNT_SESSIONS_COOKIE]?.set({
				value: serializeAccountVault(nextVault),
				...cookieOptions(REFRESH_TOKEN_TTL_SECONDS),
			});

			return {
				success: true as const,
				data: {
					sessionId: result.sessionId,
					user,
				},
			};
		},
	)

	// DELETE /api/auth/accounts/:sessionId - Remove and revoke one saved account
	.delete(
		'/accounts/:sessionId',
		{
			params: AuthModel.savedAccountParams,
			response: {
				200: AuthModel.removeAccountResponse,
				404: AuthModel.errorResponse,
				422: AuthModel.errorResponse,
			},
			detail: {
				summary: 'Remove saved account',
				description:
					'Revokes one saved session from this browser without logging out other saved accounts.',
			},
		},
		async (context) => {
			const vaultRaw = context.cookie[ACCOUNT_SESSIONS_COOKIE]?.value;
			const entries = parseAccountVault(
				typeof vaultRaw === 'string' ? vaultRaw : null,
			);
			const target = entries.find(
				(entry) => entry.sessionId === context.params.sessionId,
			);
			if (!target) {
				throw new AppError('NOT_FOUND', 'Saved account not found.');
			}

			await Auth.logout(target.sessionId);
			const nextVault = removeAccountVault(entries, target.sessionId);
			context.cookie[ACCOUNT_SESSIONS_COOKIE]?.set({
				value: nextVault.length > 0 ? serializeAccountVault(nextVault) : '',
				...cookieOptions(nextVault.length > 0 ? REFRESH_TOKEN_TTL_SECONDS : 0),
			});

			let wasCurrent = false;
			const accessRaw = context.cookie[ACCESS_TOKEN_COOKIE]?.value;
			if (typeof accessRaw === 'string' && accessRaw.length > 0) {
				const payload = await context.jwt.verify(accessRaw);
				if (payload && payload.sid === target.sessionId) {
					wasCurrent = true;
				}
			}

			if (wasCurrent) {
				context.cookie[ACCESS_TOKEN_COOKIE]?.set({
					value: '',
					...cookieOptions(0),
				});
				context.cookie[REFRESH_TOKEN_COOKIE]?.set({
					value: '',
					...cookieOptions(0),
				});
			}

			return {
				success: true as const,
				data: {
					sessionId: target.sessionId,
					removed: true as const,
					wasCurrent,
				},
			};
		},
	);
