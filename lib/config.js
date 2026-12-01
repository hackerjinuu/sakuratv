/**
 * Frontend configuration shared by every page.
 *
 * API_URL is where the site sends API requests. By default it's "/api" on the
 * site's own address: Next.js forwards those requests to the backend (see the
 * rewrites in next.config.mjs). Keeping the API on the same origin means the
 * login cookies are first-party, so browsers that block third-party cookies
 * (Safari, Chrome) don't break login.
 *
 * NEXT_PUBLIC_API_URL can override it (a path like "/api" or a full URL).
 */
const DEFAULT_API_URL = '/api';

const resolveApiUrl = () => {
  const configured = (process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL).trim();
  if (configured.startsWith('/')) return configured.replace(/\/$/, '');
  try {
    const url = new URL(configured);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return DEFAULT_API_URL;
    return url.toString().replace(/\/$/, '');
  } catch {
    return DEFAULT_API_URL;
  }
};

export const API_URL = resolveApiUrl();
