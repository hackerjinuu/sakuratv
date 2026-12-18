/**
 * Same-origin backend proxy with automatic Primary -> Fallback failover.
 *
 * Environment variables (server-only):
 *   BACKEND_ORIGIN             Primary backend URL (e.g. Render)
 *   BACKEND_FALLBACK_ORIGIN    Optional backup backend URL (e.g. Vercel)
 *   BACKEND_PRIMARY_TIMEOUT_MS Timeout for primary before failing over (default 8000ms)
 *   BACKEND_FALLBACK_TIMEOUT_MS Timeout for fallback backend (default 25000ms)
 *   BACKEND_PRIMARY_COOLDOWN_MS Cooldown after primary failure (default 60000ms)
 *   INTERNAL_PROXY_SECRET      Optional shared secret header (x-proxy-secret)
 */

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const GATEWAY_ERROR_STATUSES = new Set([502, 503, 504]);
const REQUEST_HOP_BY_HOP = new Set([
  'host',
  'connection',
  'keep-alive',
  'transfer-encoding',
  'content-length',
  'accept-encoding',
  'upgrade',
  'expect',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
]);
const RESPONSE_HOP_BY_HOP = new Set([
  'connection',
  'keep-alive',
  'transfer-encoding',
  'content-length',
  'content-encoding',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'upgrade',
]);

let primaryDownUntil = 0;

export function resetCircuitBreaker() {
  primaryDownUntil = 0;
}

const normalizeOrigin = (value) => String(value || '').trim().replace(/\/$/, '');

const getConfig = () => {
  const primary = normalizeOrigin(process.env.BACKEND_ORIGIN || 'http://localhost:3001');
  const rawFallback = normalizeOrigin(process.env.BACKEND_FALLBACK_ORIGIN || '');
  const fallback = rawFallback && rawFallback !== primary ? rawFallback : '';
  return {
    primary,
    fallback,
    primaryTimeoutMs: Number(process.env.BACKEND_PRIMARY_TIMEOUT_MS) || 8000,
    fallbackTimeoutMs: Number(process.env.BACKEND_FALLBACK_TIMEOUT_MS) || 25000,
    cooldownMs: Number(process.env.BACKEND_PRIMARY_COOLDOWN_MS) || 60000,
    proxySecret: process.env.INTERNAL_PROXY_SECRET || '',
  };
};

const isSafeMethod = (method) => SAFE_METHODS.has(String(method || 'GET').toUpperCase());

const shouldFailoverResponse = (res, method) => {
  if (GATEWAY_ERROR_STATUSES.has(res.status)) return true;
  if (res.headers.get('x-render-routing') === 'no-deploy') return true;
  if (res.status === 500 && isSafeMethod(method)) return true;
  return false;
};

const shouldFailoverError = (err, method) => {
  if (isSafeMethod(method)) return true;
  const code = err?.cause?.code || err?.code || '';
  return (
    code === 'ECONNREFUSED' ||
    code === 'ENOTFOUND' ||
    code === 'EAI_AGAIN' ||
    code === 'UND_ERR_CONNECT_TIMEOUT'
  );
};

const buildRequestHeaders = (request, proxySecret) => {
  const headers = new Headers();
  request.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (REQUEST_HOP_BY_HOP.has(lower)) return;
    if (lower === 'set-cookie') return;
    headers.set(key, value);
  });
  if (proxySecret) {
    headers.set('x-proxy-secret', proxySecret);
  }
  return headers;
};

