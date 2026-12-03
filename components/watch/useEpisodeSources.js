'use client';
import { useCallback, useEffect, useState } from 'react';
import { isSafeEmbedUrl } from '@/lib/embed';
import { ANILUT_HOSTS } from '@/lib/anilutHosts.mjs';

async function anilutSources(params, signal) {
  const response = await fetch('/stream-sources?' + new URLSearchParams(params), { signal });
  if (!response.ok) throw new Error('Anilut is unavailable. Please retry.');
  const { sources } = await response.json();
  return sources.filter(s => s?.id?.startsWith('anilut-') && isSafeEmbedUrl(s.embedUrl, ANILUT_HOSTS)
    && ANILUT_HOSTS.includes(new URL(s.embedUrl).hostname));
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
    if (!title) {
      setState({ status: 'ready', sources: [], error: null });
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(() => controller.abort(), 20000);
    let cancelled = false;
    setState({ status: 'loading', sources: [], error: null });

    // Only this episode's Anilut results can populate the player.
    anilutSources({ title, episode: episodeNumber, season, kind }, signal)
      .then(sources => {
        if (!cancelled) setState({ status: 'ready', sources, error: null });
      })
      .catch(err => {
        if (cancelled) return;
        const error = err.name === 'AbortError' ? 'Anilut took too long to answer.' : 'Anilut is unavailable. Please retry.';
        setState({ status: 'error', sources: [], error });
      })
      .finally(() => clearTimeout(timer));
    return () => { cancelled = true; clearTimeout(timer); controller.abort(); };
  }, [animeId, episodeNumber, title, season, kind, attempt]);

  const retry = useCallback(() => setAttempt(a => a + 1), []);
  return { ...state, retry };
}
