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
test('resolves suffix-slug series and multi-season episodes via season query', async () => {
  const opEntry = { title: 'One Piece', slug: 'one-piece-dub-sub', kind: 'series', path: '/series/one-piece-dub-sub' };
  const epPath = '/episode/one-piece-2x62/';
  const embed = 'https://ravok.buzz/video/abc';
  const mock = vi.fn()
    .mockResolvedValueOnce(reply([opEntry]))
    .mockResolvedValueOnce(reply({
      page: opEntry,
      seasons: [{ season: 1, path: '/series/one-piece-dub-sub/season/1' }, { season: 2, path: '/series/one-piece-dub-sub/season/2' }],
      episodeLinks: [{ slug: 'one-piece', season: 1, episode: 6, path: '/episode/one-piece-1x6/' }],
    }))
    .mockResolvedValueOnce(reply({
      page: { kind: 'season', slug: 'one-piece-dub-sub', season: 2 },
      episodeLinks: [{ slug: 'other', season: 2, episode: 62, path: '/episode/other-2x62/' }, { slug: 'one-piece', season: 2, episode: 62, path: epPath }],
    }))
    .mockResolvedValueOnce(reply([{ url: embed }]));
  vi.stubGlobal('fetch', mock);
  const res = await GET(new Request('http://localhost/stream-sources?title=One+Piece&season=2&episode=62'));
  expect(await res.json()).toEqual({ sources: [{ id: 'anilut-0', server: 'Anilut 1', embedUrl: embed }] });
  expect(new URL(mock.mock.calls[2][0]).searchParams.get('season')).toBe('2');
  expect(new URL(mock.mock.calls[3][0]).searchParams.get('path')).toBe(epPath);
});
test('resolves punctuated slugs and checks page 2 of search when needed', async () => {
  const dbEntry = { title: 'Dragon Ball Super: Beerus', slug: 'dragon-ball-super:-beerus', kind: 'series', path: '/series/dragon-ball-super:-beerus' };
  const epPath = '/episode/dragon-ball-super:-beerus-1x1/';
  const embed = 'https://filesforever.link/embed/beerus1';
  const mock = vi.fn()
    .mockResolvedValueOnce(Response.json({ success: true, hasNextPage: true, data: [] }))
    .mockResolvedValueOnce(Response.json({ success: true, hasNextPage: false, data: [dbEntry] }))
    .mockResolvedValueOnce(reply({ page: dbEntry, episodeLinks: [{ slug: dbEntry.slug, season: 1, episode: 1, path: epPath }] }))
    .mockResolvedValueOnce(reply([{ url: embed }]));
  vi.stubGlobal('fetch', mock);
  const res = await GET(new Request('http://localhost/stream-sources?title=Dragon+Ball+Super%3A+Beerus&episode=1&season=1'));
  expect(await res.json()).toEqual({ sources: [{ id: 'anilut-0', server: 'Anilut 1', embedUrl: embed }] });
  expect(new URL(mock.mock.calls[1][0]).searchParams.get('page')).toBe('2');
});
test('matches titles that carry a trailing dub/sub edition label', async () => {
  const hxh = { title: 'Hunter x Hunter Hindi Dub', slug: 'hunter-x-hunter-hindi-dub', kind: 'series', path: '/series/hunter-x-hunter-hindi-dub' };
  const epPath = '/episode/hunter-x-hunter-1x1/';
  const embed = 'https://rubystm.com/e/hxh1';
  const mock = vi.fn()
    .mockResolvedValueOnce(reply([hxh]))
    .mockResolvedValueOnce(reply({ page: hxh, episodeLinks: [{ slug: 'hunter-x-hunter', season: 1, episode: 1, path: epPath }] }))
    .mockResolvedValueOnce(reply([{ url: embed }]));
  vi.stubGlobal('fetch', mock);
  const res = await GET(new Request('http://localhost/stream-sources?title=Hunter+x+Hunter&episode=1&season=1'));
  expect(await res.json()).toEqual({ sources: [{ id: 'anilut-0', server: 'Anilut 1', embedUrl: embed }] });
});
test('resolves movie paths, diacritics, year tags, and duplicate uploads', async () => {
  const movie = { title: 'A Silent Voice: The Movie', slug: 'a-silent-voice-the-movie', kind: 'movie', path: '/movies/a-silent-voice-the-movie' };
  const embedMovie = 'https://rubystm.com/e/voice';
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(reply([movie]))
    .mockResolvedValueOnce(reply([{ url: embedMovie }])));
  const movieRes = await GET(new Request('http://localhost/stream-sources?title=A+Silent+Voice&episode=1&season=0&kind=movie'));
  expect(await movieRes.json()).toEqual({ sources: [{ id: 'anilut-0', server: 'Anilut 1', embedUrl: embedMovie }] });

  const dn1 = { title: 'Death Note', slug: 'death-note-1', kind: 'series', path: '/series/death-note-1' };
  const dn720 = { title: 'Death Note', slug: 'death-note-720p', kind: 'series', path: '/series/death-note-720p' };
  const embedDn = 'https://rubystm.com/e/dn37';
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(reply([dn1, dn720]))
    .mockResolvedValueOnce(reply({ page: dn720, episodeLinks: [{ slug: 'death-note', season: 1, episode: 37, path: '/episode/death-note-1x37/' }] }))
    .mockResolvedValueOnce(reply([{ url: embedDn }])));
  const dnRes = await GET(new Request('http://localhost/stream-sources?title=Death+Note&episode=37&season=1'));
  expect(await dnRes.json()).toEqual({ sources: [{ id: 'anilut-0', server: 'Anilut 1', embedUrl: embedDn }] });

  const shippuden = { title: 'Naruto Shippūden', slug: 'naruto-shippuden-hindi-dub', kind: 'series', path: '/series/naruto-shippuden-hindi-dub' };
  const embedNs = 'https://rubystm.com/e/ns1';
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(reply([shippuden]))
    .mockResolvedValueOnce(reply({ page: shippuden, episodeLinks: [{ slug: 'naruto-shippuden', season: 1, episode: 1, path: '/episode/naruto-shippuden-1x1/' }] }))
    .mockResolvedValueOnce(reply([{ url: embedNs }])));
  const nsRes = await GET(new Request('http://localhost/stream-sources?title=Naruto%3A+Shippuden&episode=1&season=1'));
  expect(await nsRes.json()).toEqual({ sources: [{ id: 'anilut-0', server: 'Anilut 1', embedUrl: embedNs }] });
});

test('places ravok.buzz first as the main server when multiple hosts exist', async () => {
  const opEntry = { title: 'One Piece', slug: 'one-piece', kind: 'series', path: '/series/one-piece' };
  const epPath = '/episode/one-piece-1x1/';
  const ruby = 'https://rubystm.com/e/op1';
  const ravok = 'https://ravok.buzz/video/op1';
  const vidmoly = 'https://vidmoly.net/embed-op1.html';
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(reply([opEntry]))
    .mockResolvedValueOnce(reply({ page: opEntry, episodeLinks: [{ slug: 'one-piece', season: 1, episode: 1, path: epPath }] }))
    .mockResolvedValueOnce(reply([{ url: ruby }, { url: ravok }, { url: vidmoly }])));
  const res = await GET(new Request('http://localhost/stream-sources?title=One+Piece&episode=1&season=1'));
  expect(await res.json()).toEqual({
    sources: [
      { id: 'anilut-0', server: 'Anilut 1', embedUrl: ravok },
      { id: 'anilut-1', server: 'Anilut 2', embedUrl: ruby },
      { id: 'anilut-2', server: 'Anilut 3', embedUrl: vidmoly },
    ],
  });
});
