'use client';
import { useState, useEffect, useCallback, useMemo, useRef, Suspense } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import Header from '@/components/Header';
import { useProfileStore, getAuthToken } from '@/lib/profileStore';
import { ApiService } from '@/components/watch/shared';
import { PageSkeletonLoader } from '@/components/watch/PageSkeletonLoader';
import { ErrorComponent } from '@/components/watch/ErrorComponent';
import { Breadcrumbs } from '@/components/watch/Breadcrumbs';
import { VideoPlayerSection } from '@/components/watch/VideoPlayerSection';
import { CommentsSection } from '@/components/watch/CommentsSection';
import { CharactersSection } from '@/components/watch/CharactersSection';
import { Sidebar } from '@/components/watch/Sidebar';
import { RecommendedSection } from '@/components/watch/RecommendedSection';
import { MobileAnimePopup } from '@/components/watch/MobileAnimePopup';
import { LoginPopup } from '@/components/watch/LoginPopup';

// --- Main Page Component ---
const WatchContent = () => {
  const [animeDetails, setAnimeDetails] = useState(null);
  const [recommendedAnime, setRecommendedAnime] = useState([]);
  const [selectedEpisode, setSelectedEpisode] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [autoPlay, setAutoPlay] = useState(false);
  const [autoNext, setAutoNext] = useState(true);
  const [isLightOff, setIsLightOff] = useState(false);
  const [selectedAnimeForMobile, setSelectedAnimeForMobile] = useState(null);
  const [showLoginPopup, setShowLoginPopup] = useState(false);
  const [savedTime, setSavedTime] = useState(0);
  const [isZokoanimeActive, setIsZokoanimeActive] = useState(false);
  const lastSavedAtRef = useRef(0);
  const latestZokoProgressRef = useRef({ currentTime: 0, duration: 0, dirty: false });
  
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const animeId = searchParams.get('id');
  
  const { isLoggedIn, watchlist: storeWatchlist, favorites: storeFavorites, toggleWatchlist, toggleFavorites, fetchUserData } = useProfileStore();
  const watchlist = useMemo(() => new Set(storeWatchlist.map(item => item._id)), [storeWatchlist]);
  const favorites = useMemo(() => new Set(storeFavorites.map(item => item._id)), [storeFavorites]);

  useEffect(() => {
    const token = getAuthToken();
    if (token) fetchUserData();
  }, [fetchUserData]);

  const fetchData = useCallback(async () => {
    if (!animeId) {
      setError("No anime ID provided."); setLoading(false); return;
    }
    setLoading(true); setError(null);
    try {
      const [details, recommended] = await Promise.all([
        ApiService.getAnimeDetails(animeId),
        ApiService.getList('popular', 1, 18)
      ]);
      setAnimeDetails(details);
      setRecommendedAnime(recommended);
      const epParam = searchParams.get('ep');
      const initialEpisode = (epParam && details.episodes_list?.find(e => e.episode_number == epParam)) ? parseInt(epParam, 10) : details.episodes_list?.[0]?.episode_number || 1;
      setSelectedEpisode(initialEpisode);
    } catch (err) {
      console.error("Failed to fetch anime data:", err);
      setError("Could not load anime details. Please try again later.");
    } finally {
      setLoading(false);
    }
  }, [animeId, searchParams]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // --- Watch history & watch time ---
  // Opening an episode adds it to Watch History and fetches the saved position.
  // Zokoanime reports real playback timestamps via postMessage (`watching-log` /
  // `time` / `pause` / `ended`). For non-Zokoanime embeds with a stored
  // `video_url`, fall back to tracking visible time on the page.
  useEffect(() => {
    setSavedTime(0);
    lastSavedAtRef.current = 0;
    latestZokoProgressRef.current = { currentTime: 0, duration: 0, dirty: false };
    if (!isLoggedIn || !animeId || !selectedEpisode || !animeDetails) return;
    let cancelled = false;
    ApiService.recordHistory(animeId, selectedEpisode);

    const episode = animeDetails.episodes_list?.find(e => e.episode_number === selectedEpisode);
    const fallbackDuration = episode?.duration_seconds || (animeDetails.duration_min ? animeDetails.duration_min * 60 : 0);

    let watched = 0;           // seconds, resumes from the saved position
    let last = Date.now();
    let dirty = false;
    let visible = document.visibilityState === 'visible'; // state since `last`
    const tick = () => {
      const now = Date.now();
      if (visible) { watched += (now - last) / 1000; dirty = true; }
      last = now;
    };
    const onVisibility = () => { tick(); visible = document.visibilityState === 'visible'; };
    const saveFallback = () => {
      if (!episode?.video_url || isZokoanimeActive) return;
      tick();
      if (!dirty) return;
      dirty = false;
      const position = fallbackDuration ? Math.min(Math.floor(watched), fallbackDuration) : Math.floor(watched);
      ApiService.saveProgress(animeId, selectedEpisode, position, fallbackDuration);
    };

    ApiService.getProgress(animeId, selectedEpisode).then(p => {
      if (!cancelled && p?.currentTime) {
        watched = p.currentTime;
        setSavedTime(p.currentTime);
      }
    });

    const interval = episode?.video_url ? setInterval(saveFallback, 60_000) : null;
    if (episode?.video_url) document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      if (interval) clearInterval(interval);
      if (episode?.video_url) document.removeEventListener('visibilitychange', onVisibility);
      if (latestZokoProgressRef.current.dirty) {
        const { currentTime, duration } = latestZokoProgressRef.current;
        latestZokoProgressRef.current.dirty = false;
        ApiService.saveProgress(animeId, selectedEpisode, Math.floor(currentTime), Math.floor(duration || fallbackDuration));
      } else {
        saveFallback(); // final save when switching episode or leaving
      }
    };
  }, [isLoggedIn, animeId, selectedEpisode, animeDetails, isZokoanimeActive]);

  const handleWatchProgress = useCallback((currentTime, duration, immediate = false) => {
    if (!isLoggedIn || !animeId || !selectedEpisode || !Number.isFinite(currentTime)) return;
    const fallbackDuration = animeDetails?.duration_min ? animeDetails.duration_min * 60 : 0;
    const effectiveDuration = Number.isFinite(duration) && duration > 0 ? duration : fallbackDuration;
    latestZokoProgressRef.current = { currentTime, duration: effectiveDuration, dirty: true };
    const now = Date.now();
    if (!immediate && now - lastSavedAtRef.current < 20_000) return;
    lastSavedAtRef.current = now;
    latestZokoProgressRef.current.dirty = false;
    ApiService.saveProgress(animeId, selectedEpisode, Math.floor(currentTime), Math.floor(effectiveDuration));
  }, [isLoggedIn, animeId, selectedEpisode, animeDetails]);

  const handleEpisodeComplete = useCallback((duration) => {
    if (!isLoggedIn || !animeId || !selectedEpisode) return;
    const fallbackDuration = animeDetails?.duration_min ? animeDetails.duration_min * 60 : 0;
    const effectiveDuration = Number.isFinite(duration) && duration > 0 ? duration : fallbackDuration;
    if (effectiveDuration <= 0) return;
    lastSavedAtRef.current = Date.now();
    latestZokoProgressRef.current = { currentTime: effectiveDuration, duration: effectiveDuration, dirty: false };
    ApiService.saveProgress(animeId, selectedEpisode, Math.floor(effectiveDuration), Math.floor(effectiveDuration));
  }, [isLoggedIn, animeId, selectedEpisode, animeDetails]);

  const handleToggleWatchlist = useCallback(async (animeIdToToggle) => {
    if (!isLoggedIn) {
        setShowLoginPopup(true);
        return;
    }
    await toggleWatchlist(animeIdToToggle);
  }, [isLoggedIn, toggleWatchlist]);

  const handleToggleFavorite = useCallback(async (animeIdToToggle) => {
    if (!isLoggedIn) {
        setShowLoginPopup(true);
        return;
    }
    await toggleFavorites(animeIdToToggle);
  }, [isLoggedIn, toggleFavorites]);

  const handleEpisodeSelect = useCallback((epNumber) => {
    setSelectedEpisode(epNumber);
    const params = new URLSearchParams(searchParams);
    params.set('ep', epNumber);
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }, [router, pathname, searchParams]);
  
  const handleAnimeClick = useCallback((anime) => {
    if (typeof window !== 'undefined') {
        const isMobile = window.innerWidth < 1024;
        if (isMobile && anime?._id) {
          setSelectedAnimeForMobile(anime);
        } else if (anime?._id) {
          router.push(`/watch?id=${anime._id}`);
        }
    }
  }, [router]);

  const handleToggleAutoPlay = useCallback(() => setAutoPlay(prev => !prev), []);
  const handleToggleAutoNext = useCallback(() => setAutoNext(prev => !prev), []);
  const handleToggleLight = useCallback(() => setIsLightOff(prev => !prev), []);

  const { handlePrevEpisode, handleNextEpisode } = useMemo(() => {
    if (!animeDetails?.episodes_list) return { handlePrevEpisode: null, handleNextEpisode: null };
    const episodes = animeDetails.episodes_list;
    const currentIndex = episodes.findIndex(e => e.episode_number === selectedEpisode);
    const prev = currentIndex > 0 ? () => handleEpisodeSelect(episodes[currentIndex - 1].episode_number) : null;
    const next = currentIndex < episodes.length - 1 ? () => handleEpisodeSelect(episodes[currentIndex + 1].episode_number) : null;
    return { handlePrevEpisode: prev, handleNextEpisode: next };
  }, [animeDetails, selectedEpisode, handleEpisodeSelect]);

  useEffect(() => {
    let nextEpisodeTimeout;
    if (!isZokoanimeActive && autoNext && handleNextEpisode && animeDetails?.duration) {
      const durationMinutes = parseInt(animeDetails.duration, 10);
      if (!isNaN(durationMinutes)) {
        // Trigger next episode slightly before the current one ends
        const durationMilliseconds = (durationMinutes * 60 - 10) * 1000;
        nextEpisodeTimeout = setTimeout(() => handleNextEpisode(), durationMilliseconds);
      }
    }
    return () => { if (nextEpisodeTimeout) clearTimeout(nextEpisodeTimeout); };
  }, [isZokoanimeActive, autoNext, handleNextEpisode, animeDetails?.duration, selectedEpisode]);

  if (loading) return (<div className="min-h-screen bg-[#0B0B0B] text-gray-300"><Header /><PageSkeletonLoader /></div>);
  if (error) return (<div className="min-h-screen bg-[#0B0B0B] text-gray-300"><Header /><div className="container mx-auto px-4 py-8"><ErrorComponent message={error} onRetry={fetchData} /></div></div>);
  if (!animeDetails) return (<div className="min-h-screen bg-[#0B0B0B] text-gray-300"><Header /><div className="container mx-auto px-4 py-8"><ErrorComponent message="Anime not found." onRetry={() => router.push('/')} /></div></div>);

  return (
    <>
      <style jsx global>{`
        .line-clamp-1, .line-clamp-2, .line-clamp-3, .line-clamp-4 { display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; }
        .line-clamp-1 { -webkit-line-clamp: 1; } .line-clamp-2 { -webkit-line-clamp: 2; } .line-clamp-3 { -webkit-line-clamp: 3; } .line-clamp-4 { -webkit-line-clamp: 4; }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
        .animate-fade-in { animation: fade-in 0.3s ease-out forwards; }
        @keyframes slide-up-fade { from { opacity: 0; transform: translateY(40px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @media (max-width: 640px) { @keyframes slide-up-fade { from { opacity: 0; transform: translateY(100%); } to { opacity: 1; transform: translateY(0); } } }
        .animate-slide-up-fade { animation: slide-up-fade 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
      {isLightOff && <div className="fixed inset-0 bg-black/80 z-40" onClick={handleToggleLight}></div>}
      <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
        <Header />
        <Breadcrumbs animeDetails={animeDetails} />

        <main className="container mx-auto px-4 py-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-6 gap-y-8">
            <div className="lg:col-span-8 xl:col-span-9">
              <VideoPlayerSection
                animeDetails={animeDetails}
                selectedEpisode={selectedEpisode}
                onEpisodeSelect={handleEpisodeSelect}
                onPrev={handlePrevEpisode}
                onNext={handleNextEpisode}
                autoPlay={autoPlay}
                onToggleAutoPlay={handleToggleAutoPlay}
                autoNext={autoNext}
                onToggleAutoNext={handleToggleAutoNext}
                onToggleLight={handleToggleLight}
                isLightOff={isLightOff}
                initialTime={savedTime}
                onWatchProgress={handleWatchProgress}
                onEpisodeComplete={handleEpisodeComplete}
                onPlayerModeChange={setIsZokoanimeActive}
              />
              <CommentsSection animeId={animeDetails?._id} episodeNumber={selectedEpisode} onAuthRequired={() => setShowLoginPopup(true)} />
              <CharactersSection animeId={animeDetails?._id} animeTitle={animeDetails?.title_english || animeDetails?.title} />
            </div>
            <div className="lg:col-span-4 xl:col-span-3">
               <Sidebar 
                 animeDetails={animeDetails}
                 isWatchlisted={watchlist.has(animeDetails?._id)}
                 isFavorited={favorites.has(animeDetails?._id)}
                 onToggleWatchlist={() => animeDetails?._id && handleToggleWatchlist(animeDetails._id)}
                 onToggleFavorite={() => animeDetails?._id && handleToggleFavorite(animeDetails._id)}
                 onAnimeClick={handleAnimeClick}
                 onAuthRequired={() => setShowLoginPopup(true)}
               />
            </div>
          </div>
          <RecommendedSection 
            recommendedAnime={recommendedAnime} 
            watchlist={watchlist} 
            favorites={favorites} 
            onToggleWatchlist={handleToggleWatchlist} 
            onToggleFavorite={handleToggleFavorite}
            onAnimeClick={handleAnimeClick}
          />
        </main>
      </div>

      {selectedAnimeForMobile && (
        <MobileAnimePopup
            anime={selectedAnimeForMobile}
            onClose={() => setSelectedAnimeForMobile(null)}
            onWatchNow={() => {
                if (selectedAnimeForMobile?._id) { 
                    router.push(`/watch?id=${selectedAnimeForMobile._id}`); 
                }
                setSelectedAnimeForMobile(null);
            }}
            isWatchlisted={watchlist.has(selectedAnimeForMobile._id)}
            isFavorited={favorites.has(selectedAnimeForMobile._id)}
            onToggleWatchlist={handleToggleWatchlist}
            onToggleFavorite={handleToggleFavorite}
        />
      )}

    {showLoginPopup && (
        <LoginPopup
            onClose={() => setShowLoginPopup(false)}
            onLogin={() => {
                router.push('/');
                setShowLoginPopup(false);
            }}
        />
      )}
    </>
  );
};

const AnimeStreamingPage = () => {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
                <Header />
                <PageSkeletonLoader />
            </div>
        }>
            <WatchContent />
        </Suspense>
    );
};

export default AnimeStreamingPage;
