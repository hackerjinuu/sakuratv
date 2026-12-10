'use client';
import { useCallback, useEffect, useState } from 'react';
import { apiJson } from '@/lib/api';
import { isSafeEmbedUrl, ZOKOANIME_HOST } from '@/lib/embed';
import { ANILUT_HOSTS } from '@/lib/anilutHosts.mjs';

export function isRavokUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const host = new URL(value).hostname.toLowerCase();
    return host === 'ravok.buzz' || host.endsWith('.ravok.buzz');
  } catch {
    return false;
  }
}

function normalizeTrack(source) {
  if (source?.provider === 'zokoanime') {
    return source.track === 'dub' ? 'dub' : 'sub';
  }
  if (source?.track === 'dub' || source?.track === 'sub' || source?.track === 'hindi') {
    return source.track;
  }
  if (source?.track === 'hsub') return 'sub';
  return 'hindi';
}

async function backendSources(animeId, episodeNumber, signal) {
  const data = await apiJson(`/anime/${encodeURIComponent(animeId)}/episode/${encodeURIComponent(episodeNumber)}/sources`, { signal });
  const list = Array.isArray(data?.sources) ? data.sources : [];
  const allowedHosts = Array.isArray(data?.allowedHosts) && data.allowedHosts.length
    ? data.allowedHosts
    : [ZOKOANIME_HOST];
  return list.filter(s => s
    && s.provider !== 'sample'
    && !s.id?.startsWith('sample-')
    && typeof s.embedUrl === 'string'
    && isSafeEmbedUrl(s.embedUrl, allowedHosts));
}

async function anilutSources(params, signal) {
  const response = await fetch('/stream-sources?' + new URLSearchParams(params), { signal });
  if (!response.ok) throw new Error('Anilut is unavailable. Please retry.');
  const { sources } = await response.json();
  const list = Array.isArray(sources) ? sources : [];
  return list.filter(s => {
    if (!s?.id?.startsWith('anilut-') || !isSafeEmbedUrl(s.embedUrl, ANILUT_HOSTS)) return false;
    const host = new URL(s.embedUrl).hostname.toLowerCase();
    return ANILUT_HOSTS.includes(host) || host === 'ravok.buzz' || host.endsWith('.ravok.buzz');
  });
}

export function useEpisodeSources(anime, episodeNumber) {
  const animeId = anime?._id;
  const title = (anime?.title_english || anime?.title || '').trim();
  const season = anime?.season_number || 0;
  const kind = anime?.type?.toLowerCase() === 'movie' ? 'movie' : 'series';
  const [state, setState] = useState({ status: 'idle', sources: [], error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!animeId || !episodeNumber) {
      setState({ status: 'idle', sources: [], error: null });
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(() => controller.abort(), 20000);
    let cancelled = false;
    setState({ status: 'loading', sources: [], error: null });

    const tasks = [backendSources(animeId, episodeNumber, signal)];
    if (title) {
      tasks.push(anilutSources({ title, episode: episodeNumber, season, kind }, signal));
    }

    Promise.allSettled(tasks)
      .then(results => {
        if (cancelled) return;
        const anySucceeded = results.some(r => r.status === 'fulfilled');
        if (!anySucceeded) {
          const reason = results.find(r => r.status === 'rejected')?.reason;
          const error = reason?.name === 'AbortError'
            ? 'Video servers took too long to answer.'
            : 'Video servers are unavailable. Please retry.';
          setState({ status: 'error', sources: [], error });
          return;
        }

        const seen = new Set();
        const merged = [];
        let ravokCount = 0;
        for (const res of results) {
          if (res.status !== 'fulfilled') continue;
          for (const source of res.value) {
            if (!source?.embedUrl || seen.has(source.embedUrl)) continue;
            seen.add(source.embedUrl);
            const ravok = isRavokUrl(source.embedUrl);
            if (ravok) ravokCount += 1;
            const track = normalizeTrack(source);
            const server = ravok
              ? (ravokCount === 1 ? 'Anilut Main' : `Anilut Main ${ravokCount}`)
              : source.server;
            merged.push({
              ...source,
              track,
              server,
              isMain: ravok,
            });
          }
        }
        // Main Hindi server (ravok.buzz) first, then ad-free backend sources,
        // then secondary sandboxed Anilut servers, then Zokoanime.
        const priority = s => (
          s.isMain ? 0
            : s.provider === 'zokoanime' ? 3
              : s.id?.startsWith('anilut-') ? 2
                : 1
        );
        merged.sort((a, b) => priority(a) - priority(b));
        setState({ status: 'ready', sources: merged, error: null });
      })
      .finally(() => clearTimeout(timer));

    return () => { cancelled = true; clearTimeout(timer); controller.abort(); };
  }, [animeId, episodeNumber, title, season, kind, attempt]);

  const retry = useCallback(() => setAttempt(a => a + 1), []);
  return { ...state, retry };
}
