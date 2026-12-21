import { DEFAULT_ROLE_PERMISSIONS, PERMISSION_SCOPES } from '../constants';
import type {
	PermissionScope,
	UserPermissionOverride,
	UserRole,
} from '../types';

const MANAGE_ACTIONS = new Set(['view', 'create', 'update', 'delete']);

/**
 * Builds candidate wildcard scopes ordered from most specific to broadest.
 * @param scope Exact permission scope string.
 * @returns Array of `<prefix>.*` wildcards ordered longest-first.
 */
function buildWildcardChain(scope: string) {
	const parts = scope.split('.');
	const wildcards: string[] = [];
	for (let length = parts.length - 1; length >= 1; length -= 1) {
		wildcards.push(`${parts.slice(0, length).join('.')}.*`);
	}
	return wildcards;
}

/**
 * Evaluates whether a user holds a requested `<resource>[.<subresource>].<action>` scope.
 * Order: admin bypass, exact override, `<parent>.manage` override (for CRUD actions only),
 * longest-prefix `<prefix>.*` override, role defaults (exact, `<parent>.manage`, wildcards).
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
 * @param scope Candidate permission scope string.
 * @returns True when the scope matches `PERMISSION_SCOPES` or wildcards a known prefix.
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

	const prefix = scope.slice(0, -2);
	return (
		prefix.length > 0 &&
		PERMISSION_SCOPES.some((entry) => entry.startsWith(`${prefix}.`))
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
