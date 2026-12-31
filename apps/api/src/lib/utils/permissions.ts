import {
	computeEffectivePermissions,
	evaluatePermission,
	isValidPermissionScope,
	PERMISSION_SCOPES,
	type UserPermissionOverride,
	type UserRole,
} from '@xirpl/shared/permissions';

export {
	computeEffectivePermissions,
	evaluatePermission,
	isValidPermissionScope,
	PERMISSION_SCOPES,
};

const COMPACTABLE_PREFIXES = (() => {
	const childrenByPrefix = new Map<string, string[]>();
	for (const scope of PERMISSION_SCOPES) {
		const parts = scope.split('.');
		for (let i = 1; i < parts.length; i++) {
			const prefix = parts.slice(0, i).join('.');
			const list = childrenByPrefix.get(prefix) ?? [];
			list.push(scope);
			childrenByPrefix.set(prefix, list);
		}
	}
	return [...childrenByPrefix.entries()]
		.filter(([, scopes]) => scopes.length >= 2)
		.sort(([a], [b]) => b.split('.').length - a.split('.').length);
})();

/**
 * Collapses redundant per-user permission overrides into the deepest/broadest
 * matching wildcard (`<prefix>.*`) bottom-up (subscopes first, then parents),
 * and drops overrides that already match the role's defaults.
 */
export function compactPermissionOverrides(
	role: UserRole,
	overrides: UserPermissionOverride[],
): UserPermissionOverride[] {
	if (role === 'admin' || overrides.length === 0) {
		return overrides;
	}

	let current = overrides.map((entry) => ({ ...entry }));

	for (const [prefix, descendants] of COMPACTABLE_PREFIXES) {
		const dotPrefix = `${prefix}.`;
		const wildcardScope = `${prefix}.*`;
		const firstVal = evaluatePermission(role, current, descendants[0] ?? '');
		const allMatch = descendants.every(
			(scope) => evaluatePermission(role, current, scope) === firstVal,
		);
		if (!allMatch) continue;

		const hasSpecificOverride = current.some(
			(entry) =>
				entry.scope.startsWith(dotPrefix) && entry.scope !== wildcardScope,
		);
		const hasWildcard = current.some((entry) => entry.scope === wildcardScope);
		if (!hasSpecificOverride && !hasWildcard) continue;

		const defaultMatchesAll = descendants.every(
			(scope) => evaluatePermission(role, [], scope) === firstVal,
		);

		const remaining = current.filter(
			(entry) => !entry.scope.startsWith(dotPrefix),
		);
		if (!defaultMatchesAll) {
			remaining.push({ scope: wildcardScope, allowed: firstVal });
		}
		current = remaining;
	}

	return current;
}
