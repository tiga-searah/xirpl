import { beforeAll, describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { PERMISSION_SCOPES } from '#lib/constants';
import {
	createPkcePair,
	decryptSecret,
	encryptSecret,
	generateOpaqueToken,
	hashToken,
	safeEqual,
} from '#lib/utils/crypto';
import { isUniqueViolation } from '#lib/utils/errors';
import {
	extractBearerToken,
	sanitizeRedirectPath,
} from '#lib/utils/http';
import {
	computeEffectivePermissions,
	evaluatePermission,
	isValidPermissionScope,
} from '#lib/utils/permissions';

beforeAll(() => {
	process.env.HASH_SECRET = 'test-hash-secret-value';
	process.env.TOKEN_ENCRYPTION_KEY = 'a'.repeat(64);
});

describe('evaluatePermission', () => {
	test('allows admin regardless of overrides or scope', () => {
		expect(
			evaluatePermission(
				'admin',
				[{ scope: 'works.*', allowed: false }],
				'works.delete',
			),
		).toBe(true);
	});

	test('exact deny overrides wildcard allow', () => {
		expect(
			evaluatePermission(
				'student',
				[
					{ scope: 'works.*', allowed: true },
					{ scope: 'works.delete', allowed: false },
				],
				'works.delete',
			),
		).toBe(false);
	});

	test('exact allow overrides default deny', () => {
		expect(
			evaluatePermission(
				'student',
				[{ scope: 'works.create', allowed: true }],
				'works.create',
			),
		).toBe(true);
	});

	test('wildcard allow and deny apply when no exact override exists', () => {
		expect(
			evaluatePermission(
				'student',
				[{ scope: 'treasury.*', allowed: true }],
				'treasury.manage',
			),
		).toBe(true);
		expect(
			evaluatePermission(
				'teacher',
				[{ scope: 'works.*', allowed: false }],
				'works.create',
			),
		).toBe(false);
	});

	test('longest-prefix wildcard overrides broader wildcard', () => {
		expect(
			evaluatePermission(
				'student',
				[
					{ scope: 'journals.*', allowed: true },
					{ scope: 'journals.others.*', allowed: false },
				],
				'journals.others.view',
			),
		).toBe(false);
		expect(
			evaluatePermission(
				'student',
				[
					{ scope: 'journals.*', allowed: false },
					{ scope: 'journals.others.*', allowed: true },
				],
				'journals.others.summary',
			),
		).toBe(true);
	});

	test('.manage implies CRUD actions only and respects exact deny', () => {
		expect(
			evaluatePermission(
				'student',
				[{ scope: 'treasury.manage', allowed: true }],
				'treasury.update',
			),
		).toBe(true);
		expect(
			evaluatePermission(
				'student',
				[
					{ scope: 'treasury.manage', allowed: true },
					{ scope: 'treasury.delete', allowed: false },
				],
				'treasury.delete',
			),
		).toBe(false);
		expect(
			evaluatePermission(
				'student',
				[{ scope: 'works.manage', allowed: true }],
				'works.class.view',
			),
		).toBe(false);
		expect(
			evaluatePermission(
				'student',
				[{ scope: 'works.manage', allowed: true }],
				'works.others.view',
			),
		).toBe(false);
		expect(
			evaluatePermission(
				'student',
				[
					{ scope: 'journals.*', allowed: false },
					{ scope: 'journals.manage', allowed: true },
				],
				'journals.submit',
			),
		).toBe(false);
	});

	test('falls back to role defaults and denies unknown scopes', () => {
		expect(evaluatePermission('student', [], 'works.view')).toBe(true);
		expect(evaluatePermission('student', [], 'works.create')).toBe(false);
		expect(evaluatePermission('teacher', [], 'works.create')).toBe(true);
		expect(evaluatePermission('teacher', [], 'users.delete')).toBe(false);
	});
});

describe('permission and error helpers', () => {
	test('isValidPermissionScope validates exact and multi-level wildcard scopes', () => {
		expect(isValidPermissionScope('works.create')).toBe(true);
		expect(isValidPermissionScope('users.permissions.update')).toBe(true);
		expect(isValidPermissionScope('works.*')).toBe(true);
		expect(isValidPermissionScope('journals.others.*')).toBe(true);
		expect(isValidPermissionScope('gamification.others.badges.*')).toBe(true);
		expect(isValidPermissionScope('users.permissions.edit')).toBe(false);
		expect(isValidPermissionScope('foo.*')).toBe(false);
		expect(isValidPermissionScope('a.b.*')).toBe(false);
		expect(isValidPermissionScope('*')).toBe(false);
		expect(isValidPermissionScope('unknown.scope')).toBe(false);
	});

	test('computeEffectivePermissions returns full scope list for admin and honors overrides', () => {
		expect(computeEffectivePermissions('admin', [])).toEqual([
			...PERMISSION_SCOPES,
		]);

		const studentEffective = computeEffectivePermissions('student', [
			{ scope: 'works.view', allowed: false },
			{ scope: 'works.create', allowed: true },
		]);
		expect(studentEffective).not.toContain('works.view');
		expect(studentEffective).toContain('works.create');
	});

	test('isUniqueViolation detects 23505 directly or on cause', () => {
		expect(isUniqueViolation({ code: '23505' })).toBe(true);
		expect(isUniqueViolation({ errno: '23505' })).toBe(true);
		expect(isUniqueViolation({ cause: { code: '23505' } })).toBe(true);
		expect(isUniqueViolation({ cause: { errno: '23505' } })).toBe(true);
		expect(isUniqueViolation({ code: '22P02' })).toBe(false);
		expect(isUniqueViolation(null)).toBe(false);
	});
});

describe('crypto helpers', () => {
	test('encryptSecret and decryptSecret round-trip and detect tampering', () => {
		const secret = 'ya29.test-google-oauth-access-token';
		const encrypted = encryptSecret(secret);
		expect(encrypted).not.toContain(secret);
		expect(decryptSecret(encrypted)).toBe(secret);

		const parts = encrypted.split('.');
		const tampered = `${parts[0]}.${parts[1]}.${parts[2]?.slice(0, -1)}${parts[2]?.endsWith('A') ? 'B' : 'A'}`;
		expect(() => decryptSecret(tampered)).toThrow();
	});

	test('hashToken is deterministic and generateOpaqueToken is unique', () => {
		expect(hashToken('token-1')).toBe(hashToken('token-1'));
		expect(hashToken('token-1')).not.toBe(hashToken('token-2'));

		const first = generateOpaqueToken();
		const second = generateOpaqueToken();
		expect(first.length).toBeGreaterThan(40);
		expect(first).not.toBe(second);
	});

	test('createPkcePair produces valid S256 challenge', () => {
		const { codeVerifier, codeChallenge } = createPkcePair();
		const expected = createHash('sha256')
			.update(codeVerifier)
			.digest('base64url');
		expect(codeChallenge).toBe(expected);
	});

	test('safeEqual compares strings accurately', () => {
		expect(safeEqual('abc', 'abc')).toBe(true);
		expect(safeEqual('abc', 'abd')).toBe(false);
		expect(safeEqual('abc', 'ab')).toBe(false);
	});
});

describe('http helpers', () => {
	test('sanitizeRedirectPath allows only same-origin relative paths', () => {
		expect(sanitizeRedirectPath('/dashboard')).toBe('/dashboard');
		expect(sanitizeRedirectPath('/tasks?filter=open')).toBe(
			'/tasks?filter=open',
		);
		expect(sanitizeRedirectPath('//evil.com')).toBe('/');
		expect(sanitizeRedirectPath('/\\evil.com')).toBe('/');
		expect(sanitizeRedirectPath('https://evil.com')).toBe('/');
		expect(sanitizeRedirectPath(undefined)).toBe('/');
	});

	test('extractBearerToken parses case-insensitive Bearer header', () => {
		expect(extractBearerToken('Bearer abc.def.ghi')).toBe('abc.def.ghi');
		expect(extractBearerToken('bearer token-123')).toBe('token-123');
		expect(extractBearerToken('Basic abc')).toBeNull();
		expect(extractBearerToken(undefined)).toBeNull();
	});
});
