export type UserRole = 'student' | 'teacher' | 'admin';

export interface UserPermissionOverride {
	scope: string;
	allowed: boolean;
}

export const PERMISSION_SCOPES = [
	'users.view',
	'users.list',
	'users.create',
	'users.update',
	'users.delete',
	'users.permissions.update',
	'users.structure.manage',
	'checkins.view',
	'checkins.create',
	'checkins.summary',
	'checkins.others.view',
	'checkins.class.summary',
	'holidays.view',
	'holidays.create',
	'holidays.update',
	'holidays.delete',
	'holidays.manage',
	'journals.view',
	'journals.submit',
	'journals.summary',
	'journals.others.summary',
	'journals.others.view',
	'journals.class.summary',
	'journals.class.export',
	'assignments.view',
	'assignments.create',
	'assignments.update',
	'assignments.delete',
	'assignments.manage',
	'assignments.submit',
	'assignments.summary',
	'assignments.others.view',
	'assignments.class.view',
	'announcements.view',
	'announcements.create',
	'announcements.update',
	'announcements.delete',
	'announcements.manage',
	'announcements.rsvp',
	'treasury.view',
	'treasury.create',
	'treasury.update',
	'treasury.delete',
	'treasury.manage',
	'gamification.view',
	'gamification.others.badges.view',
	'gamification.others.achievements.view',
	'gamification.others.summary',
	'leaderboards.view',
	'events.view',
	'events.create',
	'events.update',
	'events.delete',
	'events.manage',
	'albums.create',
	'albums.update',
	'albums.delete',
	'albums.manage',
	'albums.upload',
	'schedules.lessons.update',
	'schedules.lessons.manage',
	'schedules.duty.update',
	'schedules.duty.manage',
	'activities.view',
	'activities.create',
	'notifications.register',
	'storage.public.upload',
	'storage.private.upload',
	'storage.private.read',
	'storage.delete',
] as const;

export type PermissionScope = (typeof PERMISSION_SCOPES)[number];

export const DEFAULT_ROLE_PERMISSIONS = {
	student: [
		'users.view',
		'checkins.view',
		'checkins.create',
		'checkins.summary',
		'journals.view',
		'journals.submit',
		'journals.summary',
		'journals.others.summary',
		'assignments.view',
		'assignments.submit',
		'assignments.summary',
		'announcements.view',
		'announcements.rsvp',
		'treasury.view',
		'gamification.view',
		'gamification.others.badges.view',
		'gamification.others.achievements.view',
		'gamification.others.summary',
		'leaderboards.view',
		'events.view',
		'activities.view',
		'notifications.register',
		'storage.private.upload',
		'storage.private.read',
	],
	teacher: [
		'users.view',
		'users.list',
		'checkins.view',
		'checkins.create',
		'checkins.summary',
		'checkins.others.view',
		'checkins.class.summary',
		'holidays.view',
		'journals.view',
		'journals.submit',
		'journals.summary',
		'journals.others.summary',
		'journals.others.view',
		'journals.class.summary',
		'journals.class.export',
		'assignments.view',
		'assignments.create',
		'assignments.update',
		'assignments.delete',
		'assignments.submit',
		'assignments.summary',
		'assignments.others.view',
		'assignments.class.view',
		'announcements.view',
		'announcements.create',
		'announcements.update',
		'announcements.delete',
		'announcements.rsvp',
		'treasury.view',
		'gamification.view',
		'gamification.others.badges.view',
		'gamification.others.achievements.view',
		'gamification.others.summary',
		'leaderboards.view',
		'events.view',
		'activities.view',
		'notifications.register',
		'storage.public.upload',
		'storage.private.upload',
		'storage.private.read',
	],
	admin: [],
} as const satisfies Record<UserRole, readonly PermissionScope[]>;

const MANAGE_ACTIONS = new Set(['view', 'create', 'update', 'delete']);

/**
 * Builds candidate wildcard scopes ordered from most specific to broadest.
 */
