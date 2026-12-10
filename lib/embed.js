/**
 * Client-side check before a URL is put in the player iframe.
 *
 * The backend already filters every source against its allow-list
 * (sakuratv-backend/services/embedPolicy.js). This repeats the essentials in
 * the browser, so a bad response can never load `javascript:` or an
 * unexpected site in the player.
 */
export const ZOKOANIME_ORIGIN = 'https://zokoanime.video';
export const ZOKOANIME_HOST = 'zokoanime.video';
const ZOKOANIME_PATH_RE = /^\/(stream|kiwi)\/(mal|ani|anilist)\/\d{1,12}\/\d{1,5}\/(sub|hsub|dub)\/?$/i;

export function isSafeEmbedUrl(value, allowedHosts = []) {
  if (typeof value !== 'string' || value.length > 2048) return false;
  let url;
  try { url = new URL(value); } catch { return false; }
  if (url.protocol !== 'https:' || url.username || url.password) return false;
  if (url.port && url.port !== '443') return false;
  const host = url.hostname.toLowerCase();
  // The backend converts YouTube/Vimeo links to these player hosts.
  const hosts = [...allowedHosts];
  if (hosts.some(h => h.includes('youtu'))) hosts.push('youtube-nocookie.com');
  if (hosts.includes('vimeo.com')) hosts.push('player.vimeo.com');
  return hosts.some(h => typeof h === 'string' && (host === h || host.endsWith(`.${h}`)));
}

/** True when `value` is a Zokoanime player URL (`/stream/...` or `/kiwi/...`). */
export function isZokoanimeEmbedUrl(value) {
  if (!isSafeEmbedUrl(value, [ZOKOANIME_HOST])) return false;
  const url = new URL(value);
  return ZOKOANIME_PATH_RE.test(url.pathname);
}

/** True when `value` is a Zokoanime managed `/stream/...` player (supports query options + postMessage). */
export function isZokoanimeManagedPlayer(value) {
  if (!isZokoanimeEmbedUrl(value)) return false;
  return new URL(value).pathname.toLowerCase().startsWith('/stream/');
}

/**
 * Applies documented Zokoanime `/stream/...` query parameters onto a Zokoanime embed URL:
 *   ?color, ?autoplay, ?muted, ?time, ?resume, ?asi, ?autonext
 */
export function buildZokoanimeEmbedUrl(baseUrl, options = {}) {
  if (!isZokoanimeManagedPlayer(baseUrl)) return baseUrl;
  const url = new URL(baseUrl);
  // Normalize `anilist` -> `ani` so live Zokoanime routes always resolve.
  url.pathname = url.pathname.replace(/^\/stream\/anilist\//i, '/stream/ani/');

  if (options.color) {
    const hex = String(options.color).trim().replace(/^#/, '');
    if (/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) {
      url.searchParams.set('color', hex.toLowerCase());
    }
  }
  if (typeof options.autoplay === 'boolean') {
    url.searchParams.set('autoplay', options.autoplay ? '1' : '0');
  }
  if (options.muted === true) {
    url.searchParams.set('muted', '1');
  } else if (options.muted === false) {
    url.searchParams.delete('muted');
  }
  if (typeof options.time === 'number' && Number.isFinite(options.time) && options.time > 0) {
    url.searchParams.set('time', String(Math.floor(options.time)));
  }
  if (options.resume === false) {
    url.searchParams.set('resume', '0');
  }
  if (typeof options.autoSkip === 'boolean') {
    url.searchParams.set('asi', options.autoSkip ? '1' : '0');
  }
  if (typeof options.autoNext === 'boolean') {
    url.searchParams.set('autonext', options.autoNext ? '1' : '0');
  }
  return url.toString();
}

/**
 * Attributes for third-party player iframes:
 * - sandbox: scripts may run, but the player can't navigate this page away
 *   (no allow-top-navigation) or open forms or downloads on our origin.
 *   NOTE: Zokoanime refuses to run inside a sandboxed iframe, so `sandbox`
 *   must be omitted for Zokoanime embeds (see https://zokoanime.video/docs).
 * - referrer: only our origin is sent (YouTube needs it to play)
 */
export const PLAYER_SANDBOX = 'allow-scripts allow-same-origin allow-presentation';
export const PLAYER_ALLOW = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
export const PLAYER_REFERRER = 'strict-origin-when-cross-origin';
