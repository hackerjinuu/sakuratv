import { ANILUT_HOSTS } from '@/lib/anilutHosts.mjs';
import { isSafeEmbedUrl } from '@/lib/embed';

const ANILUT_BASE = (process.env.ANILUT_API_URL || 'https://anilut.vercel.app').replace(/\/$/, '');
const normalize = value => String(value || '')
  .normalize('NFKD')
  .replace(/\p{Diacritic}/gu, '')
  .toLowerCase()
  .replace(/[^\p{L}\p{N}]/gu, '');
const stripYearTag = value => String(value || '').replace(/\s*\((?:\d{4}|TV|OVA|ONA|Special)\)\s*$/i, '').trim();
const stripEdition = (value, kind = 'series') => {
  let out = stripYearTag(value)
    .replace(/\s*[\[(][^\]\)]*(?:dub|sub|eng|jap|hindi|tamil|telugu|720p|1080p|480p)[^\]\)]*[\])]\s*/gi, ' ')
    .replace(/\s+(?:(?:hindi|english|tamil|telugu|malayalam|kannada|bengali|marathi|japanese|fan\s+hindi)\s+)*(?:dub(?:\/|\s+and\s+|\s*-\s*)?sub|dub|sub|eng[-\s]*jap|720p|1080p|480p)\s*$/i, '');
  if (kind === 'movie') out = out.replace(/(?:\s*:\s*|\s+)the\s+movie\s*$/i, '');
  return out.trim();
};
const belongsToSeries = (epSlug, seriesSlug) => Boolean(epSlug && seriesSlug)
  && (epSlug === seriesSlug || seriesSlug.startsWith(epSlug + '-') || epSlug.startsWith(seriesSlug + '-'));

async function queryPage(endpoint, params, signal) {
  const response = await fetch(ANILUT_BASE + '/api/v1/' + endpoint + '?' + new URLSearchParams(params), {
    signal, redirect: 'error', next: { revalidate: endpoint === 'embeds' ? 60 : 180 },
  });
  if (!response.ok) throw new Error('Anilut unavailable');
  const body = await response.json();
  if (!body.success || !body.data) throw new Error('Invalid response');
  return body;
}

async function query(endpoint, params, signal) {
  return (await queryPage(endpoint, params, signal)).data;
}

function findEpisodePath(episodeLinks, entrySlug, season, episode) {
  return episodeLinks?.find(link =>
    belongsToSeries(link.slug, entrySlug)
    && link.season === season
    && link.episode === episode
    && /^\/episode\/[^/?#]+-\d+x\d+\/?$/.test(link.path || '')
  )?.path;
}

async function resolveSources(title, episode, season, kind, signal) {
  const suffix = title.match(/\s+(?:season\s+(\d+)|(\d+)(?:st|nd|rd|th)\s+season)$/i);
  if (kind === 'series' && suffix) {
    season ||= Number(suffix[1] || suffix[2]);
    title = title.slice(0, suffix.index).trim();
  }
  season ||= 1;
  const pathPrefix = kind === 'movie' ? 'movies' : 'series';
  const isValidEntry = item => item.kind === kind
    && typeof item.slug === 'string' && item.slug.length > 0 && !/[/?#]/.test(item.slug)
    && item.path?.replace(/\/$/, '') === '/' + pathPrefix + '/' + item.slug;
  const pickMatches = (items, queryTitle) => {
    const valid = items.filter(isValidEntry);
    const exact = valid.filter(item => normalize(item.title) === normalize(queryTitle));
    if (exact.length) return exact;
    const target = normalize(stripEdition(queryTitle, kind));
    return valid.filter(item => normalize(stripEdition(item.title, kind)) === target);
  };

  const searchForTitle = async (queryTitle) => {
    const firstSearch = await queryPage('search', { q: queryTitle, kind }, signal);
    let found = pickMatches(firstSearch.data, queryTitle);
    if (!found.length && firstSearch.hasNextPage) {
      const nextSearch = await queryPage('search', { q: queryTitle, kind, page: 2 }, signal);
      found = pickMatches(nextSearch.data, queryTitle);
    }
    return found;
  };

  let matches = await searchForTitle(title);
  const baseTitle = stripYearTag(title);
  if (!matches.length && baseTitle && baseTitle !== title) {
    matches = await searchForTitle(baseTitle);
  }
  if (!matches.length) return [];

  // Deduplicate identical entries (e.g. duplicate search rows) vs distinct uploads like death-note-720p / death-note-1.
  const byPath = new Map();
  for (const m of matches) {
    const p = m.path.replace(/\/$/, '');
    if (!byPath.has(p)) byPath.set(p, m);
  }
  if (matches.length > 1 && byPath.size === 1) return [];

  const candidates = [...byPath.values()].sort((a, b) => Number(/-\d+$/.test(a.slug)) - Number(/-\d+$/.test(b.slug)));
  for (const entry of candidates.slice(0, 3)) {
    let path = entry.path;
    if (kind === 'series') {
      const page = await query('page', { path }, signal);
      if (page.page?.slug !== entry.slug) continue;
      let episodePath = findEpisodePath(page.episodeLinks, entry.slug, season, episode);
      if (!episodePath && Array.isArray(page.seasons) && page.seasons.some(s => s.season === season)) {
        const seasonPage = await query('page', { path, season }, signal);
        episodePath = findEpisodePath(seasonPage.episodeLinks, entry.slug, season, episode);
      }
      path = episodePath;
      if (!path) continue;
    }
    const embeds = await query('embeds', { path }, signal);
    const urls = Array.from(new Set(embeds.map(item => item?.url).filter(url => {
      if (!isSafeEmbedUrl(url, ANILUT_HOSTS)) return false;
      const host = new URL(url).hostname.toLowerCase();
      return ANILUT_HOSTS.includes(host) || host === 'ravok.buzz' || host.endsWith('.ravok.buzz');
    })));
    // Keep https://ravok.buzz/ as the main server first, with other hosts as secondary options.
    urls.sort((a, b) => {
      const isRavok = u => {
        const h = new URL(u).hostname.toLowerCase();
        return h === 'ravok.buzz' || h.endsWith('.ravok.buzz');
      };
      return Number(isRavok(b)) - Number(isRavok(a));
    });
    if (urls.length) {
      return urls.map((embedUrl, i) => ({
        id: 'anilut-' + i, server: 'Anilut ' + (i + 1), embedUrl,
      }));
    }
  }
  return [];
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
