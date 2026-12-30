import type { GamificationPayload } from './types';

/**
 * Normalized API error carrying HTTP status, backend error code, and optional field errors.
 */
export class ApiError extends Error implements ApiErrorShape {
	readonly status: number;
	readonly code: string;
	readonly details?: unknown;
	readonly fieldErrors?: Record<string, string>;

	constructor(input: ApiErrorShape) {
		super(input.message);
		this.name = 'ApiError';
		this.status = input.status;
		this.code = input.code;
		this.details = input.details;
		this.fieldErrors = input.fieldErrors;
	}
}

/**
 * Returns true when a gamification payload contains any XP gain or unlock event.
 * @param payload Optional gamification envelope payload.
 */
export function hasGamificationEvents(
	payload: GamificationPayload | undefined,
): payload is GamificationPayload {
	if (!payload) return false;
	return (
		payload.xpGained > 0 ||
		payload.badges.length > 0 ||
		payload.achievements.length > 0 ||
		payload.decorations.length > 0 ||
		payload.quests.some((quest) => quest.completed)
	);
}

/**
 * Extracts `{ status, code, message, fieldErrors }` from an Eden error value or HTTP body.
 * @param status HTTP status code returned by the API.
 * @param errorValue Raw error payload from Eden or `response.json()`.
 */
export function normalizeApiError(status: number, errorValue: unknown) {
	if (typeof errorValue === 'object' && errorValue !== null) {
		const rawNested =
			'error' in errorValue &&
			typeof errorValue.error === 'object' &&
			errorValue.error !== null
				? errorValue.error
				: errorValue;

		const code =
			'code' in rawNested && typeof rawNested.code === 'string'
				? rawNested.code
				: `HTTP_${status}`;
		const message =
			'message' in rawNested && typeof rawNested.message === 'string'
				? rawNested.message
				: 'message' in errorValue && typeof errorValue.message === 'string'
					? errorValue.message
					: `Permintaan gagal dengan status ${status}.`;

		const rawDetails = 'details' in rawNested ? rawNested.details : undefined;
		let fieldErrors: Record<string, string> | undefined;
		if (
			typeof rawDetails === 'object' &&
			rawDetails !== null &&
			!Array.isArray(rawDetails)
		) {
			const mapped: Record<string, string> = {};
			for (const [key, value] of Object.entries(rawDetails)) {
				if (typeof value === 'string') {
					mapped[key] = value;
				}
			}
			if (Object.keys(mapped).length > 0) {
				fieldErrors = mapped;
			}
		}

		return new ApiError({
			status,
			code,
			message,
			details: rawDetails,
			fieldErrors,
		});
	}

	if (typeof errorValue === 'string' && errorValue.trim().length > 0) {
		return new ApiError({
			status,
			code: `HTTP_${status}`,
			message: errorValue.trim(),
		});
	}

	return new ApiError({
		status,
		code: `HTTP_${status}`,
		message: `Permintaan gagal dengan status ${status}.`,
	});
}

/**
 * Unwraps an Eden Treaty response envelope, throwing `ApiError` on failure and
 * forwarding any non-empty `gamification` payload to the optional reward hook.
 * @param result Eden response object (`{ data, error, status }`).
 * @param onGamification Optional callback receiving non-empty gamification updates.
 */
export function unwrapApi<T, M = undefined>(
	result: EdenResponse<T, M>,
	onGamification?: (payload: GamificationPayload) => void,
): ApiResult<T, M> {
	if (result.error) {
		throw normalizeApiError(result.error.status, result.error.value);
	}

	const body = result.data;
	if (
		typeof body !== 'object' ||
		body === null ||
		!('success' in body) ||
		body.success !== true
	) {
		throw normalizeApiError(result.status || 500, body);
	}

	if (onGamification && hasGamificationEvents(body.gamification)) {
		onGamification(body.gamification);
	}

	return {
		data: body.data,
		meta: body.meta,
		gamification: body.gamification,
	};
}

export interface ApiEnvelope<T, M = unknown> {
	success: true;
	data: T;
	meta?: M;
	gamification?: GamificationPayload;
}

export interface ApiResult<T, M = unknown> {
	data: T;
	meta?: M;
	gamification?: GamificationPayload;
}

export interface ApiErrorShape {
	status: number;
	code: string;
	message: string;
	details?: unknown;
	fieldErrors?: Record<string, string>;
}

interface EdenResponse<T, M> {
	data: ApiEnvelope<T, M> | null | undefined;
	error: { status: number; value: unknown } | null | undefined;
	status: number;
}
