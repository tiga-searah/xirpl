import { describe, expect, it, vi } from 'vitest';
import {
  API_URL,
  createApiClient,
  type FetchLike,
  fileUrl,
} from '#lib/client/api.ts';

describe('api client', () => {
  it('formats fileUrl for relative filenames and absolute URLs', () => {
    expect(fileUrl('proof-123.webp')).toBe(`${API_URL}/s3/proof-123.webp`);
    expect(fileUrl('https://cdn.example.com/a.webp')).toBe(
      'https://cdn.example.com/a.webp',
    );
    expect(fileUrl('http://localhost:9000/bucket/a.webp')).toBe(
      'http://localhost:9000/bucket/a.webp',
    );
  });

  it('passes through successful responses without calling /auth/refresh', async () => {
    const mockFetch = vi.fn<FetchLike>(async () => {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });

    const client = createApiClient('http://api.test', mockFetch);
    const { data, status } = await client.health.get();

    expect(status).toBe(200);
    expect(data).toEqual({ ok: true });
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('refreshes token once on 401 and retries failed requests', async () => {
    let callCount = 0;
    let refreshCount = 0;

    const mockFetch = vi.fn<FetchLike>(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/auth/refresh')) {
        refreshCount++;
        return new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }

      callCount++;
      if (callCount <= 2) {
        return new Response(JSON.stringify({ error: 'unauthorized' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });

    const client = createApiClient('http://api.test', mockFetch);

    // Concurrent 401 calls should share a single in-flight /auth/refresh request
    const [r1, r2] = await Promise.all([
      client.health.get(),
      client.health.get(),
    ]);

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(refreshCount).toBe(1);
    expect(callCount).toBe(4);
  });

  it('does not loop when /auth/refresh itself returns 401', async () => {
    const mockFetch = vi.fn<FetchLike>(async () => {
      return new Response(JSON.stringify({ error: 'invalid refresh' }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      });
    });

    const client = createApiClient('http://api.test', mockFetch);
    const { status } = await client.auth.refresh.post();

    expect(status).toBe(401);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('returns the original 401 when refresh fails', async () => {
    const mockFetch = vi.fn<FetchLike>(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/auth/refresh')) {
        return new Response(null, { status: 401 });
      }
      return new Response(JSON.stringify({ error: 'unauthorized' }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      });
    });

    const client = createApiClient('http://api.test', mockFetch);
    const { status } = await client.health.get();

    expect(status).toBe(401);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});
