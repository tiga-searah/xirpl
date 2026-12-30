import { jwt } from '@elysia/jwt';
import { Elysia, t } from 'elysia';
import { Auth } from '#/routes/auth/service';
import { ACCESS_TOKEN_COOKIE } from '#lib/constants';
import type { PermissionScope } from '#lib/types';
import { AppError } from '#lib/utils/errors';
import { extractBearerToken } from '#lib/utils/http';
import { evaluatePermission } from '#lib/utils/permissions';

export function authGuard() {
	const jwtSecret = process.env.JWT_SECRET;
	if (!jwtSecret) {
		throw new Error('JWT_SECRET is not configured.');
	}

	return new Elysia({ name: 'auth-guard' })
		.use(
			jwt({
				secret: jwtSecret,
				schema: t.Object({
					sub: t.String(),
					sid: t.String(),
				}),
			}),
		)
		.macro({
			auth: {
				async derive(context) {
					const cookieToken = context.cookie[ACCESS_TOKEN_COOKIE]?.value;
					const token =
						extractBearerToken(context.headers.authorization) ??
						(typeof cookieToken === 'string' ? cookieToken : null);

					if (!token) {
						throw new AppError('UNAUTHORIZED', 'Authentication required.');
					}

					const resolved = await Auth.resolveSession({
						token,
						verifyAccessToken(value) {
							return context.jwt.verify(value);
						},
					});

					return {
						authUser: resolved.user,
						authSession: resolved.session,
						authPermissions: resolved.permissions,
					};
				},
			},
			optionalAuth: {
				async derive(context) {
					type Resolved = Awaited<ReturnType<typeof Auth.resolveSession>>;
					const empty = {
						authUser: null as Resolved['user'] | null,
						authSession: null as Resolved['session'] | null,
						authPermissions: [] as Resolved['permissions'],
					};
					const cookieToken = context.cookie[ACCESS_TOKEN_COOKIE]?.value;
					const token =
						extractBearerToken(context.headers.authorization) ??
						(typeof cookieToken === 'string' ? cookieToken : null);

					if (!token) {
						return empty;
					}

					try {
						const resolved = await Auth.resolveSession({
							token,
							verifyAccessToken(value) {
								return context.jwt.verify(value);
							},
						});

						return {
							authUser: resolved.user as Resolved['user'] | null,
							authSession: resolved.session as Resolved['session'] | null,
							authPermissions: resolved.permissions,
						};
					} catch {
						return empty;
					}
				},
			},
			permission(scope: PermissionScope) {
				return {
					async derive(context) {
						const cookieToken = context.cookie[ACCESS_TOKEN_COOKIE]?.value;
						const token =
							extractBearerToken(context.headers.authorization) ??
							(typeof cookieToken === 'string' ? cookieToken : null);

						if (!token) {
							throw new AppError('UNAUTHORIZED', 'Authentication required.');
						}

						const resolved = await Auth.resolveSession({
							token,
							verifyAccessToken(value) {
								return context.jwt.verify(value);
							},
						});

						if (
							!evaluatePermission(
								resolved.user.role,
								resolved.permissions,
								scope,
							)
						) {
							throw new AppError(
								'FORBIDDEN',
								'You do not have permission to perform this action.',
							);
						}

						return {
							authUser: resolved.user,
							authSession: resolved.session,
							authPermissions: resolved.permissions,
						};
					},
				};
			},
		});
}
