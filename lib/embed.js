/**
 * Client-side check before a URL is put in the player iframe.
 *
 * The backend already filters every source against its allow-list
 * (sakuratv-backend/services/embedPolicy.js). This repeats the essentials in
 * the browser, so a bad response can never load `javascript:` or an
 * unexpected site in the player.
 */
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

/**
 * Attributes for third-party player iframes:
 * - sandbox: scripts may run, but the player can't navigate this page away
 *   (no allow-top-navigation) or open forms or downloads on our origin
 * - referrer: only our origin is sent (YouTube needs it to play)
 */
export const PLAYER_SANDBOX = 'allow-scripts allow-same-origin allow-presentation';
export const PLAYER_ALLOW = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
export const PLAYER_REFERRER = 'strict-origin-when-cross-origin';
