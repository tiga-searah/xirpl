import { treaty } from '@elysia/eden';
import type { App } from '@xirpl/api/app';
import { PUBLIC_API_URL } from '$app/env/public';

let refreshPromise: Promise<boolean> | null = null;

function resolveBrowserOrigin(): string {
	if (PUBLIC_API_URL) {
		return PUBLIC_API_URL.replace(/\/$/, '');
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
export async function refreshSessionOnce(): Promise<boolean> {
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

async function fetchWithRefresh(
	input: RequestInfo | URL,
	init?: RequestInit,
): Promise<Response> {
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

	const refreshed = await refreshSessionOnce();
	if (!refreshed) {
		return response;
	}

	return fetch(input, {
		...init,
		credentials: 'include',
	});
}

/**
 * Browser Eden Treaty client typed against `@xirpl/api/app`.
 * Uses same-origin `/api` proxy in dev when `PUBLIC_API_URL` is empty.
 */
const fetcher: typeof fetch = Object.assign(fetchWithRefresh, {
	preconnect: fetch.preconnect,
});

export const api = treaty<App>(resolveBrowserOrigin(), {
	fetcher,
}).api;
