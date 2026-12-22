import { describe, expect, test } from 'vitest';
import { can, canAny } from '../../src/lib/utils/permissions';

describe('UI permission matcher', () => {
	test('admin bypasses all scopes', () => {
		expect(can('admin', [], 'users.permissions.update')).toBe(true);
		expect(can('admin', [], 'journals.class.export')).toBe(true);
	});

	test('matches exact scope and rejects missing scope', () => {
		expect(can('student', ['journals.view'], 'journals.view')).toBe(true);
		expect(can('student', ['journals.view'], 'journals.class.summary')).toBe(
			false,
		);
	});

	test('expands .manage to CRUD only, never .others.* or .class.*', () => {
		const perms = ['journals.manage'];
		expect(can('student', perms, 'journals.view')).toBe(true);
		expect(can('student', perms, 'journals.create')).toBe(true);
		expect(can('student', perms, 'journals.update')).toBe(true);
		expect(can('student', perms, 'journals.delete')).toBe(true);
		expect(can('student', perms, 'journals.submit')).toBe(false);
		expect(can('student', perms, 'journals.others.view')).toBe(false);
		expect(can('student', perms, 'journals.class.summary')).toBe(false);
	});

	test('matches hierarchical prefix wildcards', () => {
		const perms = ['gamification.others.*'];
		expect(can('student', perms, 'gamification.others.badges.view')).toBe(true);
		expect(can('student', perms, 'gamification.view')).toBe(false);
	});

	test('canAny returns true when at least one scope matches', () => {
		expect(
			canAny(
				'student',
				['treasury.view'],
				['journals.class.summary', 'treasury.view'],
			),
		).toBe(true);
		expect(canAny('student', ['treasury.view'], ['holidays.manage'])).toBe(
			false,
		);
	});
});
