import { afterEach, expect, test, vi } from 'vitest';
import { GET } from '@/app/anilist-id/route';

const lookup = mal => GET(new Request('https://example.org/anilist-id?mal=' + mal));
afterEach(() => vi.unstubAllGlobals());

test('only a matching numeric MAL ID is mapped to an AniList anime', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({
    data: { Media: { id: 151807, idMal: 52299 } },
  })));
  const response = await lookup('52299');
  expect(await response.json()).toEqual({ id: 151807 });
  const [url, options] = fetch.mock.calls[0];
  expect(url).toBe('https://graphql.anilist.co');
  expect(JSON.parse(options.body).variables).toEqual({ mal: 52299 });
  expect(options.method).toBe('POST');
});

test('rejects invalid, synthetic, and mismatched IDs', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({
    data: { Media: { id: 151807, idMal: 52299 } },
  })));
  for (const id of ['0', '1.5', '-12', '10000021', 'abc']) {
    expect((await lookup(id)).status).toBe(400);
  }
  expect(fetch).not.toHaveBeenCalled();
  expect((await lookup('21')).status).toBe(404);
});

test('a failed lookup never substitutes a MAL ID', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('timeout')));
  const response = await lookup('52299');
  expect(response.status).toBe(502);
  expect(await response.json()).toEqual({ id: null });
});
