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
import { usePageMeta } from '@/lib/usePageMeta';

// --- Main Page Component ---
const WatchContent = () => {
  const [animeDetails, setAnimeDetails] = useState(null);
  const [recommendedAnime, setRecommendedAnime] = useState([]);
  const searchParams = useSearchParams();
  const animeId = searchParams.get('id');
  const requestedEpisode = Number(searchParams.get('ep'));
  const episodes = animeDetails?.episodes_list;
  const selectedEpisode = episodes?.find(e => e.episode_number === requestedEpisode)?.episode_number
    ?? episodes?.[0]?.episode_number ?? 1;
  usePageMeta(animeDetails && `${animeDetails.title_english || animeDetails.title} - Episode ${selectedEpisode}`, animeDetails?.background);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [autoPlay, setAutoPlay] = useState(false);
  const [autoNext, setAutoNext] = useState(true);
  const [isLightOff, setIsLightOff] = useState(false);
  const [selectedAnimeForMobile, setSelectedAnimeForMobile] = useState(null);
  const [showLoginPopup, setShowLoginPopup] = useState(false);
  const [resume, setResume] = useState(null);
  const lastSavedAtRef = useRef(0);
  const latestProgressRef = useRef({ currentTime: 0, duration: 0, dirty: false });

  const router = useRouter();
  const pathname = usePathname();

  const { isLoggedIn, watchlist: storeWatchlist, favorites: storeFavorites, toggleWatchlist, toggleFavorites, fetchUserData } = useProfileStore();
  const watchlist = useMemo(() => new Set(storeWatchlist.map(item => item._id)), [storeWatchlist]);
  const favorites = useMemo(() => new Set(storeFavorites.map(item => item._id)), [storeFavorites]);

  useEffect(() => {
    const token = getAuthToken();
    if (token) fetchUserData();
  }, [fetchUserData]);

  const requestId = useRef(null);
  const fetchData = useCallback(async () => {
    const id = Symbol();
    requestId.current = id;
    if (!animeId) {
      setError("No anime ID provided."); setLoading(false); return;
    }
    setLoading(true); setError(null);
    try {
      const details = await ApiService.getAnimeDetails(animeId);
      if (id !== requestId.current) return;
      setAnimeDetails(details);
      setLoading(false);
      // Recommendations come from anime that share this one's genres (the
      // sidebar shows the first few). The Popular list only fills in when
      // there aren't enough related titles.
      const related = (details.relatedByGenre || []).slice(7);
      setRecommendedAnime(related.slice(0, 18));
      if (related.length < 6) {
        ApiService.getList('popular', 1, 18).then(popular => {
          if (id !== requestId.current) return;
          const seen = new Set([details._id, ...(details.relatedByGenre || []).map(a => a._id)]);
          setRecommendedAnime([...related, ...popular.filter(a => !seen.has(a._id))].slice(0, 18));
        }).catch(() => {}); // Recommendations are optional.
      }
    } catch (err) {
      if (id !== requestId.current) return;
      console.error("Failed to fetch anime data:", err);
      setError("Could not load anime details. Please try again later.");
      setLoading(false);
    }
  }, [animeId]);

  useEffect(() => {
    fetchData();
    return () => { requestId.current = null; };
  }, [fetchData]);

  // --- Watch history & watch time ---
  // Opening an episode adds it to Watch History and fetches the saved position.
  // Only player events establish playback. Opening a silent embed records
  // history without advancing the saved position or awarding watch time.
  useEffect(() => {
    setResume(null);
    lastSavedAtRef.current = 0;
    latestProgressRef.current = { currentTime: 0, duration: 0, dirty: false };
    if (!isLoggedIn || !animeId || !selectedEpisode || animeDetails?._id !== animeId) return;
    let cancelled = false;
    ApiService.recordHistory(animeId, selectedEpisode);

    // Limit the resume wait so an offline history API cannot block playback.
    const finish = progress => {
      if (cancelled) return;
      clearTimeout(timer);
      cancelled = true;
      setResume({ animeId, episode: selectedEpisode, time: progress?.currentTime || 0 });
    };
    const timer = setTimeout(finish, 3000);
    ApiService.getProgress(animeId, selectedEpisode).then(finish, () => finish());

    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (latestProgressRef.current.dirty) {
        const { currentTime, duration } = latestProgressRef.current;
        latestProgressRef.current.dirty = false;
        ApiService.saveProgress(animeId, selectedEpisode, Math.floor(currentTime), Math.floor(duration));
      }
    };
  }, [isLoggedIn, animeId, selectedEpisode, animeDetails]);

  const handleWatchProgress = useCallback((currentTime, duration, immediate = false) => {
    if (!isLoggedIn || !animeId || !selectedEpisode || !Number.isFinite(currentTime)) return;
    const fallbackDuration = animeDetails?.duration_min ? animeDetails.duration_min * 60 : 0;
    const effectiveDuration = Number.isFinite(duration) && duration > 0 ? duration : fallbackDuration;
    latestProgressRef.current = { currentTime, duration: effectiveDuration, dirty: true };
    const now = Date.now();
    if (!immediate && now - lastSavedAtRef.current < 20_000) return;
    lastSavedAtRef.current = now;
    latestProgressRef.current.dirty = false;
    ApiService.saveProgress(animeId, selectedEpisode, Math.floor(currentTime), Math.floor(effectiveDuration));
  }, [isLoggedIn, animeId, selectedEpisode, animeDetails]);

  const handleEpisodeComplete = useCallback((duration) => {
    if (!isLoggedIn || !animeId || !selectedEpisode) return;
    const fallbackDuration = animeDetails?.duration_min ? animeDetails.duration_min * 60 : 0;
    const effectiveDuration = Number.isFinite(duration) && duration > 0 ? duration : fallbackDuration;
    if (effectiveDuration <= 0) return;
    lastSavedAtRef.current = Date.now();
    latestProgressRef.current = { currentTime: effectiveDuration, duration: effectiveDuration, dirty: false };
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

  // Auto-next is handled by the player’s ended event.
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
                initialTime={!isLoggedIn ? 0 : resume?.animeId === animeId && resume.episode === selectedEpisode ? resume.time : null}
                onWatchProgress={handleWatchProgress}
                onEpisodeComplete={handleEpisodeComplete}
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
