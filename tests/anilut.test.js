// @vitest-environment node
import { test, expect, vi, afterEach } from 'vitest';
import { GET } from '@/app/stream-sources/route';

afterEach(() => vi.unstubAllGlobals());
const entry = { title: 'Example', slug: 'example', kind: 'series', path: '/series/example' };
const request = () => GET(new Request('http://localhost/stream-sources?title=Example+Season+2&episode=3'));
const reply = data => Response.json({ success: true, data });
test('resolves only the matching episode and deduplicates approved players', async () => {
  const path = '/episode/example-2x3/';
  const url = 'https://filesforever.link/embed/test';
  const mock = vi.fn().mockResolvedValueOnce(reply([entry]))
    .mockResolvedValueOnce(reply({ page: entry, episodeLinks: [
      { slug: 'example', season: 1, episode: 3, path: '/episode/example-1x3/' },
      { slug: 'example', season: 2, episode: 3, path },
    ] }))
    .mockResolvedValueOnce(reply([{ url }, { url }, { url: 'https://unknown.example/video' }]));
  vi.stubGlobal('fetch', mock);
  expect(await (await request()).json()).toEqual({ sources: [{ id: 'anilut-0', server: 'Anilut 1', embedUrl: url }] });
  expect(new URL(mock.mock.calls[2][0]).searchParams.get('path')).toBe(path);
});
test('declines ambiguous series', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply([entry, entry])));
  expect(await (await request()).json()).toEqual({ sources: [] });
});