function buildWildcardChain(scope: string): string[] {
	const parts = scope.split('.');
	const wildcards: string[] = [];
	for (let length = parts.length - 1; length >= 1; length -= 1) {
		wildcards.push(`${parts.slice(0, length).join('.')}.*`);
	}
	return wildcards;
}

/**
 * Evaluates whether a user holds a requested `<resource>[.<subresource>].<action>` scope.
 */
export function evaluatePermission(
	role: UserRole,
	overrides: UserPermissionOverride[],
	requestedScope: string,
): boolean {
	if (role === 'admin') {
		return true;
	}

	const exactOverride = overrides.find(
		(entry) => entry.scope === requestedScope,
	);
	if (exactOverride !== undefined) {
		return exactOverride.allowed;
	}

	const lastDot = requestedScope.lastIndexOf('.');
	const parentPrefix = lastDot > 0 ? requestedScope.slice(0, lastDot) : '';
	const action = lastDot > 0 ? requestedScope.slice(lastDot + 1) : '';
	const manageScope =
		parentPrefix.length > 0 && MANAGE_ACTIONS.has(action)
			? `${parentPrefix}.manage`
			: null;

	if (manageScope !== null) {
		const manageOverride = overrides.find(
			(entry) => entry.scope === manageScope,
		);
		if (manageOverride !== undefined) {
			return manageOverride.allowed;
		}
	}

	const wildcards = buildWildcardChain(requestedScope);
	for (const wildcard of wildcards) {
		const wildcardOverride = overrides.find(
			(entry) => entry.scope === wildcard,
		);
		if (wildcardOverride !== undefined) {
			return wildcardOverride.allowed;
		}
	}

	const defaults: readonly string[] = DEFAULT_ROLE_PERMISSIONS[role];
	if (defaults.includes(requestedScope)) {
		return true;
	}
	if (manageScope !== null && defaults.includes(manageScope)) {
		return true;
	}
	return wildcards.some((wildcard) => defaults.includes(wildcard));
}

/**
 * Checks whether a scope string is a registered permission or a valid `<prefix>.*` wildcard.
 */
export function isValidPermissionScope(scope: string): boolean {
	if (
		(PERMISSION_SCOPES as readonly string[]).includes(scope as PermissionScope)
	) {
		return true;
	}

	if (!scope.endsWith('.*')) {
		return false;
	}

	const prefix = scope.slice(0, -2);
	return (
		prefix.length > 0 &&
		PERMISSION_SCOPES.some((entry) => entry.startsWith(`${prefix}.`))
	);
}

/**
 * Computes all registered scopes effectively granted to a user.
 */
export function computeEffectivePermissions(
	role: UserRole,
	overrides: UserPermissionOverride[],
): PermissionScope[] {
	return PERMISSION_SCOPES.filter((scope) =>
		evaluatePermission(role, overrides, scope),
	);
}

/**
 * UI-visibility helper: checks a scope against precomputed effective scopes.
 */
export function can(
	role: string | undefined,
	effectivePermissions: readonly string[] | undefined,
	scope: string,
): boolean {
	if (role === 'admin') {
		return true;
	}
	if (!effectivePermissions || effectivePermissions.length === 0) {
		return false;
	}

	const granted = new Set(effectivePermissions);
	if (granted.has(scope)) {
		return true;
	}

	const lastDot = scope.lastIndexOf('.');
	if (
		lastDot > 0 &&
		MANAGE_ACTIONS.has(scope.slice(lastDot + 1)) &&
		granted.has(`${scope.slice(0, lastDot)}.manage`)
	) {
		return true;
	}

	return buildWildcardChain(scope).some((wildcard) => granted.has(wildcard));
}

/**
 * UI-visibility helper: checks whether at least one of the listed scopes is held.
 */
export function canAny(
	role: string | undefined,
	effectivePermissions: readonly string[] | undefined,
	scopes: readonly string[],
): boolean {
	return scopes.some((scope) => can(role, effectivePermissions, scope));
}
