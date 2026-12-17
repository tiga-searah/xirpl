import type { RequestEvent } from '@sveltejs/kit';
import { afterEach, describe, expect, it, vi } from 'bun:test';
import {
  type FetchLike,
  isAdminRole,
  resolveSession,
  type SessionUser,
} from '#lib/server/auth/session.ts';
import {
  applySecurityHeaders,
  SECURITY_HEADERS,
} from '#lib/server/security/headers.ts';
import { handleError as clientHandleError } from '../../src/hooks.client.ts';
import {
  handle,
  handleError as serverHandleError,
} from '../../src/hooks.server.ts';

function makeUser(role: SessionUser['role']): SessionUser {
  return {
    id: 'user-1',
    username: 'testuser',
    display_name: 'Test User',
    nis: 12345,
    role,
    email: 'test@example.com',
    avatar_url: null,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
    last_sign_in_at: null,
    updated_at: null,
  };
}

function makeMockEvent(options: {
  cookie?: string;
  pathname?: string;
  method?: string;
  host?: string;
  forwardedHost?: string;
  fetchImpl?: FetchLike;
}): RequestEvent {
  const headers = new Headers();
  if (options.cookie) {
    headers.set('cookie', options.cookie);
  }
  if (options.host) {
    headers.set('host', options.host);
  }
  if (options.forwardedHost) {
    headers.set('x-forwarded-host', options.forwardedHost);
  }
  const url = new URL(`http://localhost:3600${options.pathname ?? '/'}`);
  return {
    request: new Request(url, {
      method: options.method ?? 'GET',
      headers,
    }),
    url,
    fetch: (options.fetchImpl ?? vi.fn<FetchLike>()) as unknown as typeof fetch,
    locals: {
      user: null,
      isAdmin: false,
    },
  } as unknown as RequestEvent;
}

describe('isAdminRole', () => {
  it('returns true only for ADMIN_ROLES', () => {
    expect(isAdminRole('developer')).toBe(true);
    expect(isAdminRole('teacher')).toBe(true);
    expect(isAdminRole('homeroom_teacher')).toBe(true);
  });

  it('returns false for member, treasurer, secretary, leader, vice_leader, null, and undefined', () => {
    expect(isAdminRole('member')).toBe(false);
    expect(isAdminRole('treasurer')).toBe(false);
    expect(isAdminRole('secretary')).toBe(false);
    expect(isAdminRole('leader')).toBe(false);
    expect(isAdminRole('vice_leader')).toBe(false);
    expect(isAdminRole(null)).toBe(false);
    expect(isAdminRole(undefined)).toBe(false);
    expect(isAdminRole('')).toBe(false);
  });
});

describe('applySecurityHeaders', () => {
  it('sets all required security headers on a response', () => {
    const res = applySecurityHeaders(new Response('ok'));
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('Referrer-Policy')).toBe(
      'strict-origin-when-cross-origin',
    );
    expect(res.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
    expect(res.headers.get('Permissions-Policy')).toBe(
      'camera=(), microphone=(), geolocation=()',
    );
    expect(Object.keys(SECURITY_HEADERS)).toHaveLength(4);
  });

  it('does not overwrite an existing header', () => {
    const res = applySecurityHeaders(
      new Response('ok', {
        headers: { 'X-Frame-Options': 'DENY' },
      }),
    );
    expect(res.headers.get('X-Frame-Options')).toBe('DENY');
  });
});

