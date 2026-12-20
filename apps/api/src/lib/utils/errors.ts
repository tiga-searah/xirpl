import { ERROR_STATUS } from '../constants';
import type { ErrorCode } from '../types';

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
