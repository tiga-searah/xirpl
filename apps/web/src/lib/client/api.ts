import type { App } from '@be/app';
import { treaty } from '@elysia/eden';
import { PUBLIC_API_URL } from '$app/env/public';

export const API_URL =
  PUBLIC_API_URL || (import.meta.env?.DEV ? 'http://localhost:3601' : '');

export type FetchLike = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

export function createAuthFetch(
  baseUrl: string = API_URL,
  customFetch?: FetchLike,
): typeof fetch {
  const doFetch: FetchLike =
    customFetch ?? ((input, init) => fetch(input, init));
  let refreshing: Promise<boolean> | null = null;

  async function refreshAccessToken() {
    if (!refreshing) {
      refreshing = doFetch(`${baseUrl}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      })
        .then((res) => res.ok)
        .catch(() => false)
        .finally(() => {
          refreshing = null;
        });
    }
    return refreshing;
  }

  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const res = await doFetch(input, init);
    if (res.status !== 401) return res;

    const url =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.href
          : input.url;
    if (url.endsWith('/auth/refresh')) return res;

    if (await refreshAccessToken()) return doFetch(input, init);
    return res;
  }) as typeof fetch;
}

export const authFetch = createAuthFetch();

export function createApiClient(
  baseUrl: string = API_URL,
  customFetch: FetchLike = fetch,
) {
  const fetcher = createAuthFetch(baseUrl, customFetch);

  // @ts-expect-error Eden App type inference depth
  return treaty<App>(baseUrl, {
    fetch: { credentials: 'include' },
    fetcher,
    // Eden coerces date-like strings into Date, including the `date` column which
    // is typed as a string in the schema. Disabled so responses match their types.
    parseDate: false,
  });
}

const api = createApiClient();

// Turn a filename from POST /s3/upload into a URL usable in <img src>.
export const fileUrl = (name: string) =>
  /^https?:\/\//.test(name) ? name : `${API_URL}/s3/${name}`;

export default api;
