import { pgEnum } from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', [
	'student',
	'teacher',
	'admin',
]);
export const decorationTypeEnum = pgEnum('decoration_type', [
	'frame',
	'banner',
	'title',
	'color',
]);
