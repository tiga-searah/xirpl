import { jwt } from '@elysia/jwt';
import { Elysia, t } from 'elysia';
import { ACCESS_TOKEN_COOKIE } from '../lib/constants';
import type { PermissionScope } from '../lib/types';
import { AppError } from '../lib/utils/errors';
import { extractBearerToken } from '../lib/utils/http';
import { evaluatePermission } from '../lib/utils/permissions';
import { Auth } from '../routes/auth/service';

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
