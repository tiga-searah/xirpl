import type { UserRole } from '@xirpl/shared/permissions';
import { and, desc, eq, gt, isNull, lt, or } from 'drizzle-orm';
import { invalidateSessionCache, sessionCache } from '#lib/cache';
import {
	ACCESS_TOKEN_TTL_SECONDS,
	GOOGLE_CLASSROOM_SCOPES,
	GOOGLE_CLASSROOM_STUDENT_SCOPES,
	GOOGLE_CLASSROOM_TEACHER_SCOPES,
	GOOGLE_OAUTH_AUTH_URL,
	GOOGLE_OAUTH_SCOPES,
	GOOGLE_OAUTH_TOKEN_URL,
	GOOGLE_USERINFO_URL,
	LAST_SEEN_THROTTLE_SECONDS,
	REFRESH_TOKEN_TTL_SECONDS,
} from '#lib/constants';
import { db } from '#lib/db/index';
import { oauthAccounts, sessions, users } from '#lib/db/schema/auth';
import type { AuthTokenPayload, EffectiveUser } from '#lib/types';
import {
	createPkcePair,
	encryptSecret,
	generateOpaqueToken,
	hashToken,
	safeEqual,
} from '#lib/utils/crypto';
import { AppError } from '#lib/utils/errors';
import {
	resolveApiUrl,
	resolveWebUrl,
	sanitizeRedirectPath,
} from '#lib/utils/http';
import { hasClassroomScopes } from '#lib/utils/works';

const webUrl = resolveWebUrl();
const apiUrl = resolveApiUrl();

