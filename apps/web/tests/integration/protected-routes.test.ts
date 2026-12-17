import { isRedirect } from '@sveltejs/kit';
import { describe, expect, it } from 'bun:test';
import type { SessionUser } from '#lib/server/auth/session.ts';
import { load as bazzarLoad } from '../../src/routes/(public)/bazzar-orders/+page.server.ts';
import { load as habitLoad } from '../../src/routes/(public)/habit/+page.server.ts';
import { load as habitAdminLoad } from '../../src/routes/(public)/habit/admin/+page.server.ts';
import { load as leaderboardLoad } from '../../src/routes/(public)/leaderboard/+page.server.ts';

function makeUser(role: SessionUser['role'] = 'member'): SessionUser {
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

function makeEvent<T extends (event: never) => unknown>(
  pathname: string,
  search: string,
  user: SessionUser | null,
): Parameters<T>[0] {
  return {
    url: new URL(`http://localhost:3600${pathname}${search}`),
    locals: { user, isAdmin: false },
  } as unknown as Parameters<T>[0];
}

function captureRedirect(fn: () => unknown) {
  try {
    fn();
  } catch (err) {
    return err;
  }
  return null;
}

describe('protected public routes server loads', () => {
  it('redirects unauthenticated visitors from /habit, /leaderboard, and /bazzar-orders to /login with return query', () => {
    const cases: { run: () => unknown; expected: string }[] = [
      {
        run: () =>
          habitLoad(
            makeEvent<typeof habitLoad>('/habit', '?date=2026-04-10', null),
          ),
        expected: '/login?r=%2Fhabit%3Fdate%3D2026-04-10',
      },
      {
        run: () =>
          leaderboardLoad(
            makeEvent<typeof leaderboardLoad>('/leaderboard', '', null),
          ),
        expected: '/login?r=%2Fleaderboard',
      },
      {
        run: () =>
          bazzarLoad(
            makeEvent<typeof bazzarLoad>('/bazzar-orders', '?view=table', null),
          ),
        expected: '/login?r=%2Fbazzar-orders%3Fview%3Dtable',
      },
    ];

    for (const c of cases) {
      const err = captureRedirect(c.run);
      expect(isRedirect(err)).toBe(true);
      if (isRedirect(err)) {
        expect(err.status).toBe(302);
        expect(err.location).toBe(c.expected);
      }
    }
  });

  it('returns { user } for authenticated visitors on /habit, /leaderboard, and /bazzar-orders', () => {
    const student = makeUser('member');
    expect(
      habitLoad(makeEvent<typeof habitLoad>('/habit', '', student)),
    ).toEqual({ user: student });
    expect(
      leaderboardLoad(
        makeEvent<typeof leaderboardLoad>('/leaderboard', '', student),
      ),
    ).toEqual({ user: student });
    expect(
      bazzarLoad(makeEvent<typeof bazzarLoad>('/bazzar-orders', '', student)),
    ).toEqual({ user: student });
  });

  it('redirects /habit/admin to /admin/habit', () => {
    const err = captureRedirect(() =>
      habitAdminLoad(
        makeEvent<typeof habitAdminLoad>('/habit/admin', '', null),
      ),
    );
    expect(isRedirect(err)).toBe(true);
    if (isRedirect(err)) {
      expect(err.status).toBe(302);
      expect(err.location).toBe('/admin/habit');
    }
  });
});
