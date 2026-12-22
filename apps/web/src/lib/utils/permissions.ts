const MANAGE_ACTIONS: Readonly<Record<string, true>> = {
	view: true,
	create: true,
	update: true,
	delete: true,
};

/**
 * Builds candidate `<prefix>.*` wildcards ordered from longest prefix to shortest.
 * @param scope Exact permission scope string.
 * @returns Wildcard chain ordered most-specific first.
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
 * Checks whether a user holds a permission scope using the backend's UI-visibility rules:
 * admin bypass, exact match, `<parent>.manage` (for view/create/update/delete only),
 * and longest-prefix `<prefix>.*` wildcards.
 * @param role User role string (`admin` bypasses all checks).
 * @param effectivePermissions Precomputed scopes returned by `GET /api/users/me`.
 * @param scope Requested permission scope.
 * @returns True when UI controls for the scope should be shown.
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
	if (lastDot > 0) {
		const parentPrefix = scope.slice(0, lastDot);
		const action = scope.slice(lastDot + 1);
		if (MANAGE_ACTIONS[action] && granted.has(`${parentPrefix}.manage`)) {
			return true;
		}
	}

	return buildWildcardChain(scope).some((wildcard) => granted.has(wildcard));
}

/**
 * Checks whether a user holds at least one of the listed permission scopes.
 * @param role User role string.
 * @param effectivePermissions Precomputed effective scopes.
 * @param scopes Candidate scopes.
 * @returns True when any scope matches.
 */
export function canAny(
	role: string | undefined,
	effectivePermissions: readonly string[] | undefined,
	scopes: readonly string[],
): boolean {
	return scopes.some((scope) => can(role, effectivePermissions, scope));
}