const buildProxyResponse = (upstream, method, { backend, failedOver }) => {
  const headers = new Headers();
  upstream.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (RESPONSE_HOP_BY_HOP.has(lower)) return;
    if (lower === 'set-cookie') return;
    headers.set(key, value);
  });

  if (typeof upstream.headers.getSetCookie === 'function') {
    for (const cookie of upstream.headers.getSetCookie()) {
      headers.append('set-cookie', cookie);
    }
  } else {
    const singleCookie = upstream.headers.get('set-cookie');
    if (singleCookie) headers.append('set-cookie', singleCookie);
  }

  headers.set('x-sakuratv-backend', backend);
  if (failedOver) headers.set('x-sakuratv-failover', '1');

  const noBody = method === 'HEAD' || upstream.status === 204 || upstream.status === 304;
  return new Response(noBody ? null : upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers,
  });
};

const callBackend = async (origin, targetPathWithQuery, request, { method, body, headers, timeoutMs }) => {
  const signal = request.signal
    ? AbortSignal.any([request.signal, AbortSignal.timeout(timeoutMs)])
    : AbortSignal.timeout(timeoutMs);

  return fetch(`${origin}${targetPathWithQuery}`, {
    method,
    headers,
    body,
    redirect: 'manual',
    cache: 'no-store',
    signal,
  });
};

export async function proxyToBackend(request, pathOverride) {
  const config = getConfig();
  const method = String(request.method || 'GET').toUpperCase();
  const incomingUrl = new URL(request.url);
  const targetPath = pathOverride ?? incomingUrl.pathname;
  const targetPathWithQuery = `${targetPath}${incomingUrl.search}`;

  const hasBody = !isSafeMethod(method);
  const body = hasBody ? await request.arrayBuffer() : undefined;
  const headers = buildRequestHeaders(request, config.proxySecret);

  const now = Date.now();
  const skipPrimary = Boolean(config.fallback) && now < primaryDownUntil;

  if (skipPrimary) {
    try {
      const fbRes = await callBackend(config.fallback, targetPathWithQuery, request, {
        method,
        body,
        headers,
        timeoutMs: config.fallbackTimeoutMs,
      });
      return buildProxyResponse(fbRes, method, { backend: 'fallback', failedOver: true });
    } catch {
      return Response.json(
        { success: false, error: 'Backend service temporarily unavailable.' },
        { status: 502, headers: { 'x-sakuratv-backend': 'none' } }
      );
    }
  }

  let primaryRes = null;
  let primaryErr = null;

  try {
    primaryRes = await callBackend(config.primary, targetPathWithQuery, request, {
      method,
      body,
      headers,
      timeoutMs: config.fallback ? config.primaryTimeoutMs : config.fallbackTimeoutMs,
    });
  } catch (err) {
    primaryErr = err;
  }

  const canTryFallback = Boolean(config.fallback);
  const shouldFallback =
    canTryFallback &&
    ((primaryRes && shouldFailoverResponse(primaryRes, method)) ||
      (primaryErr && shouldFailoverError(primaryErr, method)));

  if (!shouldFallback) {
    if (primaryRes) {
      return buildProxyResponse(primaryRes, method, { backend: 'primary', failedOver: false });
    }
    return Response.json(
      { success: false, error: 'Backend service temporarily unavailable.' },
      { status: 502, headers: { 'x-sakuratv-backend': 'none' } }
    );
  }

  // Open the circuit briefly so subsequent requests go straight to fallback.
  primaryDownUntil = Date.now() + config.cooldownMs;

  if (primaryRes?.body && typeof primaryRes.body.cancel === 'function') {
    primaryRes.body.cancel().catch(() => {});
  }

  try {
    const fbRes = await callBackend(config.fallback, targetPathWithQuery, request, {
      method,
      body,
      headers,
      timeoutMs: config.fallbackTimeoutMs,
    });
    return buildProxyResponse(fbRes, method, { backend: 'fallback', failedOver: true });
  } catch {
    if (primaryRes) {
      return buildProxyResponse(primaryRes, method, { backend: 'primary', failedOver: false });
    }
    return Response.json(
      { success: false, error: 'Backend service temporarily unavailable.' },
      { status: 502, headers: { 'x-sakuratv-backend': 'none' } }
    );
  }
}
