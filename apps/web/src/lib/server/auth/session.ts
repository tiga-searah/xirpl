import type { AuthModel } from '@be/modules/auth/model';
import { isAdminRole } from '#lib/constants/habit-admin.ts';
import { API_URL } from '$app/env/private';
import { PUBLIC_API_URL } from '$app/env/public';

export { isAdminRole };

export type SessionUser = AuthModel['meResponse']['data'];

export interface SessionResolution {
  user: SessionUser | null;
  isAdmin: boolean;
  setCookies: string[];
}

export type FetchLike = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

export interface ResolveSessionOptions {
  apiUrl?: string;
  fetchFn?: FetchLike;
}

function getDefaultApiUrl(): string {
  return (
    API_URL ||
    PUBLIC_API_URL ||
    (import.meta.env?.DEV ? 'http://localhost:3601' : 'http://localhost:3601')
  );
}

function parseCookieHeader(cookieHeader: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const name = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (name) map.set(name, value);
  }
  return map;
}

function serializeCookies(map: Map<string, string>): string {
  return Array.from(map.entries())
    .map(([name, value]) => `${name}=${value}`)
    .join('; ');
}

function extractSetCookies(headers: Headers): string[] {
  if (typeof headers.getSetCookie === 'function') {
    return headers.getSetCookie().filter(Boolean);
  }
  const single = headers.get('set-cookie');
  return single ? [single] : [];
}

function mergeSetCookiesIntoCookieHeader(
  originalCookieHeader: string,
  setCookies: string[],
  fallbackAccessToken?: string,
): string {
  const cookies = parseCookieHeader(originalCookieHeader);
  for (const header of setCookies) {
    const firstPart = header.split(';', 1)[0];
    if (!firstPart) continue;
    const idx = firstPart.indexOf('=');
    if (idx === -1) continue;
    const name = firstPart.slice(0, idx).trim();
    const value = firstPart.slice(idx + 1).trim();
    if (name) cookies.set(name, value);
  }
  if (fallbackAccessToken && !cookies.has('access_token')) {
    cookies.set('access_token', fallbackAccessToken);
  }
  return serializeCookies(cookies);
}

async function fetchMe(
  apiUrl: string,
  cookieHeader: string,
  fetchFn: FetchLike,
): Promise<{ ok: boolean; status: number; user: SessionUser | null }> {
  const res = await fetchFn(`${apiUrl}/me`, {
    method: 'GET',
    headers: { cookie: cookieHeader },
  });

  if (!res.ok) {
    return { ok: false, status: res.status, user: null };
  }

  const body = (await res.json()) as { data?: SessionUser | null };
  return { ok: true, status: res.status, user: body?.data ?? null };
}

export async function resolveSession(
  cookieHeader: string | null,
  options: ResolveSessionOptions = {},
): Promise<SessionResolution> {
  if (!cookieHeader) {
    return { user: null, isAdmin: false, setCookies: [] };
  }

  const parsedCookies = parseCookieHeader(cookieHeader);
  const hasAccessToken = parsedCookies.has('access_token');
  const hasRefreshToken = parsedCookies.has('refresh_token');

  if (!hasAccessToken && !hasRefreshToken) {
    return { user: null, isAdmin: false, setCookies: [] };
  }

  const apiUrl = options.apiUrl ?? getDefaultApiUrl();
  const fetchFn = options.fetchFn ?? fetch;

  try {
    if (hasAccessToken) {
      const me = await fetchMe(apiUrl, cookieHeader, fetchFn);
      if (me.ok) {
        return {
          user: me.user,
          isAdmin: isAdminRole(me.user?.role),
          setCookies: [],
        };
      }
      if (me.status !== 401 || !hasRefreshToken) {
        return { user: null, isAdmin: false, setCookies: [] };
      }
    }

    if (!hasRefreshToken) {
      return { user: null, isAdmin: false, setCookies: [] };
    }

    const refreshRes = await fetchFn(`${apiUrl}/auth/refresh`, {
      method: 'POST',
      headers: { cookie: cookieHeader },
    });

    if (!refreshRes.ok) {
      return { user: null, isAdmin: false, setCookies: [] };
    }

    const setCookies = extractSetCookies(refreshRes.headers);
    let fallbackAccessToken: string | undefined;
    try {
      const refreshBody = (await refreshRes.clone().json()) as {
        data?: { access_token?: string };
      };
      fallbackAccessToken = refreshBody?.data?.access_token;
    } catch {
      // Response body may be empty or non-JSON in mocks
    }

    const refreshedCookieHeader = mergeSetCookiesIntoCookieHeader(
      cookieHeader,
      setCookies,
      fallbackAccessToken,
    );

    const retryMe = await fetchMe(apiUrl, refreshedCookieHeader, fetchFn);
    if (!retryMe.ok) {
      return { user: null, isAdmin: false, setCookies };
    }

    return {
      user: retryMe.user,
      isAdmin: isAdminRole(retryMe.user?.role),
      setCookies,
    };
  } catch {
    return { user: null, isAdmin: false, setCookies: [] };
  }
}
