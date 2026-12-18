import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { proxyToBackend, resetCircuitBreaker } from '../lib/backendProxy';

const makeResponse = (body, init = {}) => new Response(body, init);

describe('proxyToBackend failover', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    resetCircuitBreaker();
    process.env.BACKEND_ORIGIN = 'https://primary.example.com';
    process.env.BACKEND_FALLBACK_ORIGIN = 'https://fallback.example.com';
    process.env.BACKEND_PRIMARY_COOLDOWN_MS = '60000';
    delete process.env.INTERNAL_PROXY_SECRET;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.env = { ...originalEnv };
    resetCircuitBreaker();
  });

  it('uses primary when healthy and preserves multiple Set-Cookie headers', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      expect(url).toBe('https://primary.example.com/api/home/dashboard?limit=18');
      const headers = new Headers({ 'content-type': 'application/json' });
      headers.append('set-cookie', 'a=1; HttpOnly');
      headers.append('set-cookie', 'b=2; Secure');
      return makeResponse('{"success":true}', { status: 200, headers });
    });

    const req = new Request('https://sakuratv-mu.vercel.app/api/home/dashboard?limit=18');
    const res = await proxyToBackend(req);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-sakuratv-backend')).toBe('primary');
    expect(res.headers.get('x-sakuratv-failover')).toBeNull();
    expect(res.headers.getSetCookie()).toEqual(['a=1; HttpOnly', 'b=2; Secure']);
    expect(await res.text()).toBe('{"success":true}');
  });

  it('fails over to fallback on Render 502 no-deploy and opens cooldown', async () => {
    const calls = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      calls.push(url);
      if (url.startsWith('https://primary.example.com')) {
        return makeResponse('Bad Gateway', {
          status: 502,
          headers: { 'x-render-routing': 'no-deploy' },
        });
      }
      return makeResponse('{"success":true,"from":"fallback"}', {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });

    const first = await proxyToBackend(new Request('https://sakuratv-mu.vercel.app/api/home/dashboard'));
    expect(first.status).toBe(200);
    expect(first.headers.get('x-sakuratv-backend')).toBe('fallback');
    expect(first.headers.get('x-sakuratv-failover')).toBe('1');
    expect(await first.json()).toEqual({ success: true, from: 'fallback' });
    expect(calls).toEqual([
      'https://primary.example.com/api/home/dashboard',
      'https://fallback.example.com/api/home/dashboard',
    ]);

    // Second request skips primary while cooldown is active.
    const second = await proxyToBackend(new Request('https://sakuratv-mu.vercel.app/api/home/dashboard'));
    expect(second.status).toBe(200);
    expect(second.headers.get('x-sakuratv-backend')).toBe('fallback');
    expect(calls).toEqual([
      'https://primary.example.com/api/home/dashboard',
      'https://fallback.example.com/api/home/dashboard',
      'https://fallback.example.com/api/home/dashboard',
    ]);
  });

  it('does not fail over on normal 4xx client errors', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      makeResponse('{"success":false}', { status: 401 })
    );
    const res = await proxyToBackend(new Request('https://sakuratv-mu.vercel.app/api/user/me'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(401);
    expect(res.headers.get('x-sakuratv-backend')).toBe('primary');
  });

  it('fails over POST when Render returns 502 no-deploy, but not on ambiguous 500', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(makeResponse('Bad Gateway', {
        status: 502,
        headers: { 'x-render-routing': 'no-deploy' },
      }))
      .mockResolvedValueOnce(makeResponse('{"ok":true}', { status: 201 }));

    const post1 = await proxyToBackend(new Request('https://sakuratv-mu.vercel.app/api/comments', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'hi' }),
    }));
    expect(post1.status).toBe(201);
    expect(post1.headers.get('x-sakuratv-backend')).toBe('fallback');
    expect(fetchMock).toHaveBeenCalledTimes(2);

    resetCircuitBreaker();
    fetchMock.mockReset();
    fetchMock.mockResolvedValueOnce(makeResponse('{"error":"boom"}', { status: 500 }));

    const post2 = await proxyToBackend(new Request('https://sakuratv-mu.vercel.app/api/comments', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'hi' }),
    }));
    expect(post2.status).toBe(500);
    expect(post2.headers.get('x-sakuratv-backend')).toBe('primary');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('fails over GET on primary network error', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(makeResponse('{"ok":true}', { status: 200 }));

    const res = await proxyToBackend(new Request('https://sakuratv-mu.vercel.app/api/health'));
    expect(res.status).toBe(200);
    expect(res.headers.get('x-sakuratv-backend')).toBe('fallback');
  });
});
