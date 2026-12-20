import { and, desc, eq, gt, isNull, lt, or } from 'drizzle-orm';
import {
	ACCESS_TOKEN_TTL_SECONDS,
	GOOGLE_OAUTH_AUTH_URL,
	GOOGLE_OAUTH_SCOPES,
	GOOGLE_OAUTH_TOKEN_URL,
	GOOGLE_USERINFO_URL,
	LAST_SEEN_THROTTLE_SECONDS,
	REFRESH_TOKEN_TTL_SECONDS,
} from '../../lib/constants';
import { db } from '../../lib/db';
import {
	oauthAccounts,
	sessions,
	userPermissions,
	users,
} from '../../lib/db/schema/auth';
import type { AuthTokenPayload, EffectiveUser } from '../../lib/types';
import {
	createPkcePair,
	encryptSecret,
	generateOpaqueToken,
	hashToken,
	safeEqual,
} from '../../lib/utils/crypto';
import { AppError } from '../../lib/utils/errors';
import { sanitizeRedirectPath } from '../../lib/utils/http';

const webUrl = process.env.WEB_URL ?? 'http://localhost:5173';
const apiUrl = process.env.API_URL ?? 'http://localhost:3000';

export const Auth = {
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

	buildGoogleAuthUrl(redirectTo?: string) {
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

		const url = new URL(GOOGLE_OAUTH_AUTH_URL);
		url.searchParams.set('client_id', clientId);
		url.searchParams.set('redirect_uri', `${apiUrl}/api/auth/google/callback`);
		url.searchParams.set('response_type', 'code');
		url.searchParams.set('scope', GOOGLE_OAUTH_SCOPES.join(' '));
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

		await db
			.insert(oauthAccounts)
			.values({
				userId: user.id,
				provider: 'google',
				providerAccountId: profile.sub,
				accessToken: encryptedAccessToken,
				refreshToken: encryptedRefreshToken ?? null,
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

		const issued = await this.issueSession({
			userId: user.id,
			ip: input.ip,
			userAgent: input.userAgent,
			signAccessToken: input.signAccessToken,
		});

		return {
			ok: true as const,
			accessToken: issued.accessToken,
			refreshToken: issued.refreshToken,
			redirectUrl: `${webUrl}${sanitizeRedirectPath(cookieState.redirectPath)}`,
		};
	},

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
		const [row] = await db
			.select({
				sessionId: sessions.id,
				sessionExpiresAt: sessions.expiresAt,
				userId: users.id,
				email: users.email,
				username: users.username,
				displayName: users.displayName,
				role: users.role,
				avatarUrl: users.avatarUrl,
				deletedAt: users.deletedAt,
			})
			.from(sessions)
			.innerJoin(users, eq(sessions.userId, users.id))
			.where(
				and(
					eq(sessions.id, payload.sid),
					eq(sessions.userId, payload.sub),
					isNull(sessions.revokedAt),
					gt(sessions.expiresAt, now),
				),
			)
			.limit(1);

		if (!row || row.deletedAt !== null) {
			throw new AppError('UNAUTHORIZED', 'Invalid or expired session.');
		}

		const [permissions] = await Promise.all([
			db
				.select({
					scope: userPermissions.scope,
					allowed: userPermissions.allowed,
				})
				.from(userPermissions)
				.where(eq(userPermissions.userId, row.userId)),
			db
				.update(users)
				.set({ lastSeenAt: now })
				.where(
					and(
						eq(users.id, row.userId),
						or(
							isNull(users.lastSeenAt),
							lt(
								users.lastSeenAt,
								new Date(now.getTime() - LAST_SEEN_THROTTLE_SECONDS * 1000),
							),
						),
					),
				),
		]);

		return {
			session: {
				id: row.sessionId,
				expiresAt: row.sessionExpiresAt,
			},
			user: {
				id: row.userId,
				email: row.email,
				username: row.username,
				displayName: row.displayName,
				role: row.role,
				avatarUrl: row.avatarUrl,
				deletedAt: row.deletedAt,
			} satisfies EffectiveUser,
			permissions,
		};
	},

	async logout(sessionId: string) {
		await db
			.update(sessions)
			.set({ revokedAt: new Date() })
			.where(and(eq(sessions.id, sessionId), isNull(sessions.revokedAt)));

		return { revoked: true };
	},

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

		return { id: revoked.id };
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
	expires_in?: number;
}

interface GoogleUserInfo {
	sub?: string;
	email?: string;
	email_verified?: boolean;
	picture?: string;
}
