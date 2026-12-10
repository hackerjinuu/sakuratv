'use client';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Play, ChevronLeft, ChevronRight, Lightbulb, RotateCcw } from 'lucide-react';
import { ToggleSwitch } from './ToggleSwitch';
import { EpisodeList } from './EpisodeList';
import { ServerSelector } from './ServerSelector';
import { useEpisodeSources } from './useEpisodeSources';
import { useZokoanimeBridge } from './useZokoanimeBridge';
import {
  PLAYER_SANDBOX,
  PLAYER_ALLOW,
  PLAYER_REFERRER,
  isZokoanimeEmbedUrl,
  isZokoanimeManagedPlayer,
  buildZokoanimeEmbedUrl,
} from '@/lib/embed';

// A cross-origin player can't report errors, so a player that hasn't loaded
// in this time counts as failed and the next server is tried.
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
  onPlayerModeChange,
}) => {
  const { status: sourcesStatus, sources, error: sourcesError, retry: retrySources } = useEpisodeSources(animeDetails, selectedEpisode);
  const [selectedTrack, setSelectedTrack] = useState('hindi');
  const [currentId, setCurrentId] = useState(null);
  const [failedIds, setFailedIds] = useState([]);
  const [showRealPlayer, setShowRealPlayer] = useState(false);
  const [isPlayerLoading, setIsPlayerLoading] = useState(false);
  const [autoSkip, setAutoSkip] = useState(false);
  const [skipNotice, setSkipNotice] = useState(null);

  const wrapRef = useRef(null);
  const iframeRef = useRef(null);
  const keepPlayingRef = useRef(false);
  const lastProgressRef = useRef({ currentTime: 0, duration: 0 });
  const livePrefsRef = useRef({ autoPlay, autoNext, autoSkip, initialTime, onNext });
  livePrefsRef.current = { autoPlay, autoNext, autoSkip, initialTime, onNext };

  // Prefer Hindi (ravok.buzz main server) when available; otherwise fall back to
  // the first track that has servers (Sub, then Dub).
  const activeTrack = useMemo(() => {
    if (sources.some(s => s.track === selectedTrack)) return selectedTrack;
    for (const candidate of ['hindi', 'sub', 'dub']) {
      if (sources.some(s => s.track === candidate)) return candidate;
    }
    return selectedTrack;
  }, [sources, selectedTrack]);

  const trackSources = useMemo(
    () => sources.filter(s => s.track === activeTrack),
    [sources, activeTrack],
  );

  // The chosen server in the active track, or else the first one that hasn't failed.
  const current = trackSources.find(s => s.id === currentId)
    || trackSources.find(s => !failedIds.includes(s.id))
    || null;
  const videoUrl = current?.embedUrl || null;
  const isZokoanime = isZokoanimeEmbedUrl(videoUrl);
  const isZokoanimeManaged = isZokoanimeManagedPlayer(videoUrl);
  const allFailed = trackSources.length > 0 && trackSources.every(s => failedIds.includes(s.id));

  // Build the initial Zokoanime URL only when opening/switching source or episode;
  // later toggle changes are sent via postMessage so playback never reloads.
  const iframeSrc = useMemo(() => {
    if (!showRealPlayer || !videoUrl) return null;
    if (!isZokoanimeManaged) return videoUrl;
    const { autoNext: an, autoSkip: as, initialTime: t } = livePrefsRef.current;
    return buildZokoanimeEmbedUrl(videoUrl, {
      autoplay: true,
      autoNext: Boolean(an),
      autoSkip: Boolean(as),
      time: t > 0 ? t : undefined,
    });
  }, [showRealPlayer, videoUrl, isZokoanimeManaged, selectedEpisode]);

  const markServerFailed = useCallback((failedId) => {
    if (!failedId) return;
    setFailedIds(ids => (ids.includes(failedId) ? ids : [...ids, failedId]));
    const next = trackSources.find(s => s.id !== failedId && !failedIds.includes(s.id));
    if (next) {
      setCurrentId(next.id);
      setIsPlayerLoading(true);
    } else {
      setShowRealPlayer(false);
      setIsPlayerLoading(false);
    }
  }, [trackSources, failedIds]);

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
    setFailedIds(ids => ids.filter(x => x !== id)); // let the viewer retry a failed server
    setCurrentId(id);
    if (showRealPlayer) setIsPlayerLoading(true);
  }, [showRealPlayer]);

  const handleSelectTrack = useCallback((track) => {
    setSelectedTrack(track);
    const firstInTrack = sources.find(s => s.track === track && !failedIds.includes(s.id))
      || sources.find(s => s.track === track);
    setCurrentId(firstInTrack?.id || null);
    if (showRealPlayer && firstInTrack) setIsPlayerLoading(true);
  }, [sources, failedIds, showRealPlayer]);

  const handleToggleAutoSkip = useCallback(() => {
    setAutoSkip(prev => !prev);
  }, []);

  const retryAll = () => {
    setFailedIds([]);
    setCurrentId(null);
    setShowRealPlayer(false);
    setIsPlayerLoading(false);
    retrySources();
  };

  const bridgeActive = Boolean(showRealPlayer && isZokoanimeManaged);

  useEffect(() => {
    onPlayerModeChange?.(bridgeActive);
  }, [bridgeActive, onPlayerModeChange]);

  const { tellFullscreen } = useZokoanimeBridge({
    active: bridgeActive,
    iframeRef,
    wrapRef,
    autoPlay,
    autoSkip,
    autoNext,
    onReady: () => {
      setIsPlayerLoading(false);
    },
    onProgress: ({ currentTime, duration }) => {
      lastProgressRef.current = { currentTime, duration };
      onWatchProgress?.(currentTime, duration);
    },
    onPause: () => {
      const { currentTime, duration } = lastProgressRef.current;
      if (currentTime > 0) onWatchProgress?.(currentTime, duration, true);
    },
    onSkipped: (msg) => {
      const label = msg?.name === 'outro' ? 'Skipped outro' : 'Skipped intro';
      setSkipNotice(label);
    },
    onEnded: (msg) => {
      const { duration } = lastProgressRef.current;
      onEpisodeComplete?.(duration);
      const shouldAdvance = Boolean(msg?.auto_next ?? livePrefsRef.current.autoNext);
      if (shouldAdvance && livePrefsRef.current.onNext) {
        keepPlayingRef.current = true;
        livePrefsRef.current.onNext();
      }
    },
    onError: () => {
      markServerFailed(current?.id);
    },
  });

  useEffect(() => {
    if (!skipNotice) return undefined;
    const t = setTimeout(() => setSkipNotice(null), 3000);
    return () => clearTimeout(t);
  }, [skipNotice]);

  // Fallback: if the player doesn't load in time, mark it and move to the next server.
  useEffect(() => {
    if (!showRealPlayer || !isPlayerLoading || !current) return undefined;
    const timer = setTimeout(() => {
      markServerFailed(current.id);
    }, PLAYER_LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [showRealPlayer, isPlayerLoading, current, markServerFailed]);

  // Reset per-anime state when switching anime.
  useEffect(() => {
    keepPlayingRef.current = false;
    setSelectedTrack('hindi');
    setShowRealPlayer(false);
    setIsPlayerLoading(false);
    setCurrentId(null);
    setFailedIds([]);
    setSkipNotice(null);
    lastProgressRef.current = { currentTime: 0, duration: 0 };
  }, [animeDetails]);

  // Reset per-episode state; keep playing automatically if autoPlay or autoNext triggered the transition.
  useEffect(() => {
    const shouldKeepPlaying = keepPlayingRef.current || Boolean(livePrefsRef.current.autoPlay);
    keepPlayingRef.current = false;
    setFailedIds([]);
    setSkipNotice(null);
    lastProgressRef.current = { currentTime: 0, duration: 0 };
    setShowRealPlayer(shouldKeepPlaying);
    setIsPlayerLoading(shouldKeepPlaying);
  }, [selectedEpisode]);

  return (
    <div className={`bg-[#18181B] border border-gray-800 rounded-lg overflow-hidden transition-all duration-300 ${isLightOff ? 'shadow-2xl shadow-red-500/20' : ''}`}>
      <div
        id="player-wrap"
        ref={wrapRef}
        className={`aspect-video relative bg-black ${isLightOff ? 'relative z-50' : ''}`}
      >
        {isPlayerLoading && (
          <div className="absolute inset-0 bg-black z-20" role="status" aria-label="Loading video">
            <div className="absolute inset-0 animate-pulse bg-gray-800/60" />
            <div className="absolute inset-x-6 bottom-6 space-y-3">
              <div className="h-1.5 w-full rounded-full bg-gray-700/70" />
              <div className="flex justify-between"><div className="h-4 w-24 rounded bg-gray-700/70" /><div className="h-4 w-16 rounded bg-gray-700/70" /></div>
            </div>
          </div>
        )}
        {skipNotice && showRealPlayer && (
          <div className="absolute top-3 left-3 z-30 bg-black/80 border border-white/20 text-white text-xs px-3 py-1.5 rounded-md pointer-events-none">
            {skipNotice}
          </div>
        )}
        {showRealPlayer && iframeSrc && isZokoanime && (
          <div
            aria-label="sakuraTV player watermark"
            className="absolute top-0 right-0 z-30 w-[154px] h-[40px] sm:w-[132px] sm:h-[34px] bg-[#0B0B0B]/95 rounded-bl-[10px] border-b border-l border-white/10 flex items-center justify-center pointer-events-none select-none"
          >
            <span className="text-sm sm:text-base font-bold tracking-tight text-[#E50914]">sakuraTV</span>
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
            sandbox={isZokoanime ? undefined : PLAYER_SANDBOX}
            allow={PLAYER_ALLOW}
            referrerPolicy={PLAYER_REFERRER}
            allowFullScreen
            onLoad={() => {
              handlePlayerLoad();
              if (isZokoanimeManaged) tellFullscreen();
            }}
          />
        ) : sourcesStatus === 'loading' || sourcesStatus === 'idle' ? (
          <div className="w-full h-full flex items-center justify-center bg-black" role="status" aria-label="Loading video servers">
            <div className="absolute inset-0 animate-pulse bg-gray-800/60" />
            <p className="relative text-gray-300 text-sm">Loading servers...</p>
          </div>
        ) : sourcesStatus === 'error' || allFailed ? (
          <div className="w-full h-full flex items-center justify-center bg-black p-4">
            <div className="bg-black/70 p-4 rounded-lg text-center max-w-md">
              <h3 className="text-xl font-bold mb-2 text-white">{allFailed ? 'No server could load this episode' : 'Could not load the servers'}</h3>
              <p className="text-gray-300 mb-4">{allFailed ? 'Every server timed out. Please try again in a moment.' : sourcesError}</p>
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
              <ToggleSwitch id="auto-skip" checked={autoSkip} onChange={handleToggleAutoSkip} label="Auto Skip" />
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
          {trackSources.length > 1 && (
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