export const Auth = {
	/**
	 * Authenticates a user with email or username and password and issues a session.
	 * @param input Credentials, client metadata, and access-token signer.
	 * @returns Issued session tokens and sanitized user summary.
	 */
	async login(input: LoginServiceInput) {
		const identifier = input.identifier.trim();
		const [user] = await db
			.select({
				id: users.id,
				email: users.email,
				username: users.username,
				displayName: users.displayName,
				passwordHash: users.passwordHash,
				role: users.role,
				avatarUrl: users.avatarUrl,
				deletedAt: users.deletedAt,
			})
			.from(users)
			.where(
				or(
					eq(users.email, identifier.toLowerCase()),
					eq(users.username, identifier),
				),
			)
			.limit(1);

		if (!user || user.deletedAt !== null || !user.passwordHash) {
			throw new AppError('UNAUTHORIZED', 'Invalid credentials.');
		}

		const valid = await Bun.password.verify(input.password, user.passwordHash);
		if (!valid) {
			throw new AppError('UNAUTHORIZED', 'Invalid credentials.');
		}

		const issued = await this.issueSession({
			userId: user.id,
			ip: input.ip,
			userAgent: input.userAgent,
			signAccessToken: input.signAccessToken,
		});

		const publicUser: EffectiveUser = {
			id: user.id,
			email: user.email,
			username: user.username,
			displayName: user.displayName,
			role: user.role,
			avatarUrl: user.avatarUrl,
			deletedAt: user.deletedAt,
		};

		return {
			...issued,
			user: publicUser,
		};
	},

	/**
	 * Builds the Google OAuth consent URL with PKCE S256 and CSRF state cookie payload.
	 * @param redirectTo Optional frontend path to redirect to after authentication.
	 * @returns Google authorization URL and serialized oauth_state cookie value.
	 */
	buildGoogleAuthUrl(
		redirectTo?: string,
		options?: { includeClassroom?: boolean; role?: UserRole },
	) {
		const clientId = process.env.GOOGLE_CLIENT_ID;
		const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
		if (!clientId || !clientSecret) {
			throw new AppError(
				'INTERNAL_SERVER_ERROR',
				'Google OAuth is not configured.',
			);
		}

		const state = generateOpaqueToken();
		const { codeVerifier, codeChallenge } = createPkcePair();
		const redirectPath = sanitizeRedirectPath(redirectTo);
		const classroomScopes =
			options?.role === 'student'
				? GOOGLE_CLASSROOM_STUDENT_SCOPES
				: options?.role === 'teacher'
					? GOOGLE_CLASSROOM_TEACHER_SCOPES
					: GOOGLE_CLASSROOM_SCOPES;
		const scopes = options?.includeClassroom
			? [...GOOGLE_OAUTH_SCOPES, ...classroomScopes]
			: [...GOOGLE_OAUTH_SCOPES];

		const url = new URL(GOOGLE_OAUTH_AUTH_URL);
		url.searchParams.set('client_id', clientId);
		url.searchParams.set('redirect_uri', `${apiUrl}/api/auth/google/callback`);
		url.searchParams.set('response_type', 'code');
		url.searchParams.set('scope', scopes.join(' '));
		url.searchParams.set('include_granted_scopes', 'true');
		url.searchParams.set('access_type', 'offline');
		url.searchParams.set('prompt', 'consent');
		url.searchParams.set('state', state);
		url.searchParams.set('code_challenge', codeChallenge);
		url.searchParams.set('code_challenge_method', 'S256');

		return {
			url: url.href,
			oauthStateCookie: JSON.stringify({ state, codeVerifier, redirectPath }),
		};
	},

	/**
	 * Validates the OAuth callback, exchanges the code, persists encrypted tokens, and issues a session.
	 * @param input Callback query params, state cookie, client metadata, and access-token signer.
	 * @returns Redirect target plus issued tokens on success.
	 */
	async handleGoogleCallback(input: GoogleCallbackInput) {
		const failedRedirect = {
			ok: false as const,
			redirectUrl: `${webUrl}/error?code=OAUTH_FAILED`,
		};

		if (input.error || !input.code || !input.state || !input.oauthStateCookie) {
			return failedRedirect;
		}

		let cookieState: OAuthCookieState;
		try {
			cookieState = JSON.parse(input.oauthStateCookie) as OAuthCookieState;
		} catch {
			return failedRedirect;
		}

		if (
			typeof cookieState.state !== 'string' ||
			typeof cookieState.codeVerifier !== 'string' ||
			!safeEqual(cookieState.state, input.state)
		) {
			return failedRedirect;
		}

		const clientId = process.env.GOOGLE_CLIENT_ID;
		const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
		if (!clientId || !clientSecret) {
			return failedRedirect;
		}

		const tokenResponse = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
			method: 'POST',
			headers: { 'content-type': 'application/x-www-form-urlencoded' },
			body: new URLSearchParams({
				code: input.code,
				client_id: clientId,
				client_secret: clientSecret,
				redirect_uri: `${apiUrl}/api/auth/google/callback`,
				grant_type: 'authorization_code',
				code_verifier: cookieState.codeVerifier,
			}),
		});

		if (!tokenResponse.ok) {
			return failedRedirect;
		}

		const tokens = (await tokenResponse.json()) as GoogleTokenResponse;
		if (!tokens.access_token) {
			return failedRedirect;
		}

		const profileResponse = await fetch(GOOGLE_USERINFO_URL, {
			headers: { authorization: `Bearer ${tokens.access_token}` },
		});

		if (!profileResponse.ok) {
			return failedRedirect;
		}

		const profile = (await profileResponse.json()) as GoogleUserInfo;
		if (!profile.email_verified || !profile.sub || !profile.email) {
			return failedRedirect;
		}

		const [user] = await db
			.select({
				id: users.id,
				avatarUrl: users.avatarUrl,
				deletedAt: users.deletedAt,
			})
			.from(users)
			.where(eq(users.email, profile.email.toLowerCase()))
			.limit(1);

		if (!user || user.deletedAt !== null) {
			return {
				ok: false as const,
				redirectUrl: `${webUrl}/error?code=NOT_ALLOWED`,
			};
		}

		const now = new Date();
		const encryptedAccessToken = encryptSecret(tokens.access_token);
		const encryptedRefreshToken = tokens.refresh_token
			? encryptSecret(tokens.refresh_token)
			: undefined;
		const expiresAt =
			typeof tokens.expires_in === 'number'
				? new Date(Date.now() + tokens.expires_in * 1000)
				: null;

		const hasClassroom = hasClassroomScopes(tokens.scope);
		await db
			.insert(oauthAccounts)
			.values({
				userId: user.id,
				provider: 'google',
				providerAccountId: profile.sub,
				accessToken: encryptedAccessToken,
				refreshToken: encryptedRefreshToken ?? null,
				scope: tokens.scope ?? null,
				classroomSyncEnabled: hasClassroom,
				expiresAt,
				updatedAt: now,
			})
			.onConflictDoUpdate({
				target: [oauthAccounts.provider, oauthAccounts.providerAccountId],
				set: {
					userId: user.id,
					accessToken: encryptedAccessToken,
					expiresAt,
					updatedAt: now,
					...(tokens.scope ? { scope: tokens.scope } : {}),
					...(hasClassroom ? { classroomSyncEnabled: true } : {}),
					...(encryptedRefreshToken !== undefined
						? { refreshToken: encryptedRefreshToken }
						: {}),
				},
			});

		if (!user.avatarUrl && profile.picture) {
			await db
				.update(users)
				.set({ avatarUrl: profile.picture, updatedAt: now })
				.where(eq(users.id, user.id));
		}

		if (input.currentUserId && input.currentUserId === user.id) {
			return {
				ok: true as const,
				reusedSession: true as const,
				userId: user.id,
				redirectUrl: `${webUrl}${sanitizeRedirectPath(cookieState.redirectPath)}`,
			};
		}

		const issued = await this.issueSession({
			userId: user.id,
			ip: input.ip,
			userAgent: input.userAgent,
			signAccessToken: input.signAccessToken,
		});

		return {
			ok: true as const,
			reusedSession: false as const,
			userId: user.id,
			sessionId: issued.sessionId,
			accessToken: issued.accessToken,
			refreshToken: issued.refreshToken,
			redirectUrl: `${webUrl}${sanitizeRedirectPath(cookieState.redirectPath)}`,
		};
	},

	/**
	 * Creates a new persisted session, signs an access token, and updates sign-in timestamps.
	 * @param input Target user ID, client metadata, and access-token signer.
	 * @returns Session ID, access token JWT, and opaque refresh token.
	 */
	async issueSession(input: IssueSessionInput) {
		const now = new Date();
		const refreshToken = generateOpaqueToken();
		const expiresAt = new Date(
			now.getTime() + REFRESH_TOKEN_TTL_SECONDS * 1000,
		);

		const [session] = await db
			.insert(sessions)
			.values({
				userId: input.userId,
				refreshTokenHash: hashToken(refreshToken),
				ip: input.ip,
				userAgent: input.userAgent,
				expiresAt,
				lastUsedAt: now,
			})
			.returning({ id: sessions.id });

		if (!session) {
			throw new AppError('INTERNAL_SERVER_ERROR', 'Failed to create session.');
		}

		const [accessToken] = await Promise.all([
			input.signAccessToken({
				sub: input.userId,
				sid: session.id,
				exp: Math.floor(now.getTime() / 1000) + ACCESS_TOKEN_TTL_SECONDS,
			}),
			db
				.update(users)
				.set({ lastSignedInAt: now, lastSeenAt: now })
				.where(eq(users.id, input.userId)),
		]);

		return {
			sessionId: session.id,
			accessToken,
			refreshToken,
		};
	},

	/**
	 * Atomically rotates a refresh token, slides session expiry, and issues a new access token.
	 * @param input Existing refresh token and access-token signer.
	 * @returns Rotated session ID, access token JWT, and new refresh token.
	 */
	async refresh(input: RefreshInput) {
		if (!input.refreshToken) {
			throw new AppError('UNAUTHORIZED', 'Missing refresh token.');
		}

		const now = new Date();
		const newRefreshToken = generateOpaqueToken();
		const newExpiresAt = new Date(
			now.getTime() + REFRESH_TOKEN_TTL_SECONDS * 1000,
		);

		const [updated] = await db
			.update(sessions)
			.set({
				refreshTokenHash: hashToken(newRefreshToken),
				expiresAt: newExpiresAt,
				refreshedAt: now,
				lastUsedAt: now,
			})
			.where(
				and(
					eq(sessions.refreshTokenHash, hashToken(input.refreshToken)),
					isNull(sessions.revokedAt),
					gt(sessions.expiresAt, now),
				),
			)
			.returning({ id: sessions.id, userId: sessions.userId });

		if (!updated) {
			throw new AppError('UNAUTHORIZED', 'Invalid or expired refresh token.');
		}

		const [user] = await db
			.select({ id: users.id, deletedAt: users.deletedAt })
			.from(users)
			.where(eq(users.id, updated.userId))
			.limit(1);

		if (!user || user.deletedAt !== null) {
			await db
				.update(sessions)
				.set({ revokedAt: now })
				.where(eq(sessions.id, updated.id));
			throw new AppError('UNAUTHORIZED', 'Account is inactive.');
		}

		const [accessToken] = await Promise.all([
			input.signAccessToken({
				sub: updated.userId,
				sid: updated.id,
				exp: Math.floor(now.getTime() / 1000) + ACCESS_TOKEN_TTL_SECONDS,
			}),
			db
				.update(users)
				.set({ lastSeenAt: now })
				.where(eq(users.id, updated.userId)),
		]);

		return {
			sessionId: updated.id,
			accessToken,
			refreshToken: newRefreshToken,
		};
	},

	/**
	 * Verifies an access token, loads the active session with user and permission overrides, and throttles lastSeenAt updates.
	 * @param input Access token string and verifier callback.
	 * @returns Active session metadata, effective user, and permission overrides.
	 */
	async resolveSession(input: ResolveSessionInput) {
		const payload = await input.verifyAccessToken(input.token);
		if (
			!payload ||
			typeof payload.sub !== 'string' ||
			typeof payload.sid !== 'string'
		) {
			throw new AppError('UNAUTHORIZED', 'Invalid or expired session.');
		}

		const now = new Date();
		const cached = sessionCache.get(payload.sid, now.getTime());
		if (
			cached &&
			cached.user.id === payload.sub &&
			cached.user.deletedAt === null &&
			cached.session.expiresAt > now
		) {
			return cached;
		}

		const session = await db.query.sessions.findFirst({
			where: {
				id: payload.sid,
				userId: payload.sub,
				revokedAt: { isNull: true },
				expiresAt: { gt: now },
			},
			columns: {
				id: true,
				expiresAt: true,
			},
			with: {
				user: {
					columns: {
						id: true,
						email: true,
						username: true,
						displayName: true,
						role: true,
						avatarUrl: true,
						deletedAt: true,
					},
					with: {
						permissions: {
							columns: {
								scope: true,
								allowed: true,
							},
						},
					},
				},
			},
		});

		if (!session?.user || session.user.deletedAt !== null) {
			throw new AppError('UNAUTHORIZED', 'Invalid or expired session.');
		}

		await db
			.update(users)
			.set({ lastSeenAt: now })
			.where(
				and(
					eq(users.id, session.user.id),
					or(
						isNull(users.lastSeenAt),
						lt(
							users.lastSeenAt,
							new Date(now.getTime() - LAST_SEEN_THROTTLE_SECONDS * 1000),
						),
					),
				),
			);

		const resolved = {
			session: {
				id: session.id,
				expiresAt: session.expiresAt,
			},
			user: {
				id: session.user.id,
				email: session.user.email,
				username: session.user.username,
				displayName: session.user.displayName,
				role: session.user.role,
				avatarUrl: session.user.avatarUrl,
				deletedAt: session.user.deletedAt,
			} satisfies EffectiveUser,
			permissions: session.user.permissions,
		};
		const remainingMs = session.expiresAt.getTime() - now.getTime();
		if (remainingMs > 0) {
			sessionCache.set(payload.sid, resolved, remainingMs, now.getTime());
		}
		return resolved;
	},

	/**
	 * Revokes the given session if still active.
	 * @param sessionId Session identifier to revoke.
	 * @returns Confirmation object indicating revocation.
	 */
	async logout(sessionId: string) {
		await db
			.update(sessions)
			.set({ revokedAt: new Date() })
			.where(and(eq(sessions.id, sessionId), isNull(sessions.revokedAt)));
		invalidateSessionCache(sessionId);

		return { revoked: true };
	},

	/**
	 * Lists active, non-revoked sessions for a user and marks the current session.
	 * @param userId Owner user ID.
	 * @param currentSessionId Session ID making the request.
	 * @returns Active session records with isCurrent flag.
	 */
	async listSessions(userId: string, currentSessionId: string) {
		const rows = await db
			.select({
				id: sessions.id,
				ip: sessions.ip,
				userAgent: sessions.userAgent,
				expiresAt: sessions.expiresAt,
				refreshedAt: sessions.refreshedAt,
				lastUsedAt: sessions.lastUsedAt,
				createdAt: sessions.createdAt,
			})
			.from(sessions)
			.where(
				and(
					eq(sessions.userId, userId),
					isNull(sessions.revokedAt),
					gt(sessions.expiresAt, new Date()),
				),
			)
			.orderBy(desc(sessions.lastUsedAt), desc(sessions.createdAt));

		return rows.map((row) => ({
			...row,
			isCurrent: row.id === currentSessionId,
		}));
	},

	/**
	 * Lists active saved accounts for a browser's `account_sessions` vault entries,
	 * pruning revoked, expired, or deleted-user sessions.
	 * @param sessionIds Session UUIDs stored in the browser vault cookie.
	 * @param currentSessionId Active session UUID from access token, if any.
	 */
	async listSavedAccounts(
		sessionIds: string[],
		currentSessionId: string | null,
	) {
		if (sessionIds.length === 0) {
			return { accounts: [], activeSessionIds: new Set<string>() };
		}

		const now = new Date();
		const rows = await db.query.sessions.findMany({
			where: {
				id: { in: sessionIds },
				revokedAt: { isNull: true },
				expiresAt: { gt: now },
			},
			columns: {
				id: true,
			},
			with: {
				user: {
					columns: {
						id: true,
						username: true,
						displayName: true,
						role: true,
						avatarUrl: true,
						deletedAt: true,
					},
				},
			},
		});

		const activeRows = rows.filter(
			(row): row is typeof row & { user: NonNullable<typeof row.user> } =>
				row.user !== null && row.user.deletedAt === null,
		);
		const bySessionId = new Map(activeRows.map((row) => [row.id, row]));
		const activeSessionIds = new Set(activeRows.map((row) => row.id));
		const seenUserIds = new Set<string>();
		const accounts = sessionIds
			.flatMap((sessionId) => {
				const row = bySessionId.get(sessionId);
				if (!row) return [];
				return [
					{
						sessionId: row.id,
						isCurrent: currentSessionId !== null && row.id === currentSessionId,
						user: {
							id: row.user.id,
							username: row.user.username,
							displayName: row.user.displayName,
							role: row.user.role,
							avatarUrl: row.user.avatarUrl,
						},
					},
				];
			})
			.sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent))
			.filter((entry) => {
				if (seenUserIds.has(entry.user.id)) return false;
				seenUserIds.add(entry.user.id);
				return true;
			});

		return { accounts, activeSessionIds };
	},

	/**
	 * Returns public user details for a session ID after verifying it is active.
	 * @param sessionId Target active session UUID.
	 */
	async getSessionPublicUser(sessionId: string) {
		const row = await db.query.sessions.findFirst({
			where: { id: sessionId },
			columns: { id: true },
			with: {
				user: {
					columns: {
						id: true,
						email: true,
						username: true,
						displayName: true,
						role: true,
						avatarUrl: true,
						deletedAt: true,
					},
				},
			},
		});
		if (!row?.user || row.user.deletedAt !== null) {
			throw new AppError('UNAUTHORIZED', 'Invalid or expired session.');
		}
		return row.user;
	},

	/**
	 * Revokes a specific active session owned by the given user.
	 * @param userId Owner user ID.
	 * @param sessionId Target session identifier.
	 * @returns Revoked session ID.
	 */
	async revokeSession(userId: string, sessionId: string) {
		const [revoked] = await db
			.update(sessions)
			.set({ revokedAt: new Date() })
			.where(
				and(
					eq(sessions.id, sessionId),
					eq(sessions.userId, userId),
					isNull(sessions.revokedAt),
				),
			)
			.returning({ id: sessions.id });

		if (!revoked) {
			throw new AppError('NOT_FOUND', 'Session not found.');
		}
		invalidateSessionCache(sessionId);

		return { id: revoked.id };
	},

	/**
	 * Returns sign-in method flags and Google Classroom connection status for the user.
	 */
	async getAccountStatus(userId: string) {
		const [[user], [oauth]] = await Promise.all([
			db
				.select({ passwordHash: users.passwordHash })
				.from(users)
				.where(and(eq(users.id, userId), isNull(users.deletedAt)))
				.limit(1),
			db
				.select({
					scope: oauthAccounts.scope,
					classroomSyncEnabled: oauthAccounts.classroomSyncEnabled,
				})
				.from(oauthAccounts)
				.where(
					and(
						eq(oauthAccounts.userId, userId),
						eq(oauthAccounts.provider, 'google'),
					),
				)
				.limit(1),
		]);

		if (!user) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		return {
			hasPassword: user.passwordHash !== null,
			googleLinked: Boolean(oauth),
			classroomConnected: Boolean(
				oauth && oauth.classroomSyncEnabled && hasClassroomScopes(oauth.scope),
			),
		};
	},

	/**
	 * Sets or changes the authenticated user's password.
	 * Requires `currentPassword` when a password is already configured.
	 */
	async setPassword(
		userId: string,
		input: { currentPassword?: string; newPassword: string },
	) {
		const [user] = await db
			.select({ passwordHash: users.passwordHash })
			.from(users)
			.where(and(eq(users.id, userId), isNull(users.deletedAt)))
			.limit(1);

		if (!user) {
			throw new AppError('NOT_FOUND', 'User not found.');
		}

		if (user.passwordHash) {
			if (!input.currentPassword) {
				throw new AppError('BAD_REQUEST', 'Kata sandi saat ini wajib diisi.');
			}
			const valid = await Bun.password.verify(
				input.currentPassword,
				user.passwordHash,
			);
			if (!valid) {
				throw new AppError('UNAUTHORIZED', 'Kata sandi saat ini salah.');
			}
		}

		const nextHash = await Bun.password.hash(input.newPassword);
		await db
			.update(users)
			.set({ passwordHash: nextHash, updatedAt: new Date() })
			.where(eq(users.id, userId));

		return this.getAccountStatus(userId);
	},

	/**
	 * Disables password sign-in when Google OAuth is linked so the user cannot lock themselves out.
	 */
	async disablePassword(userId: string) {
		const status = await this.getAccountStatus(userId);
		if (!status.googleLinked) {
			throw new AppError(
				'BAD_REQUEST',
				'Hubungkan Google terlebih dahulu sebelum menonaktifkan kata sandi.',
			);
		}

		await db
			.update(users)
			.set({ passwordHash: null, updatedAt: new Date() })
			.where(eq(users.id, userId));

		return {
			...status,
			hasPassword: false,
		};
	},

	/**
	 * Unlinks Google OAuth when password sign-in is enabled so the user cannot lock themselves out.
	 */
	async unlinkGoogle(userId: string) {
		const status = await this.getAccountStatus(userId);
		if (!status.hasPassword) {
			throw new AppError(
				'BAD_REQUEST',
				'Aktifkan kata sandi terlebih dahulu sebelum memutuskan Google.',
			);
		}

		await db
			.delete(oauthAccounts)
			.where(
				and(
					eq(oauthAccounts.userId, userId),
					eq(oauthAccounts.provider, 'google'),
				),
			);

		return {
			...status,
			googleLinked: false,
			classroomConnected: false,
		};
	},

	/**
	 * Disables Google Classroom sync without unlinking Google OAuth sign-in.
	 */
	async disconnectClassroom(userId: string) {
		await db
			.update(oauthAccounts)
			.set({ classroomSyncEnabled: false, updatedAt: new Date() })
			.where(
				and(
					eq(oauthAccounts.userId, userId),
					eq(oauthAccounts.provider, 'google'),
				),
			);

		return this.getAccountStatus(userId);
	},
};

