/**
 * fetch() for the SakuraTV API with cookie sessions.
 *
 * - The session lives in httpOnly cookies set by the backend; this code never
 *   sees or stores a token.
 * - State-changing requests send the CSRF token (the readable `stv_csrf` cookie)
 *   in an X-CSRF-Token header.
 * - When the 15-minute access token has expired, the session is refreshed once
 *   (shared by all requests in flight) and the request is retried.
 * - If the session can't be refreshed (expired, revoked, banned), the store is
 *   told the user is logged out.
 */
import { API_URL } from '@/lib/config';

const CSRF_COOKIE = 'stv_csrf';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// Set by lib/profileStore.js (avoids an import cycle).
let handlers = { isLoggedIn: () => false, onLoggedOut: () => {} };
export function setSessionHandlers(next) {
  handlers = { ...handlers, ...next };
}

function readCookie(name) {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.split('; ').find(c => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

async function ensureCsrfToken() {
  let token = readCookie(CSRF_COOKIE);
  if (!token) {
    await fetch(`${API_URL}/auth/csrf`, { credentials: 'include' }).catch(() => {});
    token = readCookie(CSRF_COOKIE);
  }
  return token;
}

let refreshInFlight = null;
/** Refresh the session once, even if many requests ask at the same time. */
export function refreshSession() {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const csrf = await ensureCsrfToken();
      const res = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: csrf ? { 'X-CSRF-Token': csrf } : {},
      }).catch(() => null);
      return !!res?.ok;
    })().finally(() => { setTimeout(() => { refreshInFlight = null; }, 0); });
  }
  return refreshInFlight;
}

const errorCode = async (res) => (await res.clone().json().catch(() => ({}))).code;

/**
 * Like fetch(url, init), for API URLs. Returns the Response.
 * `url` may be a full API URL or a path starting with "/" (relative to API_URL).
 */
export async function authFetch(url, init = {}) {
  const target = url.startsWith('/') && !url.startsWith(API_URL) ? `${API_URL}${url}` : url;
  const method = (init.method || 'GET').toUpperCase();
  const headers = new Headers(init.headers || {});
  headers.delete('Authorization'); // sessions are cookies now; never send stored tokens

  const send = async () => {
    if (!SAFE_METHODS.has(method)) {
      const csrf = await ensureCsrfToken();
      if (csrf) headers.set('X-CSRF-Token', csrf);
    }
    return fetch(target, { ...init, method, headers, credentials: 'include' });
  };

  let res = await send();
  const isAuthCall = /\/auth\/(login|register|refresh|logout)\b/.test(target);

  if (res.status === 403 && !isAuthCall && (await errorCode(res)) === 'CSRF') {
    await fetch(`${API_URL}/auth/csrf`, { credentials: 'include' }).catch(() => {});
    res = await send();
  }

  if (res.status === 401 && !isAuthCall) {
    const code = await errorCode(res);
    const canRefresh = code === 'TOKEN_EXPIRED' || (code === 'NO_SESSION' && handlers.isLoggedIn());
    if (canRefresh && (await refreshSession())) {
      res = await send();
    } else if (handlers.isLoggedIn() && ['SESSION_REVOKED', 'ACCOUNT_BANNED', 'SESSION_EXPIRED', 'NO_SESSION', 'INVALID_TOKEN', 'TOKEN_EXPIRED'].includes(code)) {
      handlers.onLoggedOut(code);
    }
  }
  return res;
}

/** authFetch + JSON. Throws Error(message) on non-2xx, with .status and .code. */
export async function apiJson(path, init = {}) {
  const headers = { ...(init.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}), ...(init.headers || {}) };
  const res = await authFetch(path, { ...init, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}
