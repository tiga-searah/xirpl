import { and, eq, isNull } from 'drizzle-orm';
import { db } from '#lib/db/index';
import { users } from '#lib/db/schema/auth';
import type {
	EffectiveUser,
	PermissionScope,
	UserPermissionOverride,
} from '#lib/types';
import { AppError } from './errors';
import { evaluatePermission } from './permissions';

const UUID_REGEX =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Resolves `'me'`, a UUID, or a username into an active user record and flags whether it is self.
 * @param target Raw `:id` path parameter (`me`, UUID, or username).
 * @param authUserId Authenticated caller UUID.
 */
export async function resolveTargetUser(target: string, authUserId: string) {
	const trimmed = target.trim();
	if (trimmed.toLowerCase() === 'me' || trimmed === authUserId) {
		return { userId: authUserId, isSelf: true };
	}

	const [row] = await db
		.select({ id: users.id })
		.from(users)
		.where(
			UUID_REGEX.test(trimmed)
				? and(eq(users.id, trimmed), isNull(users.deletedAt))
				: and(
						eq(users.username, trimmed.toLowerCase()),
						isNull(users.deletedAt),
					),
		)
		.limit(1);

	if (!row) {
		throw new AppError('NOT_FOUND', 'User not found.');
	}

	return { userId: row.id, isSelf: row.id === authUserId };
}

/**
 * Resolves target user and enforces self vs others permission scopes.
 * @param options Caller auth state, raw target param, and required scopes.
 */
export async function authorizeScopedRead(options: AuthorizeScopedReadOptions) {
	const resolved = await resolveTargetUser(options.target, options.authUser.id);
	const requiredScope = resolved.isSelf
		? options.selfScope
		: options.othersScope;
	if (
		!evaluatePermission(
			options.authUser.role,
			options.authPermissions,
			requiredScope,
		)
	) {
		throw new AppError(
			'FORBIDDEN',
			'You do not have permission to view this resource.',
		);
	}
	return resolved;
}

interface AuthorizeScopedReadOptions {
	authUser: EffectiveUser;
	authPermissions: UserPermissionOverride[];
	target: string;
	selfScope: PermissionScope;
	othersScope: PermissionScope;
}
