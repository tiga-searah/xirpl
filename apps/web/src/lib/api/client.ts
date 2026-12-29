import { treaty } from '@elysia/eden';
import type { App } from '@xirpl/api/app';
import { API_URL } from '$app/env/public';

const fetcher: typeof fetch = Object.assign(fetchWithRefresh, {
	preconnect: fetch.preconnect,
});

export const API_BASE_URL = API_URL ? API_URL.replace(/\/$/, '') : '';

export const api = treaty<App>(resolveBrowserOrigin(), {
	fetcher,
}).api;

let refreshPromise: Promise<boolean> | null = null;

function resolveBrowserOrigin() {
	if (API_BASE_URL) {
		return API_BASE_URL;
	}
	if (typeof window !== 'undefined') {
		return window.location.origin;
	}
	return 'http://127.0.0.1:5173';
}

/**
 * Executes a single-flight `POST /api/auth/refresh` request so concurrent 401s
 * share one atomic refresh token rotation instead of invalidating each other.
 * @returns True when the session was refreshed successfully.
 */
export async function refreshSessionOnce() {
	if (refreshPromise) {
		return refreshPromise;
	}

	refreshPromise = fetch(`${resolveBrowserOrigin()}/api/auth/refresh`, {
		method: 'POST',
		credentials: 'include',
	})
		.then((response) => response.ok)
		.catch(() => false)
		.finally(() => {
			refreshPromise = null;
		});

	return refreshPromise;
}

/**
 * Fetches an API endpoint with credentials and single-flight 401 session refresh.
 * @param input Request URL or Request instance.
 * @param init Optional fetch configuration.
 */
export async function fetchWithRefresh(
	input: RequestInfo | URL,
	init?: RequestInit,
) {
	const response = await fetch(input, {
		...init,
		credentials: 'include',
	});

	const url = typeof input === 'string' ? input : input.toString();
	if (
		response.status !== 401 ||
		url.includes('/api/auth/login') ||
		url.includes('/api/auth/refresh')
	) {
		return response;
	}

	if (!(await refreshSessionOnce())) {
		return response;
	}

	return fetch(input, {
		...init,
		credentials: 'include',
	});
}
