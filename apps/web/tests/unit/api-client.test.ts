import { afterEach, describe, expect, it, vi } from 'bun:test';
import {
  API_URL,
  authFetch,
  createApiClient,
  createAuthFetch,
  type FetchLike,
  fileUrl,
} from '#lib/client/api.ts';
import {
  downloadRecapPdf,
  downloadRecapXlsx,
} from '#lib/constants/habit-admin.ts';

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
    expect(data as unknown).toEqual({ ok: true });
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

describe('authFetch and downloadRecapPdf', () => {
  const originalFetch = globalThis.fetch;
  const originalDocument = globalThis.document;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    globalThis.document = originalDocument;
    vi.restoreAllMocks();
  });

  it('createAuthFetch retries once after /auth/refresh on 401', async () => {
    let attempts = 0;
    const mockFetch = vi.fn<FetchLike>(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/auth/refresh')) {
        return new Response(null, { status: 200 });
      }
      attempts++;
      if (attempts === 1) {
        return new Response(null, { status: 401 });
      }
      return new Response('ok', { status: 200 });
    });

    const fetcher = createAuthFetch('http://api.test', mockFetch);
    const res = await fetcher('http://api.test/journals/pdf?month=2026-04');

    expect(res.status).toBe(200);
    expect(await res.text()).toBe('ok');
    expect(attempts).toBe(2);
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });

  it('downloadRecapPdf uses authFetch to refresh on 401 and retry once', async () => {
    let pdfCalls = 0;
    let refreshCalls = 0;

    const mockFetch = vi.fn<FetchLike>(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.endsWith('/auth/refresh')) {
        refreshCalls++;
        return new Response(null, { status: 200 });
      }
      pdfCalls++;
      if (pdfCalls === 1) {
        return new Response(null, { status: 401 });
      }
      return new Response(new Blob(['%PDF-1.4']), { status: 200 });
    });

    const click = vi.fn();
    const anchor = { href: '', download: '', click };
    globalThis.fetch = mockFetch as unknown as typeof fetch;
    globalThis.document = {
      createElement: vi.fn(() => anchor),
    } as unknown as Document;
    const createObjectURL = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:recap');
    const revokeObjectURL = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {});

    // Sanity check: exported authFetch delegates to global fetch
    expect(typeof authFetch).toBe('function');

    await downloadRecapPdf(new Date(2026, 3, 1));

    expect(refreshCalls).toBe(1);
    expect(pdfCalls).toBe(2);
    expect(anchor.download).toBe('journal-recap-2026-04.pdf');
    expect(click).toHaveBeenCalledTimes(1);
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:recap');
  });

  it('downloadRecapXlsx downloads journal-recap-YYYY-MM.xlsx from /journals/xlsx', async () => {
    const mockFetch = vi.fn<FetchLike>(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      expect(url).toContain('/journals/xlsx?month=2026-04');
      return new Response(new Blob(['PK']), { status: 200 });
    });

    const click = vi.fn();
    const anchor = { href: '', download: '', click };
    globalThis.fetch = mockFetch as unknown as typeof fetch;
    globalThis.document = {
      createElement: vi.fn(() => anchor),
    } as unknown as Document;
    const createObjectURL = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:xlsx');
    const revokeObjectURL = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {});

    await downloadRecapXlsx(new Date(2026, 3, 1));

    expect(anchor.download).toBe('journal-recap-2026-04.xlsx');
    expect(click).toHaveBeenCalledTimes(1);
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:xlsx');
  });
});
