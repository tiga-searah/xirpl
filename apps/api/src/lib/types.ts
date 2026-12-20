import type { ERROR_STATUS, PERMISSION_SCOPES } from './constants';

export type ErrorCode = keyof typeof ERROR_STATUS;
export type PermissionScope = (typeof PERMISSION_SCOPES)[number];
export type UserRole = 'student' | 'teacher' | 'admin';

export interface ApiErrorBody {
	success: false;
	error: {
		code: ErrorCode;
		message: string;
		details: unknown;
	};
}

export interface AuthTokenPayload {
	sub: string;
	sid: string;
}

export interface UserPermissionOverride {
	scope: string;
	allowed: boolean;
}

export interface EffectiveUser {
	id: string;
	email: string;
	username: string;
	displayName: string;
	role: UserRole;
	avatarUrl: string | null;
	deletedAt: Date | null;
}
