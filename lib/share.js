/**
 * Share a link, choosing the best method the device supports.
 *
 * - Phones/tablets: the system share sheet (WhatsApp, Telegram, ...).
 * - Computers: copy the link. Desktop browsers also offer a share sheet, but
 *   copying is what people expect from a "share" button there.
 * - navigator.clipboard only exists on https:// and localhost, so on a plain
 *   http address (e.g. opening the dev site from a phone via 192.168.x.x) we fall
 *   back to the older execCommand('copy') method.
 *
 * Returns 'shared' | 'copied' | 'cancelled' | 'failed'. Never throws.
 */
export async function shareLink({ url, title, text } = {}) {
  if (typeof window === 'undefined') return 'failed';
  const link = url || window.location.href;

  const isTouchDevice = window.matchMedia?.('(pointer: coarse)').matches;
  if (isTouchDevice && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text, url: link });
      return 'shared';
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelled'; // user closed the share sheet
      // anything else (e.g. permission): fall through to copying
    }
  }

  if (navigator.clipboard?.writeText && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(link);
      return 'copied';
    } catch {
      // fall through to the legacy method
    }
  }

  return legacyCopy(link) ? 'copied' : 'failed';
}

function legacyCopy(value) {
  try {
    const field = document.createElement('textarea');
    field.value = value;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.top = '-1000px';
    document.body.appendChild(field);
    field.select();
    field.setSelectionRange(0, value.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(field);
    return ok;
  } catch {
    return false;
  }
}

/** Public link to an anime's page on this site. */
export function animeUrl(animeId) {
  if (typeof window === 'undefined' || !animeId) return undefined;
  return `${window.location.origin}/anime-detail?id=${encodeURIComponent(animeId)}`;
}
