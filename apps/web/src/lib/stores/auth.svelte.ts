import { createContext } from 'svelte';
import { api } from '#lib/api/client.js';
import { ApiError, unwrapApi } from '#lib/api/envelope.js';
import type { AuthUser } from '#lib/api/types.js';
import { sanitizeNextPath } from '#lib/utils/format.js';
import { goto } from '$app/navigation';
import { page } from '$app/state';

export const [getAuthContext, setAuthContext] = createContext<AuthState>();

export class AuthState {
	user = $state.raw<AuthUser | null>(null);
	loading = $state(true);
	error = $state<string | null>(null);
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
				const result = unwrapApi(response);
				const user = result.data as AuthUser;
				this.user = user;
				return user;
			})
			.catch(async (err: unknown) => {
				if (err instanceof ApiError && err.status === 401) {
					this.user = null;
					const nextPath = sanitizeNextPath(
						`${page.url.pathname}${page.url.search}`,
					);
					await goto(`/login?next=${encodeURIComponent(nextPath)}`, {
						replace: true,
					});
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
	}
}

interface AuthLoadOptions {
	force?: boolean;
}
