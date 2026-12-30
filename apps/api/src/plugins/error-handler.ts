import { Elysia, NotFound, ParseError, ValidationError } from 'elysia';
import { AppError } from '#lib/utils/errors';

const MAX_RECENT_ERRORS = 100;

export interface CapturedServerError {
	requestId: string;
	timestamp: string;
	method: string;
	path: string;
	name: string;
	message: string;
	stack: string | null;
}

const recentServerErrors = new Map<string, CapturedServerError>();

export function getCapturedServerError(requestId?: string | null) {
	if (!requestId) return null;
	return recentServerErrors.get(requestId) ?? null;
}

function captureServerError(entry: CapturedServerError) {
	if (recentServerErrors.size >= MAX_RECENT_ERRORS) {
		const oldestKey = recentServerErrors.keys().next().value;
		if (oldestKey) recentServerErrors.delete(oldestKey);
	}
	recentServerErrors.set(entry.requestId, entry);
}

function formatValidationDetails(all: ValidationError['all']) {
	const mapped: Record<string, string> = {};
	for (const issue of all) {
		const rawPath =
			typeof issue === 'object' && issue !== null && 'path' in issue
				? String(issue.path ?? '')
				: '';
		const field = rawPath.replace(/^\//, '').replaceAll('/', '.') || '_';
		const message =
			typeof issue === 'object' && issue !== null
				? 'summary' in issue && typeof issue.summary === 'string'
					? issue.summary
					: 'message' in issue && typeof issue.message === 'string'
						? issue.message
						: 'Invalid value.'
				: 'Invalid value.';
		if (!(field in mapped)) {
			mapped[field] = message;
		}
	}
	return Object.keys(mapped).length > 0 ? mapped : null;
}

function safePathname(requestUrl?: string) {
	if (!requestUrl) return '/';
	try {
		return new URL(requestUrl).pathname;
	} catch {
		return requestUrl;
	}
}

export function errorHandler() {
	return new Elysia({ name: 'error-handler' }).onError(
		'global',
		({ error, set, request }) => {
			if (error instanceof AppError) {
				set.status = error.status;
				return {
					success: false as const,
					error: {
						code: error.code,
						message: error.message,
						details: error.details,
					},
				};
			}

			if (error instanceof ValidationError) {
				set.status = 422;
				return {
					success: false as const,
					error: {
						code: 'UNPROCESSABLE_ENTITY' as const,
						message: 'Validation failed.',
						details: formatValidationDetails(error.all),
					},
				};
			}

			if (error instanceof NotFound) {
				set.status = 404;
				return {
					success: false as const,
					error: {
						code: 'NOT_FOUND' as const,
						message: 'Resource not found.',
						details: {
							method: request?.method ?? 'GET',
							path: safePathname(request?.url),
						},
					},
				};
			}

			if (error instanceof ParseError) {
				set.status = 400;
				return {
					success: false as const,
					error: {
						code: 'BAD_REQUEST' as const,
						message: 'Malformed request body.',
						details: {
							reason: 'Invalid JSON or malformed request body.',
							path: safePathname(request?.url),
						},
					},
				};
			}

			const requestId = crypto.randomUUID().slice(0, 8);
			const timestamp = new Date().toISOString();
			const method = request?.method ?? 'UNKNOWN';
			const path = safePathname(request?.url);
			const errObj = error instanceof Error ? error : null;
			const captured: CapturedServerError = {
				requestId,
				timestamp,
				method,
				path,
				name: errObj?.name ?? 'Error',
				message: errObj?.message ?? String(error),
				stack: errObj?.stack ?? null,
			};
			captureServerError(captured);
			console.error(`[500] requestId=${requestId} ${method} ${path}`, error);

			const isProd = process.env.NODE_ENV === 'production';
			set.status = 500;
			return {
				success: false as const,
				error: {
					code: 'INTERNAL_SERVER_ERROR' as const,
					message: isProd
						? 'An unexpected error occurred. Please try again or report this issue.'
						: captured.message || 'An unexpected error occurred.',
					details: isProd
						? { requestId, timestamp }
						: {
								requestId,
								timestamp,
								method,
								path,
								name: captured.name,
								message: captured.message,
								stack: captured.stack,
							},
				},
			};
		},
	);
}
