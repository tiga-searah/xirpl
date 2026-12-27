import { ERROR_STATUS } from '#lib/constants';
import type { ErrorCode } from '#lib/types';

export class AppError extends Error {
	readonly code: ErrorCode;
	readonly status: number;
	readonly details: unknown;

	constructor(code: ErrorCode, message: string, details: unknown = null) {
		super(message);
		this.name = 'AppError';
		this.code = code;
		this.status = ERROR_STATUS[code];
		this.details = details;
	}
}

/**
 * Checks whether a thrown database error represents a PostgreSQL unique violation (`23505`).
 * @param error Error value thrown by a database driver call.
 * @returns True when the error or its `cause` reports code/errno `23505`.
 */
export function isUniqueViolation(error: unknown) {
	if (!error || typeof error !== 'object') {
		return false;
	}

	const candidate = error as {
		code?: unknown;
		errno?: unknown;
		cause?: { code?: unknown; errno?: unknown };
	};

	return (
		candidate.code === '23505' ||
		candidate.errno === '23505' ||
		candidate.cause?.code === '23505' ||
		candidate.cause?.errno === '23505'
	);
}
