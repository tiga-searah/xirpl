import { createContext } from 'svelte';
import { api } from '#lib/api/client.js';
import { ApiError, unwrapApi } from '#lib/api/envelope.js';
import type { AuthUser } from '#lib/api/types.js';
import { sanitizeNextPath } from '#lib/utils/format.js';
import { goto } from '$app/navigation';
import { page } from '$app/state';

export const [getAuthContext, setAuthContext] = createContext<AuthState>();

const SESSION_HINT_KEY = 'xirpl-has-session';

function readSessionHint(): boolean {
	if (typeof localStorage === 'undefined') return false;
	try {
		return localStorage.getItem(SESSION_HINT_KEY) === '1';
	} catch {
		return false;
	}
}

function writeSessionHint(value: boolean) {
	if (typeof localStorage === 'undefined') return;
	try {
		if (value) {
			localStorage.setItem(SESSION_HINT_KEY, '1');
		} else {
			localStorage.removeItem(SESSION_HINT_KEY);
		}
	} catch {
		// Ignore storage errors.
	}
}

export class AuthState {
	user = $state.raw<AuthUser | null>(null);
	loading = $state(true);
	error = $state<string | null>(null);
	hasSessionHint = $state(readSessionHint());
	#inflight: Promise<AuthUser | null> | null = null;

	/**
	 * Loads the current authenticated user from `GET /api/users/me` on the client.
	 * Deduplicates concurrent calls and redirects to `/login?next=...` on `401`.
	 * @param options Pass `{ force: true }` to refetch after profile mutations.
	 */
	async load(options?: AuthLoadOptions): Promise<AuthUser | null> {
		if (this.user && !options?.force) {
			this.loading = false;
			return this.user;
		}
		if (this.#inflight && !options?.force) {
			return this.#inflight;
		}

		this.loading = !this.user;
		this.error = null;

		const request = api.users.me
			.get()
			.then(async (response) => {
				const user = unwrapApi(response).data;
				this.user = user;
				this.hasSessionHint = true;
				writeSessionHint(true);
				return user;
			})
			.catch(async (err: unknown) => {
				if (err instanceof ApiError && err.status === 401) {
					this.user = null;
					this.hasSessionHint = false;
					writeSessionHint(false);
					if (options?.redirectOnUnauth !== false) {
						const nextPath = sanitizeNextPath(
							`${page.url.pathname}${page.url.search}`,
						);
						await goto(`/login?next=${encodeURIComponent(nextPath)}`, {
							replace: true,
						});
					}
					return null;
				}
				this.error =
					err instanceof Error ? err.message : 'Gagal memuat akunmu.';
				return null;
			})
			.finally(() => {
				this.loading = false;
				this.#inflight = null;
			});

		this.#inflight = request;
		return request;
	}

	/**
	 * Clears cached user state (used on logout or account switch).
	 */
	clear() {
		this.user = null;
		this.error = null;
		this.loading = true;
		this.hasSessionHint = false;
		writeSessionHint(false);
	}
}

interface AuthLoadOptions {
	force?: boolean;
	redirectOnUnauth?: boolean;
}
