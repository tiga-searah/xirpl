import { describe, expect, it } from 'bun:test';
import { safeTarget } from '#lib/features/auth/redirect.ts';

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
