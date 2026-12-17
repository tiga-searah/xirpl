import { isRedirect } from '@sveltejs/kit';
import { describe, expect, it } from 'bun:test';
import { safeTarget } from '#lib/features/auth/redirect.ts';
import type { SessionUser } from '#lib/server/auth/session.ts';
import { load as adminLayoutLoad } from '../../src/routes/(admin)/admin/+layout.server.ts';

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

function makeLayoutEvent(options: {
  user: SessionUser | null;
  isAdmin: boolean;
  pathname?: string;
  search?: string;
  sidebarState?: string;
}) {
  const url = new URL(
    `http://localhost:3600${options.pathname ?? '/admin'}${options.search ?? ''}`,
  );
  return {
    url,
    locals: {
      user: options.user,
      isAdmin: options.isAdmin,
    },
    cookies: {
      get: (name: string) =>
        name === 'sidebar_state' ? options.sidebarState : undefined,
    },
  } as unknown as Parameters<typeof adminLayoutLoad>[0];
}

describe('(admin)/admin/+layout.server.ts', () => {
  it('redirects unauthenticated users to /login with encoded return path', async () => {
    const event = makeLayoutEvent({
      user: null,
      isAdmin: false,
      pathname: '/admin/habit',
      search: '?month=2026-04',
    });

    let caught: unknown;
    try {
      await adminLayoutLoad(event);
    } catch (err) {
      caught = err;
    }

    expect(isRedirect(caught)).toBe(true);
    if (isRedirect(caught)) {
      expect(caught.status).toBe(302);
      expect(caught.location).toBe(
        '/login?r=%2Fadmin%2Fhabit%3Fmonth%3D2026-04',
      );
    }
  });

  it('returns forbidden: true for authenticated non-admin users without exposing admin data', async () => {
    const student = makeUser('member');
    const event = makeLayoutEvent({
      user: student,
      isAdmin: false,
      sidebarState: 'true',
    });

    const result = await adminLayoutLoad(event);
    expect(result).toEqual({
      forbidden: true,
      user: student,
      defaultOpen: true,
    });
  });

  it('returns forbidden: false for admin users and reads sidebar_state cookie', async () => {
    const teacher = makeUser('teacher');
    const event = makeLayoutEvent({
      user: teacher,
      isAdmin: true,
      sidebarState: 'false',
    });

    const result = await adminLayoutLoad(event);
    expect(result).toEqual({
      forbidden: false,
      user: teacher,
      defaultOpen: false,
    });
  });
});

describe('safeTarget callback redirect sanitizer', () => {
  const origin = 'http://localhost:3600';

  it('rejects external, protocol-relative, backslash, and script URLs', () => {
    expect(safeTarget('https://evil.com', origin)).toBe('/');
    expect(safeTarget('http://evil.com/admin', origin)).toBe('/');
    expect(safeTarget('//evil.com', origin)).toBe('/');
    expect(safeTarget('///evil.com', origin)).toBe('/');
    expect(safeTarget('/\\evil.com', origin)).toBe('/');
    expect(safeTarget('/\t/evil.com', origin)).toBe('/');
    expect(safeTarget('/\n/evil.com', origin)).toBe('/');
    expect(safeTarget('/\r/evil.com', origin)).toBe('/');
    expect(safeTarget('/\0/evil.com', origin)).toBe('/');
    expect(safeTarget('javascript:alert(1)', origin)).toBe('/');
    expect(safeTarget('http://localhost:3600.evil.com/admin', origin)).toBe(
      '/',
    );
    expect(safeTarget('https://localhost:3600/admin', origin)).toBe('/');
    expect(safeTarget(null, origin)).toBe('/');
    expect(safeTarget('', origin)).toBe('/');
    expect(safeTarget('   ', origin)).toBe('/');
  });

  it('allows safe relative paths', () => {
    expect(safeTarget('/', origin)).toBe('/');
    expect(safeTarget('/habit', origin)).toBe('/habit');
    expect(safeTarget('/admin/habit', origin)).toBe('/admin/habit');
    expect(safeTarget('/bazzar-orders?tab=mine', origin)).toBe(
      '/bazzar-orders?tab=mine',
    );
  });

  it('allows same-origin absolute URLs and rejects cross-origin ones', () => {
    expect(safeTarget('http://localhost:3600/admin/habit', origin)).toBe(
      'http://localhost:3600/admin/habit',
    );
    expect(safeTarget('http://localhost:3620/habit', origin)).toBe('/');
  });
});
