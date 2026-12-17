'use client';
import { useCallback, useEffect, useState } from 'react';
import { apiJson } from '@/lib/api';
import { aniEmbedSources, isSafeEmbedUrl, isZokoanimePlayer, ZOKOANIME_ORIGIN } from '@/lib/embed';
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
  if (source?.track === 'dub' || source?.track === 'sub' || source?.track === 'hindi') {
    return source.track;
  }
  if (source?.track === 'hsub') return 'sub';
  return 'hindi';
}

async function backendSources(animeId, episodeNumber, signal, catalogId, anilistId) {
  const data = await apiJson(`/anime/${encodeURIComponent(animeId)}/episode/${encodeURIComponent(episodeNumber)}/sources`, { signal });
  const list = Array.isArray(data?.sources) ? data.sources : [];
  const allowedHosts = Array.isArray(data?.allowedHosts) ? data.allowedHosts : [];
  const sources = list.filter(s => {
    if (typeof s?.id !== 'string' || s.provider === 'sample' || s.id.startsWith('sample-')
      || !isSafeEmbedUrl(s.embedUrl, allowedHosts)) return false;
    if (s.provider === 'zokoanime' || isZokoanimePlayer(s.embedUrl)) {
      if (s.provider !== 'zokoanime' || !['sub', 'dub'].includes(s.track)) return false;
      const useMal = Number.isInteger(catalogId) && catalogId > 0 && catalogId < 10_000_000;
      const id = useMal ? catalogId : anilistId || (catalogId - 10_000_000);
      return Number.isInteger(id) && s.embedUrl ===
        `${ZOKOANIME_ORIGIN}/stream/${useMal ? 'mal' : 'ani'}/${id}/${episodeNumber}/${s.track}`;
    }
    // AniEmbed is constructed locally, including the MAL-only catalogue fallback.
    return new URL(s.embedUrl).hostname !== 'aniembed.se' && s.provider !== 'aniembed';
  });
  return { sources, aniEmbedEnabled: data?.aniEmbedEnabled !== false };
}

async function resolveAniEmbed(anilistId, catalogId, episode, signal) {
  if (anilistId > 0) return aniEmbedSources(anilistId, episode);
  // SakuraTV imports use 10,000,000 + AniList ID when no MAL ID exists.
  if (catalogId > 10_000_000) return aniEmbedSources(catalogId - 10_000_000, episode);
  const response = await fetch('/anilist-id?mal=' + catalogId, { signal });
  if (!response.ok) throw new Error('AniList lookup failed');
  const { id } = await response.json();
  const sources = aniEmbedSources(id, episode);
  if (!sources.length) throw new Error('Missing AniList ID');
  return sources;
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

function mergeSources(sources) {
  const seen = new Set();
  const merged = [];
  let ravokCount = 0;
  for (const source of sources) {
    if (!source?.embedUrl || seen.has(source.embedUrl)) continue;
    seen.add(source.embedUrl);
    const isMain = isRavokUrl(source.embedUrl);
    if (isMain) ravokCount++;
    const server = isMain
      ? (ravokCount === 1 ? 'Anilut Main' : 'Anilut Main ' + ravokCount)
      : source.server;
    merged.push({ ...source, track: normalizeTrack(source), server, isMain });
  }
  const priority = s => {
    if (s.provider === 'aniembed' || s.isMain) return 0;
    if (s.provider === 'zokoanime') return 1;
    return s.id.startsWith('anilut-') ? 3 : 2;
  };
  return merged.sort((a, b) => priority(a) - priority(b));
}

export function useEpisodeSources(anime, episodeNumber) {
  const animeId = anime?._id;
  const anilistId = anime?.anilist_id;
  const catalogId = anime?.anime_id;
  const aniEmbedEnabled = anime?.aniEmbedEnabled;
  const title = (anime?.title_english || anime?.title || '').trim();
  const season = anime?.season_number || 0;
  const kind = anime?.type?.toLowerCase() === 'movie' ? 'movie' : 'series';
  const key = animeId + ':' + episodeNumber;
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
    setState({ key, status: 'loading', sources: [], error: null });

    const backend = backendSources(animeId, episodeNumber, signal, catalogId, anilistId);
    const tasks = [backend.then(result => result.sources)];
    if (title) {
      tasks.push(anilutSources({ title, episode: episodeNumber, season, kind }, signal));
    }

    if ((Number.isSafeInteger(anilistId) && anilistId > 0)
      || (Number.isSafeInteger(catalogId) && catalogId > 0 && catalogId !== 10_000_000)) {
      // Details from newer APIs already carry the provider policy. Older servers
      // still need the episode response before we can safely enable AniEmbed.
      if (aniEmbedEnabled === true) {
        tasks.push(resolveAniEmbed(anilistId, catalogId, Number(episodeNumber), signal));
      } else if (aniEmbedEnabled !== false) {
        tasks.push(backend.catch(() => null).then(result => result?.aniEmbedEnabled === false
          ? [] : resolveAniEmbed(anilistId, catalogId, Number(episodeNumber), signal)));
      }
    }

    // Keep a slot per provider so arrival order never affects the final ordering.
    const batches = [];
    let remaining = tasks.length;
    const publish = (index, sources) => {
      if (cancelled) return;
      if (sources) batches[index] = sources;
      remaining--;
      if (!remaining) clearTimeout(timer);
      if (!remaining && !batches.length) {
        const error = signal.aborted
          ? 'Video servers took too long to answer.'
          : 'Video servers are unavailable. Please retry.';
        setState({ key, status: 'error', sources: [], error });
        return;
      }
      const merged = mergeSources(batches.flat());
      if (!merged.length && remaining) return;
      setState({ key, status: 'ready', pending: remaining > 0, sources: merged, error: null });
    };
    tasks.forEach((task, index) => {
      task.then(sources => publish(index, sources), () => publish(index, null));
    });

    return () => { cancelled = true; clearTimeout(timer); controller.abort(); };
  }, [animeId, anilistId, catalogId, aniEmbedEnabled, episodeNumber, title, season, kind, attempt, key]);

  const retry = useCallback(() => setAttempt(a => a + 1), []);
  if (animeId && episodeNumber && state.key !== key) {
    return { status: 'loading', sources: [], error: null, retry };
  }
  return { ...state, retry };
}
