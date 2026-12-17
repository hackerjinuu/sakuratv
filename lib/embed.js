/**
 * Client-side check before a URL is put in the player iframe.
 *
 * The backend already filters every source against its allow-list
 * (sakuratv-backend/services/embedPolicy.js). This repeats the essentials in
 * the browser, so a bad response can never load `javascript:` or an
 * unexpected site in the player.
 */
export const ANIEMBED_ORIGIN = 'https://aniembed.se';
export const ZOKOANIME_ORIGIN = 'https://zokoanime.video';

// Only canonical backend-generated episode URLs qualify for the sandbox exception.
export function isZokoanimePlayer(value) {
  return typeof value === 'string'
    && /^https:\/\/zokoanime\.video\/stream\/(mal|ani)\/[1-9]\d{0,9}\/[1-9]\d{0,4}\/(sub|dub)$/.test(value);
}

export function isSafeEmbedUrl(value, allowedHosts = []) {
  if (typeof value !== 'string' || value.length > 2048) return false;
  let url;
  try { url = new URL(value); } catch { return false; }
  if (url.protocol !== 'https:' || url.username || url.password) return false;
  if (url.port && url.port !== '443') return false;
  const host = url.hostname.toLowerCase();
  if (host === 'zokoanime.video' || host.endsWith('.zokoanime.video')) {
    if (!isZokoanimePlayer(value)) return false;
  }
  if (host === 'aniembed.se' || host.endsWith('.aniembed.se')) {
    if (url.origin !== ANIEMBED_ORIGIN || !/^\/e\/[1-9]\d{0,9}\/[1-9]\d{0,4}$/.test(url.pathname)) return false;
  }
  // The backend converts YouTube/Vimeo links to these player hosts.
  const hosts = allowedHosts.filter(h => typeof h === 'string');
  if (hosts.some(h => h.includes('youtu'))) hosts.push('youtube-nocookie.com');
  if (hosts.includes('vimeo.com')) hosts.push('player.vimeo.com');
  return hosts.some(h => typeof h === 'string' && (host === h || host.endsWith(`.${h}`)));
}

// https://aniembed.se/#docs uses AniList IDs exclusively.
export function aniEmbedSources(anilistId, episode) {
  if (!Number.isSafeInteger(anilistId) || anilistId < 1 || anilistId > 2147483647
    || !Number.isInteger(episode) || episode < 1 || episode > 99999) return [];
  return ['sub', 'dub'].map(track => ({
    id: `aniembed-${track}`,
    provider: 'aniembed',
    server: track === 'sub' ? 'AniEmbed (Sub)' : 'AniEmbed (Dub)',
    track,
    embedUrl: `${ANIEMBED_ORIGIN}/e/${anilistId}/${episode}?lang=${track}`,
  }));
}

export function configureAniEmbed(baseUrl, { time, hasPrev, hasNext }) {
  const url = new URL(baseUrl);
  // The parent already gates loading on a play click, Auto Play or episode navigation.
  url.searchParams.set('autoplay', '1');
  if (Number.isFinite(time) && time >= 1) url.searchParams.set('t', String(Math.floor(time)));
  url.searchParams.set('hasPrev', hasPrev ? '1' : '0');
  url.searchParams.set('hasNext', hasNext ? '1' : '0');
  return url.href;
}

export function configureZokoanime(baseUrl, time) {
  if (!isZokoanimePlayer(baseUrl)) return null;
  const url = new URL(baseUrl);
  url.searchParams.set('autoplay', '1');
  if (Number.isFinite(time) && time >= 1) url.searchParams.set('time', String(Math.floor(time)));
  return url.href;
}

/**
 * Attributes for third-party player iframes:
 * - sandbox: scripts may run, but the player can't navigate this page away
 *   (no allow-top-navigation) or open forms or downloads on our origin.
 * - referrer: only our origin is sent (YouTube needs it to play)
 */
export const PLAYER_SANDBOX = 'allow-scripts allow-same-origin allow-presentation';
export const PLAYER_ALLOW = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
export const PLAYER_REFERRER = 'strict-origin-when-cross-origin';
