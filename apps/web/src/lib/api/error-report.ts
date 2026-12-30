import { toast } from 'svelte-sonner';
import { api } from './client.js';
import { ApiError, unwrapApi } from './envelope.js';

export interface ErrorReportInput {
	error?: unknown;
	status?: number;
	code?: string;
	message?: string;
	details?: unknown;
	note?: string;
}

/**
 * Returns true when an error is ambiguous (5xx, network failure, or unknown runtime error)
 * and warrants offering a one-click admin report button.
 */
export function isAmbiguousError(error: unknown): boolean {
	if (error instanceof ApiError) {
		return error.status >= 500 || error.status === 0;
	}
	return true;
}

export function buildErrorReportPayload(input: ErrorReportInput) {
	const apiErr = input.error instanceof ApiError ? input.error : null;
	const errObj = input.error instanceof Error ? input.error : null;
	const resolvedDetails =
		input.details ??
		apiErr?.details ??
		(errObj?.stack ? { stack: errObj.stack } : undefined);
	const requestId =
		resolvedDetails &&
		typeof resolvedDetails === 'object' &&
		'requestId' in resolvedDetails &&
		typeof (resolvedDetails as { requestId?: unknown }).requestId === 'string'
			? (resolvedDetails as { requestId: string }).requestId
			: undefined;

	return {
		requestId,
		status: input.status ?? apiErr?.status,
		code: input.code ?? apiErr?.code,
		message:
			input.message ??
			apiErr?.message ??
			errObj?.message ??
			'Terjadi kesalahan yang tidak diketahui.',
		url: typeof window !== 'undefined' ? window.location.href : undefined,
		details: resolvedDetails,
		note: input.note,
	};
}

/**
 * Sends a diagnostic error report to all active admin emails via `POST /error-reports`.
 */
export async function sendErrorReport(input: ErrorReportInput) {
	const res = unwrapApi(
		await api['error-reports'].post(buildErrorReportPayload(input)),
	);
	return res.data;
}

/**
 * Displays an error toast, automatically attaching a "Laporkan" action button
 * for ambiguous errors (5xx, upload/network failures, unexpected exceptions).
 */
export function toastError(error: unknown, fallback: string) {
	const message =
		error instanceof ApiError
			? error.message
			: error instanceof Error && error.message
				? error.message
				: fallback;

	if (!isAmbiguousError(error)) {
		toast.error(message);
		return;
	}

	toast.error(message, {
		duration: 8_000,
		action: {
			label: 'Laporkan',
			onClick: () => {
				void sendErrorReport({ error, message })
					.then((data) => {
						toast.success(
							data.delivered
								? `Laporan terkirim ke admin (#${data.reportId}).`
								: `Laporan tercatat (#${data.reportId}).`,
						);
					})
					.catch(() => {
						toast.error('Gagal mengirim laporan error.');
					});
			},
		},
	});
}
