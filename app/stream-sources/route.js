import { ANILUT_HOSTS } from '@/lib/anilutHosts.mjs';
import { isSafeEmbedUrl } from '@/lib/embed';

const normalize = value => String(value || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

async function query(endpoint, params, signal) {
  const response = await fetch('https://anilut.vercel.app/api/v1/' + endpoint + '?' + new URLSearchParams(params), {
    signal, redirect: 'error', next: { revalidate: endpoint === 'embeds' ? 120 : 900 },
  });
  if (!response.ok) throw new Error('Anilut unavailable');
  const body = await response.json();
  if (!body.success || !body.data) throw new Error('Invalid response');
  return body.data;
}

async function resolveSources(title, episode, season, kind, signal) {
  const suffix = title.match(/\s+(?:season\s+(\d+)|(\d+)(?:st|nd|rd|th)\s+season)$/i);
  if (kind === 'series' && suffix) {
    season ||= Number(suffix[1] || suffix[2]);
    title = title.slice(0, suffix.index).trim();
  }
  season ||= 1;
  const results = await query('search', { q: title, kind }, signal);
  const matches = results.filter(item => item.kind === kind && normalize(item.title) === normalize(title)
    && /^[a-z0-9-]+$/i.test(item.slug) && item.path?.replace(/\/$/, '') === '/' + kind + '/' + item.slug);
  if (matches.length !== 1) return [];
  const entry = matches[0];
  let path = entry.path;
  if (kind === 'series') {
    const page = await query('page', { path }, signal);
    if (page.page?.slug !== entry.slug) return [];
    const expected = '/episode/' + entry.slug + '-' + season + 'x' + episode;
    path = page.episodeLinks?.find(link => link.slug === entry.slug && link.season === season
      && link.episode === episode && link.path?.replace(/\/$/, '') === expected)?.path;
    if (!path) return [];
  }
  const embeds = await query('embeds', { path }, signal);
  const urls = new Set(embeds.map(item => item?.url).filter(url =>
    isSafeEmbedUrl(url, ANILUT_HOSTS) && ANILUT_HOSTS.includes(new URL(url).hostname)));
  return Array.from(urls, (embedUrl, i) => ({
    id: 'anilut-' + i, server: 'Anilut ' + (i + 1), embedUrl,
  }));
}

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const title = params.get('title')?.trim();
  const episode = Number(params.get('episode'));
  const season = Number(params.get('season'));
  const kind = params.get('kind') === 'movie' ? 'movie' : 'series';
  if (!normalize(title) || title.length > 150 || !Number.isSafeInteger(episode) || episode < 1
    || !Number.isSafeInteger(season) || season < 0 || (kind === 'movie' && episode !== 1)) {
    return Response.json({ sources: [] }, { status: 400 });
  }
  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(18000)]);
    const sources = await resolveSources(title, episode, season, kind, signal);
    return Response.json({ sources });
  } catch {
    return Response.json({ sources: [] }, { status: 502 });
  }
}
