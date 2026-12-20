import { DEFAULT_ROLE_PERMISSIONS, PERMISSION_SCOPES } from '../constants';
import type {
	PermissionScope,
	UserPermissionOverride,
	UserRole,
} from '../types';

/**
 * Evaluates whether a user holds a requested `<resource>.<action>` scope.
 * Order: admin bypass, exact override, wildcard override, role defaults.
 * @param role User role.
 * @param overrides Per-user permission override records.
 * @param requestedScope Scope string to verify.
 * @returns True when access is permitted.
 */
export function evaluatePermission(
	role: UserRole,
	overrides: UserPermissionOverride[],
	requestedScope: string,
) {
	if (role === 'admin') {
		return true;
	}

	const wildcardScope = `${requestedScope.split('.')[0]}.*`;
	const exactOverride = overrides.find(
		(entry) => entry.scope === requestedScope,
	);
	if (exactOverride !== undefined) {
		return exactOverride.allowed;
	}

	const wildcardOverride = overrides.find(
		(entry) => entry.scope === wildcardScope,
	);
	if (wildcardOverride !== undefined) {
		return wildcardOverride.allowed;
	}

	const defaults: readonly string[] = DEFAULT_ROLE_PERMISSIONS[role];
	return defaults.includes(requestedScope) || defaults.includes(wildcardScope);
}

/**
 * Checks whether a scope string is a registered permission or a valid `<resource>.*` wildcard.
 * @param scope Candidate permission scope string.
 * @returns True when the scope matches `PERMISSION_SCOPES` or wildcards a known resource prefix.
 */
export function isValidPermissionScope(scope: string) {
	if (
		(PERMISSION_SCOPES as readonly string[]).includes(scope as PermissionScope)
	) {
		return true;
	}

	if (!scope.endsWith('.*')) {
		return false;
	}

	const resource = scope.slice(0, -2);
	return (
		resource.length > 0 &&
		PERMISSION_SCOPES.some((entry) => entry.split('.')[0] === resource)
	);
}

/**
 * Computes all registered scopes effectively granted to a user.
 * @param role User role.
 * @param overrides Per-user permission override records.
 * @returns Canonical array of granted permission scopes.
 */
export function computeEffectivePermissions(
	role: UserRole,
	overrides: UserPermissionOverride[],
) {
	return PERMISSION_SCOPES.filter((scope) =>
		evaluatePermission(role, overrides, scope),
	);
}