describe('resolveSession', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns null session without calling fetch when auth cookies are absent', async () => {
    const mockFetch = vi.fn<FetchLike>();
    const empty = await resolveSession(null, {
      apiUrl: 'http://api.test',
      fetchFn: mockFetch,
    });
    const nonAuth = await resolveSession('sidebar_state=true', {
      apiUrl: 'http://api.test',
      fetchFn: mockFetch,
    });

    expect(empty).toEqual({ user: null, isAdmin: false, setCookies: [] });
    expect(nonAuth).toEqual({ user: null, isAdmin: false, setCookies: [] });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('forwards cookie header to /me and resolves admin status', async () => {
    const teacher = makeUser('teacher');
    const mockFetch = vi.fn<FetchLike>(async (input, init) => {
      expect(input).toBe('http://api.test/me');
      expect(new Headers(init?.headers).get('cookie')).toBe(
        'access_token=tok-1',
      );
      return new Response(
        JSON.stringify({ success: true, message: 'ok', data: teacher }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    });

    const session = await resolveSession('access_token=tok-1', {
      apiUrl: 'http://api.test',
      fetchFn: mockFetch,
    });

    expect(session.user).toEqual(JSON.parse(JSON.stringify(teacher)));
    expect(session.isAdmin).toBe(true);
    expect(session.setCookies).toEqual([]);
  });

  it('refreshes expired access_token on 401 when refresh_token is present and retries /me', async () => {
    const student = makeUser('leader');
    const seenCookies: string[] = [];

    const mockFetch = vi.fn<FetchLike>(async (input, init) => {
      const url = String(input);
      const cookie = new Headers(init?.headers).get('cookie') ?? '';
      seenCookies.push(cookie);

      if (url === 'http://api.test/me' && cookie.includes('access_token=old')) {
        return new Response(JSON.stringify({ success: false }), {
          status: 401,
        });
      }

      if (url === 'http://api.test/auth/refresh') {
        expect(init?.method).toBe('POST');
        const headers = new Headers({ 'content-type': 'application/json' });
        headers.append(
          'set-cookie',
          'access_token=new-tok; Path=/; HttpOnly; SameSite=Lax',
        );
        headers.append(
          'set-cookie',
          'refresh_token=rt-2; Path=/; HttpOnly; SameSite=Lax',
        );
        return new Response(
          JSON.stringify({
            success: true,
            data: { access_token: 'new-tok' },
          }),
          { status: 200, headers },
        );
      }

      if (
        url === 'http://api.test/me' &&
        cookie.includes('access_token=new-tok')
      ) {
        return new Response(
          JSON.stringify({ success: true, message: 'ok', data: student }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }

      return new Response(null, { status: 500 });
    });

    const session = await resolveSession(
      'access_token=old; refresh_token=rt-1',
      {
        apiUrl: 'http://api.test',
        fetchFn: mockFetch,
      },
    );

    expect(mockFetch).toHaveBeenCalledTimes(3);
    expect(seenCookies[2]).toContain('access_token=new-tok');
    expect(seenCookies[2]).toContain('refresh_token=rt-2');
    expect(session.user).toEqual(JSON.parse(JSON.stringify(student)));
    expect(session.isAdmin).toBe(false);
    expect(session.setCookies).toEqual([
      'access_token=new-tok; Path=/; HttpOnly; SameSite=Lax',
      'refresh_token=rt-2; Path=/; HttpOnly; SameSite=Lax',
    ]);
  });

  it('does not attempt refresh on 401 when refresh_token is missing', async () => {
    const mockFetch = vi.fn<FetchLike>(async () => {
      return new Response(null, { status: 401 });
    });

    const session = await resolveSession('access_token=expired', {
      apiUrl: 'http://api.test',
      fetchFn: mockFetch,
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(session).toEqual({ user: null, isAdmin: false, setCookies: [] });
  });

  it('returns null session when /auth/refresh fails', async () => {
    const mockFetch = vi.fn<FetchLike>(async () => {
      return new Response(null, { status: 401 });
    });

    const session = await resolveSession(
      'access_token=expired; refresh_token=bad',
      {
        apiUrl: 'http://api.test',
        fetchFn: mockFetch,
      },
    );

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(session).toEqual({ user: null, isAdmin: false, setCookies: [] });
  });

  it('handles network errors gracefully without throwing', async () => {
    const mockFetch = vi.fn<FetchLike>(async () => {
      throw new Error('ECONNREFUSED');
    });

    const session = await resolveSession('access_token=tok', {
      apiUrl: 'http://api.test',
      fetchFn: mockFetch,
    });

    expect(session).toEqual({ user: null, isAdmin: false, setCookies: [] });
  });
});

describe('hooks.server.ts and hooks.client.ts', () => {
  it('redirects admin-xirpl.tigasearah.my.id to https://xirpl.tigasearah.my.id/admin', async () => {
    const mockFetch = vi.fn<FetchLike>();
    const resolve = vi.fn(async () => new Response('ok', { status: 200 }));

    const response = await handle({
      event: makeMockEvent({
        forwardedHost: 'admin-xirpl.tigasearah.my.id',
        pathname: '/',
        fetchImpl: mockFetch,
      }),
      resolve,
    });

    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe(
      'https://xirpl.tigasearah.my.id/admin',
    );
    expect(mockFetch).not.toHaveBeenCalled();
    expect(resolve).not.toHaveBeenCalled();
  });

  it('populates event.locals, forwards refreshed Set-Cookie headers, and applies security headers', async () => {
    const devUser = makeUser('developer');
    const mockFetch = vi.fn<FetchLike>(async (input, init) => {
      const url = String(input);
      const cookie = new Headers(init?.headers).get('cookie') ?? '';

      if (url.endsWith('/me') && cookie.includes('access_token=stale')) {
        return new Response(null, { status: 401 });
      }
      if (url.endsWith('/auth/refresh')) {
        const headers = new Headers({ 'content-type': 'application/json' });
        headers.append('set-cookie', 'access_token=fresh; Path=/; HttpOnly');
        headers.append(
          'set-cookie',
          'refresh_token=rt-fresh; Path=/; HttpOnly',
        );
        return new Response(
          JSON.stringify({ success: true, data: { access_token: 'fresh' } }),
          { status: 200, headers },
        );
      }
      if (url.endsWith('/me') && cookie.includes('access_token=fresh')) {
        return new Response(JSON.stringify({ success: true, data: devUser }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(null, { status: 404 });
    });

    const event = makeMockEvent({
      cookie: 'access_token=stale; refresh_token=rt-old',
      pathname: '/admin',
      fetchImpl: mockFetch,
    });

    const response = await handle({
      event,
      resolve: async () => new Response('ok', { status: 200 }),
    });

    expect(event.locals.user).toEqual(JSON.parse(JSON.stringify(devUser)));
    expect(event.locals.isAdmin).toBe(true);
    expect(response.headers.getSetCookie()).toEqual([
      'access_token=fresh; Path=/; HttpOnly',
      'refresh_token=rt-fresh; Path=/; HttpOnly',
    ]);
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(response.headers.get('Referrer-Policy')).toBe(
      'strict-origin-when-cross-origin',
    );
    expect(response.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
    expect(response.headers.get('Permissions-Policy')).toBe(
      'camera=(), microphone=(), geolocation=()',
    );
  });

  it('formats server and client handleError responses safely', () => {
    const consoleSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);

    const server404 = serverHandleError({
      kind: 'framework',
      error: { status: 404, message: 'Not Found' },
      event: makeMockEvent({ pathname: '/nope' }),
    });
    expect(server404).toEqual({ message: 'Not Found' });

    const server500 = serverHandleError({
      kind: 'unknown',
      error: new Error('secret db failure'),
      event: makeMockEvent({ pathname: '/boom' }),
    });
    expect(server500).toEqual({
      message: 'Terjadi kesalahan pada server. Silakan coba lagi.',
    });

    const client500 = clientHandleError({
      kind: 'unknown',
      error: new Error('boom'),
      event: {} as never,
    });
    expect(client500).toEqual({
      message: 'Terjadi kesalahan pada aplikasi. Silakan muat ulang halaman.',
    });

    expect(consoleSpy).toHaveBeenCalledTimes(2);
    consoleSpy.mockRestore();
  });
});
