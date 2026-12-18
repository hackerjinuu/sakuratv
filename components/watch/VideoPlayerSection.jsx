'use client';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Play, ChevronLeft, ChevronRight, Lightbulb, RotateCcw } from 'lucide-react';
import { ToggleSwitch } from './ToggleSwitch';
import { EpisodeList } from './EpisodeList';
import { ServerSelector } from './ServerSelector';
import { useEpisodeSources } from './useEpisodeSources';
import { usePlayerBridge } from './usePlayerBridge';
import {
  PLAYER_SANDBOX,
  PLAYER_ALLOW,
  PLAYER_REFERRER,
  configureAniEmbed,
  configureZokoanime,
  isZokoanimePlayer,
} from '@/lib/embed';

// Allow time for AniEmbed media readiness or for other providers' iframe load.
export const PLAYER_LOAD_TIMEOUT_MS = 15_000;

const VideoPlayerSection = React.memo(({
  animeDetails,
  selectedEpisode,
  onEpisodeSelect,
  onPrev,
  onNext,
  autoPlay,
  onToggleAutoPlay,
  autoNext,
  onToggleAutoNext,
  onToggleLight,
  isLightOff,
  initialTime = 0,
  onWatchProgress,
  onEpisodeComplete,
}) => {
  const { status: sourcesStatus, sources, pending, error: sourcesError, retry: retrySources } = useEpisodeSources(animeDetails, selectedEpisode);
  const [selectedTrack, setSelectedTrack] = useState(null);
  const [currentId, setCurrentId] = useState(null);
  const [failedIds, setFailedIds] = useState([]);
  const [showRealPlayer, setShowRealPlayer] = useState(false);
  const [isPlayerLoading, setIsPlayerLoading] = useState(false);
  const iframeRef = useRef(null);
  const playbackTime = useRef(null);
  const [switchTime, setSwitchTime] = useState(null);
  const keepPlayingRef = useRef(false);
  const autoPlayRef = useRef(autoPlay);
  autoPlayRef.current = autoPlay;

  // Start on AniEmbed, then respect the viewer's audio choice across episodes.
  const activeTrack = useMemo(() => {
    if (selectedTrack && (pending || sources.some(s => s.track === selectedTrack))) return selectedTrack;
    if (sources.some(s => s.provider === 'aniembed' && s.track === 'sub')) return 'sub';
    for (const candidate of ['hindi', 'sub', 'dub']) {
      if (sources.some(s => s.track === candidate)) return candidate;
    }
    return selectedTrack || 'sub';
  }, [sources, selectedTrack, pending]);

  const trackSources = useMemo(
    () => sources.filter(s => s.track === activeTrack),
    [sources, activeTrack],
  );

  // The chosen server in the active track, or else the first one that hasn't failed.
  const current = trackSources.find(s => s.id === currentId && !failedIds.includes(s.id))
    || trackSources.find(s => !failedIds.includes(s.id))
    || null;
  const videoUrl = current?.embedUrl || null;
  const isAniEmbed = current?.provider === 'aniembed';
  const backup = isAniEmbed && trackSources.find(s => s.provider === 'zokoanime' && !failedIds.includes(s.id));
  const isZokoanime = current?.provider === 'zokoanime' && isZokoanimePlayer(videoUrl);
  const allFailed = trackSources.length > 0 && trackSources.every(s => failedIds.includes(s.id));

  const time = switchTime ?? initialTime;
  let iframeSrc = null;
  if (showRealPlayer && videoUrl && (time !== null || !(isAniEmbed || isZokoanime))) {
    if (isAniEmbed) {
      iframeSrc = configureAniEmbed(videoUrl, { time, hasPrev: Boolean(onPrev), hasNext: Boolean(onNext) });
    } else {
      iframeSrc = isZokoanime ? configureZokoanime(videoUrl, time) : videoUrl;
    }
  }

  const markServerFailed = useCallback((failedId) => {
    if (!failedId) return;
    setFailedIds(ids => (ids.includes(failedId) ? ids : [...ids, failedId]));
    const next = trackSources.find(s => s.id !== failedId && !failedIds.includes(s.id));
    if (next) {
      setSwitchTime(playbackTime.current);
      setCurrentId(next.id);
      setIsPlayerLoading(true);
    } else if (pending) {
      setSwitchTime(playbackTime.current);
      setCurrentId(null);
      setIsPlayerLoading(true);
    } else {
      setShowRealPlayer(false);
      setIsPlayerLoading(false);
    }
  }, [trackSources, failedIds, pending]);

  // Once a player opens, later responses may add choices but must not replace it.
  useEffect(() => {
    if (iframeSrc && current) {
      setSelectedTrack(current.track);
      setCurrentId(current.id);
    }
  }, [iframeSrc, current]);

  const handlePlayClick = () => {
    if (videoUrl) {
      setIsPlayerLoading(true);
      setShowRealPlayer(true);
    }
  };

  const handlePlayerLoad = () => {
    setIsPlayerLoading(false);
  };

  const handleSelectServer = useCallback((id) => {
    if (id === current?.id) return;
    setSwitchTime(playbackTime.current);
    setFailedIds(ids => ids.filter(x => x !== id)); // let the viewer retry a failed server
    setCurrentId(id);
    if (showRealPlayer) setIsPlayerLoading(true);
  }, [showRealPlayer, current?.id]);

  const handleSelectTrack = useCallback((track) => {
    if (track === activeTrack) return;
    setSwitchTime(playbackTime.current);
    setSelectedTrack(track);
    const firstInTrack = sources.find(s => s.track === track && !failedIds.includes(s.id))
      || sources.find(s => s.track === track);
    setCurrentId(firstInTrack?.id || null);
    if (firstInTrack && failedIds.includes(firstInTrack.id)) {
      setFailedIds(ids => ids.filter(id => id !== firstInTrack.id));
    }
    if (showRealPlayer && firstInTrack) setIsPlayerLoading(true);
  }, [sources, failedIds, showRealPlayer, activeTrack]);

  const retryAll = () => {
    setFailedIds([]);
    setCurrentId(null);
    setShowRealPlayer(false);
    setIsPlayerLoading(false);
    retrySources();
  };

  const navigateFromPlayer = handler => {
    if (!handler) return;
    keepPlayingRef.current = true;
    handler();
  };

  usePlayerBridge({
    src: isAniEmbed || isZokoanime ? iframeSrc : null,
    iframeRef,
    startupTimeoutMs: PLAYER_LOAD_TIMEOUT_MS,
    onReady: handlePlayerLoad,
    onStartupTimeout: () => {
      // Leave a loaded frame accessible if no same-language alternative exists.
      if (isPlayerLoading || backup) markServerFailed(current?.id);
    },
    onProgress: (position, duration, immediate) => {
      playbackTime.current = position;
      onWatchProgress?.(position, duration, immediate);
    },
    onEnded: duration => {
      onEpisodeComplete?.(duration);
      if (autoNext) navigateFromPlayer(onNext);
    },
    onNext: () => navigateFromPlayer(onNext),
    onPrev: () => navigateFromPlayer(onPrev),
    onError: () => markServerFailed(current?.id),
  });

  // Fallback: if the player doesn't load in time, mark it and move to the next server.
  useEffect(() => {
    if (isAniEmbed || !iframeSrc || !isPlayerLoading || !current) return undefined;
    const timer = setTimeout(() => {
      markServerFailed(current.id);
    }, PLAYER_LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [isAniEmbed, iframeSrc, isPlayerLoading, current, markServerFailed]);

  // Reset per-anime state when switching anime.
  useEffect(() => {
    keepPlayingRef.current = false;
    setSelectedTrack(null);
    setShowRealPlayer(false);
    setIsPlayerLoading(false);
    setCurrentId(null);
    setFailedIds([]);
  }, [animeDetails?._id]);

  // Reset per-episode state; keep playing automatically if autoPlay or autoNext triggered the transition.
  useEffect(() => {
    const shouldKeepPlaying = keepPlayingRef.current || Boolean(autoPlayRef.current);
    playbackTime.current = null;
    setSwitchTime(null);
    keepPlayingRef.current = false;
    setFailedIds([]);
    setCurrentId(null);
    setShowRealPlayer(shouldKeepPlaying);
    setIsPlayerLoading(shouldKeepPlaying);
  }, [selectedEpisode, animeDetails?._id]);

  return (
    <div className={`bg-[#18181B] border border-gray-800 rounded-lg overflow-hidden transition-all duration-300 ${isLightOff ? 'shadow-2xl shadow-red-500/20' : ''}`}>
      <div
        id="player-wrap"
        className={`aspect-video relative bg-black ${isLightOff ? 'relative z-50' : ''}`}
      >
        {isPlayerLoading && current && (
          <div className="absolute inset-0 bg-black z-20" role="status" aria-label="Loading video">
            <div className="absolute inset-0 animate-pulse bg-gray-800/60" />
            <div className="absolute inset-x-6 bottom-6 space-y-3">
              <div className="h-1.5 w-full rounded-full bg-gray-700/70" />
              <div className="flex justify-between"><div className="h-4 w-24 rounded bg-gray-700/70" /><div className="h-4 w-16 rounded bg-gray-700/70" /></div>
            </div>
          </div>
        )}
        {showRealPlayer && iframeSrc ? (
          <iframe
            ref={iframeRef}
            key={iframeSrc}
            className={`w-full h-full transition-opacity duration-300 ${isPlayerLoading ? 'opacity-0' : 'opacity-100'}`}
            src={iframeSrc}
            title={`Video player: ${current.server}`}
            frameBorder="0"
            // Zokoanime refuses sandboxed frames. Only the validated episode endpoint is exempt.
            sandbox={isZokoanime ? undefined : PLAYER_SANDBOX}
            allow={PLAYER_ALLOW}
            referrerPolicy={PLAYER_REFERRER}
            allowFullScreen
            onLoad={handlePlayerLoad}
          />
        ) : sourcesStatus === 'loading' || sourcesStatus === 'idle' || (pending && !current) ? (
          <div className="w-full h-full flex items-center justify-center bg-black" role="status" aria-label="Loading video servers">
            <div className="absolute inset-0 animate-pulse bg-gray-800/60" />
            <p className="relative text-gray-300 text-sm">Loading servers...</p>
          </div>
        ) : sourcesStatus === 'error' || allFailed ? (
          <div className="w-full h-full flex items-center justify-center bg-black p-4">
            <div className="bg-black/70 p-4 rounded-lg text-center max-w-md">
              <h3 className="text-xl font-bold mb-2 text-white">{allFailed ? 'No server could load this episode' : 'Could not load the servers'}</h3>
              <p className="text-gray-300 mb-4">{allFailed ? 'Please try again in a moment.' : sourcesError}</p>
              <button type="button" onClick={retryAll} className="inline-flex items-center gap-2 bg-[#E50914] hover:bg-[#E50914]/90 text-white px-4 py-2 rounded-md">
                <RotateCcw size={16} /> Try again
              </button>
            </div>
          </div>
        ) : (
          <div
            className="w-full h-full flex items-center justify-center cursor-pointer bg-cover bg-center"
            style={{ backgroundImage: `url(${animeDetails.image_url || 'https://placehold.co/1280x720/1a1a1a/666666?text=No+Preview'})` }}
            onClick={handlePlayClick}
          >
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm"></div>
            <div className="relative z-10 flex flex-col items-center text-white p-4">
              {!videoUrl ? (
                <div className="bg-black/70 p-4 rounded-lg text-center">
                  <h3 className="text-xl font-bold mb-2">Video Not Available</h3>
                  <p className="text-gray-300">No video server is available for this episode. Please check back later.</p>
                </div>
              ) : (
                <button
                  className="bg-[#E50914]/80 hover:bg-[#E50914] text-white p-5 rounded-full transition-all duration-300 transform hover:scale-110 shadow-lg shadow-black/50"
                  aria-label="Play video"
                >
                  <Play className="w-10 h-10 ml-1" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      <div>
        <div className="p-4 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-y-3 gap-x-4 text-sm">
            <div className="flex items-center gap-4 flex-wrap">
              <button onClick={onToggleLight} className="flex items-center gap-1.5 hover:text-[#E50914] transition-colors"><Lightbulb size={16} /> Light</button>
              <ToggleSwitch id="auto-play" checked={autoPlay} onChange={onToggleAutoPlay} label="Auto Play" />
              <ToggleSwitch id="auto-next" checked={autoNext} onChange={onToggleAutoNext} label="Auto Next" />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button onClick={onPrev} className="bg-gray-800/80 hover:bg-gray-700/80 border border-gray-600 px-3 py-1.5 rounded-md flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed" aria-label="Previous Episode" disabled={!onPrev}><ChevronLeft size={16} /> Prev</button>
              <button onClick={onNext} className="bg-gray-800/80 hover:bg-gray-700/80 border border-gray-600 px-3 py-1.5 rounded-md flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed" aria-label="Next Episode" disabled={!onNext}>Next <ChevronRight size={16} /></button>
            </div>
          </div>
          <div className="space-y-3">
            <p className="text-white">You are watching: <span className="font-semibold">Episode {selectedEpisode}</span></p>
            <ServerSelector
              sources={trackSources}
              allSources={sources}
              currentId={current?.id}
              failedIds={failedIds}
              activeTrack={activeTrack}
              onSelect={handleSelectServer}
              onSelectTrack={handleSelectTrack}
            />
          </div>
          {iframeSrc && backup ? (
            <button type="button" onClick={() => handleSelectServer(backup.id)}
              className="rounded-lg border border-pink-400/50 px-4 py-2 text-sm text-pink-200 hover:bg-pink-500/20">
              Try {backup.server}
            </button>
          ) : trackSources.length > 1 && (
            <div className="bg-red-900/30 text-red-300 border border-red-500/30 p-3 rounded-lg"><p className="text-sm">If the current server doesn&apos;t work, please try other servers.</p></div>
          )}
        </div>
        <EpisodeList episodes={animeDetails.episodes_list || []} selectedEpisode={selectedEpisode} onEpisodeSelect={onEpisodeSelect} />
      </div>
    </div>
  );
});
VideoPlayerSection.displayName = 'VideoPlayerSection';

export { VideoPlayerSection };