type SignAccessToken = (
	payload: AuthTokenPayload & { exp: number },
) => Promise<string>;

type VerifyAccessToken = (
	token: string,
) => Promise<(Partial<AuthTokenPayload> & Record<string, unknown>) | false>;

interface LoginServiceInput {
	identifier: string;
	password: string;
	ip: string | null;
	userAgent: string | null;
	signAccessToken: SignAccessToken;
}

interface GoogleCallbackInput {
	code?: string;
	state?: string;
	error?: string;
	oauthStateCookie?: string;
	currentUserId?: string;
	ip: string | null;
	userAgent: string | null;
	signAccessToken: SignAccessToken;
}

interface IssueSessionInput {
	userId: string;
	ip: string | null;
	userAgent: string | null;
	signAccessToken: SignAccessToken;
}

interface RefreshInput {
	refreshToken?: string;
	signAccessToken: SignAccessToken;
}

interface ResolveSessionInput {
	token: string;
	verifyAccessToken: VerifyAccessToken;
}

interface OAuthCookieState {
	state?: unknown;
	codeVerifier?: unknown;
	redirectPath?: string;
}

interface GoogleTokenResponse {
	access_token?: string;
	refresh_token?: string;
	scope?: string;
	expires_in?: number;
}

interface GoogleUserInfo {
	sub?: string;
	email?: string;
	email_verified?: boolean;
	picture?: string;
}
