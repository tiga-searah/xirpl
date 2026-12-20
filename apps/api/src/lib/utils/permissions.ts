import { DEFAULT_ROLE_PERMISSIONS } from '../constants';
import type { UserPermissionOverride, UserRole } from '../types';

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
