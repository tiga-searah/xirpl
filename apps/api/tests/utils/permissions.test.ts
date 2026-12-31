import { describe, expect, test } from 'bun:test';
import {
	compactPermissionOverrides,
	PERMISSION_SCOPES,
} from '#lib/utils/permissions';

describe('compactPermissionOverrides', () => {
	test('collapses subscope overrides into subscope wildcard', () => {
		const result = compactPermissionOverrides('student', [
			{ scope: 'journals.class.summary', allowed: true },
			{ scope: 'journals.class.export', allowed: true },
		]);

		expect(result).toEqual([{ scope: 'journals.class.*', allowed: true }]);
	});

	test('collapses parent + subscope overrides into top-level wildcard', () => {
		const userScopes = PERMISSION_SCOPES.filter((s) => s.startsWith('users.'));
		const result = compactPermissionOverrides(
			'student',
			userScopes.map((scope) => ({ scope, allowed: true })),
		);

		expect(result).toEqual([{ scope: 'users.*', allowed: true }]);
	});

	test('drops overrides that match role defaults', () => {
		const result = compactPermissionOverrides('student', [
			{ scope: 'journals.class.summary', allowed: false },
			{ scope: 'journals.class.export', allowed: false },
		]);

		expect(result).toEqual([]);
	});

	test('leaves partial overrides untouched', () => {
		const result = compactPermissionOverrides('student', [
			{ scope: 'journals.class.summary', allowed: true },
		]);

		expect(result).toEqual([
			{ scope: 'journals.class.summary', allowed: true },
		]);
	});
});
