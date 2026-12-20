import { Elysia, NotFound, ParseError, ValidationError } from 'elysia';
import { AppError } from '../lib/utils/errors';

export function errorHandler() {
	return new Elysia({ name: 'error-handler' }).onError(
		'global',
		({ error, set }) => {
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
						details: error.all,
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
						details: null,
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
						details: null,
					},
				};
			}

			console.error('Unhandled API error:', error);
			set.status = 500;
			return {
				success: false as const,
				error: {
					code: 'INTERNAL_SERVER_ERROR' as const,
					message: 'An unexpected error occurred.',
					details: null,
				},
			};
		},
	);
}
