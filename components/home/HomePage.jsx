'use client';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useProfileStore } from '@/lib/profileStore';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Play, Star, Clock, Eye, ChevronRight, ChevronLeft, TrendingUp, Bookmark, Heart } from 'lucide-react';
import { ErrorComponent, NotFoundComponent } from '@/components/StatusComponents';
import Header from '@/components/Header';
import { ApiService } from '@/components/home/shared';
import { SkeletonCard } from '@/components/home/SkeletonCard';
import { Skeleton } from '@/components/home/Skeleton';
import { Toast } from '@/components/home/Toast';
import { WelcomePopup } from '@/components/home/WelcomePopup';
import { StarIcon } from '@/components/home/StarIcon';
import { LazyAnimeCard } from '@/components/home/LazyAnimeCard';
import { LoadingSpinner } from '@/components/home/LoadingSpinner';
import { MobileAnimePopup } from '@/components/home/MobileAnimePopup';
import { SkeletonGrid } from '@/components/Skeletons';
import { formatScore } from '@/lib/utils';

// Main HomePage Component
const HomePage = ({ initialDashboard = null }) => {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState('trending');
  const [animeData, setAnimeData] = useState(initialDashboard ?? { trending: [], latest: [], topRated: [], popular: [] });
  const [loading, setLoading] = useState(!initialDashboard);
  const [error, setError] = useState(null);
  const [pages, setPages] = useState({ trending: 1, latest: 1, topRated: 1, popular: 1 });
  const [hasMore, setHasMore] = useState({ trending: true, latest: true, topRated: true, popular: true });
  const [showPopup, setShowPopup] = useState(false);
  const [dontShowPopupAgain, setDontShowPopupAgain] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  // The slider stops while the mouse is over it or a button in it has focus,
  // so a click always goes to the slide the viewer is looking at.
  const [heroPaused, setHeroPaused] = useState(false);
  const [selectedAnimeForMobile, setSelectedAnimeForMobile] = useState(null);

  const isAuthenticated = useProfileStore(state => state.isLoggedIn);
  const saved = useProfileStore(state => state.watchlist);
  const liked = useProfileStore(state => state.favorites);
  const watchlist = useMemo(() => new Set(saved.map(item => item._id)), [saved]);
  const favorites = useMemo(() => new Set(liked.map(item => item._id)), [liked]);
  const toggleWatchlist = useProfileStore(state => state.toggleWatchlist);
  const toggleFavorites = useProfileStore(state => state.toggleFavorites);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info', onRetry = null) => {
    setToast({ message, type, key: Date.now(), onRetry });
  };
  
  // --- IMPROVEMENT: Welcome popup logic now uses localStorage ---
  useEffect(() => {
    const welcomePopupPermanentlyHidden = localStorage.getItem('welcomePopupHidden');
    if (welcomePopupPermanentlyHidden === 'true') {
        return;
    }
    
    const welcomePopupShownInSession = sessionStorage.getItem('welcomePopupShown');
    if (!welcomePopupShownInSession) {
      const timer = setTimeout(() => {
        setShowPopup(true);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleClosePopup = () => {
    setShowPopup(false);
    sessionStorage.setItem('welcomePopupShown', 'true');
    if (dontShowPopupAgain) {
        localStorage.setItem('welcomePopupHidden', 'true');
    }
  };

  // Use the same cookie-session state as the login dialog and the other pages.
  const handleToggleWatchlist = useCallback(async (id) => {
    if (!isAuthenticated) return showToast('Please log in to use the watchlist.', 'error');
    try {
      await toggleWatchlist(id);
      showToast(watchlist.has(id) ? 'Removed from watchlist.' : 'Added to watchlist!', 'success');
    } catch {
      showToast('Failed to update watchlist.', 'error', () => handleToggleWatchlist(id));
    }
  }, [isAuthenticated, toggleWatchlist, watchlist]);

  const handleToggleFavorite = useCallback(async (id) => {
    if (!isAuthenticated) return showToast('Please log in to add favorites.', 'error');
    try {
      await toggleFavorites(id);
      showToast(favorites.has(id) ? 'Removed from favorites.' : 'Added to favorites!', 'success');
    } catch {
      showToast('Failed to update favorites.', 'error', () => handleToggleFavorite(id));
    }
  }, [isAuthenticated, toggleFavorites, favorites]);

  const fetchInitialData = useCallback(async () => {
      setLoading(true);
      setError(null);
      try {
        const dashboardData = await ApiService.getHomeDashboard();

        setAnimeData({
            trending: dashboardData.trending || [],
            latest: dashboardData.latest || [],
            topRated: dashboardData.topRated || [],
            popular: dashboardData.popular || []
        });

      } catch (err) {
        setError('Failed to load initial anime data. Please try again later.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }, []);

  useEffect(() => {
    if (!initialDashboard) fetchInitialData();
  }, [fetchInitialData, initialDashboard]);

  // --- IMPROVEMENT: Persist active tab in localStorage ---
  useEffect(() => {
    const savedTab = localStorage.getItem('activeTab');
    if (savedTab && ['trending', 'latest', 'topRated', 'popular'].includes(savedTab)) {
        setActiveTab(savedTab);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('activeTab', activeTab);
  }, [activeTab]);


  // --- IMPROVEMENT: Slider interval cleanup ---
  useEffect(() => {
    if (animeData.trending.length <= 1 || heroPaused) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % Math.min(animeData.trending.length, 4));
    }, 6000);
    return () => clearInterval(interval);
  }, [animeData.trending.length, heroPaused]);


  const fetchAnimeForTab = useCallback(async (tab, page) => {
    setLoading(true);
    try {
      const newData = await ApiService.getList(tab, page);
      if (newData.length === 0) {
        setHasMore(prev => ({ ...prev, [tab]: false }));
      } else {
        setAnimeData(prev => ({
          ...prev,
          [tab]: page === 1 ? newData : [...prev[tab], ...newData]
        }));
        setPages(prev => ({ ...prev, [tab]: page }));
      }
    } catch (err) {
      console.error(err);
      setError('Failed to load anime. Please try again later.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMoreAnime = () => {
    if (hasMore[activeTab] && !loading) {
      fetchAnimeForTab(activeTab, pages[activeTab] + 1);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (animeData[tab].length === 0) {
      fetchAnimeForTab(tab, 1);
    }
  };
  
  // --- IMPROVEMENT: Memoized handler to prevent re-creation on render ---
  const handleAnimeClick = useCallback((anime) => {
    const isMobile = window.innerWidth < 1024;
    if (isMobile && anime?._id) {
      setSelectedAnimeForMobile(anime);
    } else if (anime?._id) {
      router.push(`/anime-detail?id=${anime._id}`);
    }
  }, [router]);

  // --- IMPROVEMENT: Reusable skeleton grid rendering function ---
  const renderSkeletonGrid = (count = 12) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
      {[...Array(count)].map((_, i) => <SkeletonCard key={i} />)}
    </div>
  );


  const trendingAnimeForSlider = animeData.trending.slice(0, 4);
  const currentData = animeData[activeTab] || [];

  if (loading && Object.values(animeData).every(arr => arr.length === 0)) {
    return (
      <div className="bg-[#0B0B0B] min-h-screen text-gray-300 overflow-x-hidden">
        <style jsx global>{`
          .line-clamp-1 { display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
          .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
          .line-clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
        `}</style>
        <Header />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="relative h-[60vh] md:h-[500px] overflow-hidden rounded-2xl mb-12"><Skeleton className="w-full h-full" /></div>
          <div className="mb-8"><div className="flex items-center gap-8 border-b border-gray-800">{[...Array(4)].map((_, i) => (<Skeleton key={i} className="h-6 w-20 mb-4" />))}</div></div>
          {renderSkeletonGrid(12)}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0B0B0B] text-gray-300 overflow-x-hidden">
      <style jsx global>{`
        .line-clamp-1 { display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
        .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .line-clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
        .line-clamp-4 { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
        .animate-fade-in { animation: fade-in 0.3s ease-out forwards; }
        @keyframes slide-up-fade { from { opacity: 0; transform: translateY(40px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @media (max-width: 640px) { @keyframes slide-up-fade { from { opacity: 0; transform: translateY(100%); } to { opacity: 1; transform: translateY(0); } } }
        .animate-slide-up-fade { animation: slide-up-fade 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .trending-slide-enter-active, .trending-slide-leave-active { transition: opacity 0.7s ease-in-out; }
        .trending-slide-enter-from, .trending-slide-leave-to { opacity: 0; }
        .form-checkbox { appearance: none; -webkit-appearance: none; print-color-adjust: exact; }
        .form-checkbox:checked { background-image: url("data:image/svg+xml,%3csvg viewBox='0 0 16 16' fill='white' xmlns='http://www.w3.org/2000/svg'%3e%3cpath d='M12.207 4.793a1 1 0 010 1.414l-5 5a1 1 0 01-1.414 0l-2-2a1 1 0 011.414-1.414L6.5 9.086l4.293-4.293a1 1 0 011.414 0z'/%3e%3c/svg%3e"); }
      `}</style>

      {toast && <Toast key={toast.key} message={toast.message} type={toast.type} onDismiss={() => setToast(null)} onRetry={toast.onRetry} />}

      {showPopup && <WelcomePopup onClose={handleClosePopup} onDontShowAgain={setDontShowPopupAgain} />}

      <Header />
      <h1 className="sr-only">sakuraTV: trending, latest and top rated anime</h1>

      {trendingAnimeForSlider.length > 0 && (
        <section
          className="relative h-[60vh] md:h-[500px] overflow-hidden bg-[#0B0B0B]"
          aria-roledescription="carousel"
          aria-label="Trending anime"
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => setHeroPaused(false)}
          onFocus={() => setHeroPaused(true)}
          onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHeroPaused(false); }}
        >
          {/* Permanent background image */}
          <Image
            src="/jujutsu-kaisen.jpeg"
            alt="Jujutsu Kaisen background"
            width={1170}
            height={200}
            className="object-center"
            style={{ objectFit: 'cover', transform: 'rotate(270deg) translate(1000px, 150px)' }} // Rotate 270 degrees and move 50px right, 100px down
            quality={75}
            priority
          />

          {/* Overlay for readability */}
          <div className="absolute inset-0 bg-black/10 bg-gradient-to-t from-[#e29595] via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#0B0B0B] lg:via-[#0B0B0B]/80 lg:to-transparent" />

          {trendingAnimeForSlider.map((anime, index) => {
            const isWatchlisted = watchlist.has(anime._id);
            const isFavorited = favorites.has(anime._id);
            return (
              <div key={anime._id} className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${currentSlide === index ? 'opacity-100 z-20' : 'opacity-0 z-10 pointer-events-none'}`} aria-hidden={currentSlide !== index} inert={currentSlide !== index ? true : undefined}>
                <div className="relative h-full w-full">
                  {/* Phones and tablets: the slide's poster behind the text. Wide screens show the Jujutsu Kaisen background. */}
                  <div className="absolute inset-0 lg:hidden" aria-hidden="true">
                    <Image src={anime.image_url} alt="" fill sizes="(max-width: 1023px) 100vw, 0px" className="object-cover object-center" priority={index === 0} loading={index === 0 ? 'eager' : 'lazy'} />
                    <div className="absolute inset-0 bg-black/60 bg-gradient-to-t from-[#0B0B0B] to-transparent"></div>
                  </div>
                   {/* Dyanmic Poster */}
                  <div className= "absolute right-40 top-1/2 -translate-y-1/2 hidden h-[90%] w-2/9 lg:flex items-center justify-center">
                    <div className="relative h-[80%] aspect-[2/3] shadow-2xl rounded-2xl overflow-hidden poster-skeleton">
                      <Image src={anime.image_url} alt={anime.title_english || anime.title || 'Featured Anime'} fill sizes="(min-width: 1024px) 300px, 0px" className="rounded-2xl object-cover" priority={index === 0} loading={index === 0 ? 'eager' : 'lazy'} />
                    </div>
                  </div>
                  <div className="relative z-30 flex items-center h-full">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8 w-full">
                      <div className="max-w-md md:max-w-2xl md:ml-12 lg:ml-20">
                        <h2 className="text-2xl sm:text-4xl lg:text-5xl font-bold mb-3 text-white leading-tight line-clamp-2 h-[2.5em]" title={anime.title_english || anime.title || undefined}>{anime.title_english || anime.title || 'Unknown Title'}</h2>
                        <p className="text-gray-300 mb-4 leading-relaxed line-clamp-2 sm:line-clamp-3 text-sm overflow-hidden h-[calc(1.625em*2)] sm:h-[calc(1.625em*3)]">{anime.background || 'No description available.'}</p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-5">
                          <div className="flex items-center gap-2 text-sm text-gray-300"><StarIcon className="w-4 h-4 text-yellow-400" /><span>{formatScore(anime.score)}</span></div>
                          <span className="text-gray-400 hidden sm:inline">•</span>
                          <span className="text-sm text-gray-300">{anime.aired_from_year || 'N/A'}</span>
                          <span className="text-gray-400 hidden sm:inline">•</span>
                          <span className="text-sm text-gray-300">{anime.type || 'TV'}</span>
                          <span className="text-gray-400 hidden sm:inline">•</span>
                          <span className="text-sm text-gray-300">{anime.episodes || '?'} Episodes</span>
                        </div>
                        <div className="flex items-center gap-2 sm:gap-4">
                          <button onClick={() => handleAnimeClick(anime)} className="bg-[#E50914] hover:bg-red-700 text-white px-3 py-2 sm:px-8 sm:py-3 rounded-lg font-medium flex items-center gap-2 transition-colors text-xs sm:text-base"><Play className="w-4 h-4 sm:w-5 sm:h-5" />Watch Now</button>
                          <button onClick={() => handleToggleWatchlist(anime._id)} className={`bg-gray-800/80 hover:bg-gray-700/80 backdrop-blur-sm text-white px-3 py-2 sm:px-6 sm:py-3 rounded-lg font-medium flex items-center gap-2 transition-colors text-xs sm:text-base border border-gray-600 ${isWatchlisted ? 'bg-red-600/30 !text-red-400' : ''}`} aria-pressed={isWatchlisted}><Bookmark className={`w-4 h-4 sm:w-5 sm:h-5 ${isWatchlisted ? 'fill-current' : ''}`}/>{isWatchlisted ? 'In Watchlist' : 'Add to Watchlist'}</button>
                          <button onClick={() => handleToggleFavorite(anime._id)} className={`bg-gray-800/80 hover:bg-gray-700/80 backdrop-blur-sm text-white p-2 sm:p-3 rounded-lg font-medium flex items-center gap-2 transition-colors text-xs sm:text-base border border-gray-600 ${isFavorited ? 'bg-red-600/30 !text-red-400' : ''}`} title={isFavorited ? 'Favorited' : 'Add to Favorites'} aria-pressed={isFavorited}><Heart className={`w-5 h-5 ${isFavorited ? 'fill-current' : ''}`}/></button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {trendingAnimeForSlider.length > 1 && (
            <>
              <button onClick={() => setCurrentSlide((prev) => (prev - 1 + trendingAnimeForSlider.length) % trendingAnimeForSlider.length)} className="absolute left-4 top-1/2 transform -translate-y-1/2 z-40 bg-black/50 hover:bg-black/70 p-3 rounded-full transition-colors" aria-label="Previous slide"><ChevronLeft className="w-6 h-6 text-white" /></button>
              <button onClick={() => setCurrentSlide((prev) => (prev + 1) % trendingAnimeForSlider.length)} className="absolute right-4 top-1/2 transform -translate-y-1/2 z-40 bg-black/50 hover:bg-black/70 p-3 rounded-full transition-colors" aria-label="Next slide"><ChevronRight className="w-6 h-6 text-white" /></button>
            </>
          )}
          <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-40 flex items-center gap-2">
            {trendingAnimeForSlider.map((_, index) => (<button key={index} onClick={() => setCurrentSlide(index)} className={`w-2.5 h-2.5 rounded-full transition-colors ${currentSlide === index ? 'bg-[#E50914] scale-125' : 'bg-gray-400/50 hover:bg-gray-300'}`} aria-label={`Go to slide ${index + 1}`} />))}
          </div>
        </section>
      )}

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error ? ( <ErrorComponent message={error} onRetry={fetchInitialData} /> ) : (
          <>
            <div className="mb-8 overflow-x-auto no-scrollbar">
              <div className="flex items-center gap-4 sm:gap-6 md:gap-8 border-b border-gray-800 whitespace-nowrap">
                <button onClick={() => handleTabChange('trending')} className={`pb-4 px-2 sm:px-3 font-medium transition-colors flex items-center gap-2 ${activeTab === 'trending' ? 'text-[#E50914] border-b-2 border-[#E50914]' : 'text-gray-400 hover:text-white'}`}><TrendingUp className="w-4 h-4" />Trending</button>
                <button onClick={() => handleTabChange('latest')} className={`pb-4 px-2 sm:px-3 font-medium transition-colors flex items-center gap-2 ${activeTab === 'latest' ? 'text-[#E50914] border-b-2 border-[#E50914]' : 'text-gray-400 hover:text-white'}`}><Clock className="w-4 h-4" />Latest</button>
                <button onClick={() => handleTabChange('topRated')} className={`pb-4 px-2 sm:px-3 font-medium transition-colors flex items-center gap-2 ${activeTab === 'topRated' ? 'text-[#E50914] border-b-2 border-[#E50914]' : 'text-gray-400 hover:text-white'}`}><Star className="w-4 h-4" />Top Rated</button>
                <button onClick={() => handleTabChange('popular')} className={`pb-4 px-2 sm:px-3 font-medium transition-colors flex items-center gap-2 ${activeTab === 'popular' ? 'text-[#E50914] border-b-2 border-[#E50914]' : 'text-gray-400 hover:text-white'}`}><Eye className="w-4 h-4" />Popular</button>
              </div>
            </div>

            {loading && currentData.length === 0 ? ( renderSkeletonGrid(12) ) : currentData.length > 0 ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
                  {currentData.map((anime) => (<LazyAnimeCard key={anime._id} anime={anime} onAnimeClick={handleAnimeClick} isWatchlisted={watchlist.has(anime._id)} isFavorited={favorites.has(anime._id)} onToggleWatchlist={handleToggleWatchlist} onToggleFavorite={handleToggleFavorite} />))}
                </div>
                {loading && <div className="mt-4 sm:mt-6"><SkeletonGrid count={6} /></div>}
                {hasMore[activeTab] && !loading && (
                  <div className="text-center mt-12"><button onClick={loadMoreAnime} className="px-8 py-3 bg-[#E50914] hover:bg-red-700 text-white rounded-lg transition-colors font-medium disabled:bg-gray-500" disabled={loading}>{loading ? 'Loading...' : 'See More'}</button></div>
                )}
                {!hasMore[activeTab] && !loading && (
                  <div className="text-center mt-12 py-8 bg-[#18181B] rounded-xl border border-gray-700/50"><p className="text-gray-500">You&apos;ve reached the end!</p><button onClick={() => router.push('/search')} className="mt-4 px-6 py-2 bg-[#E50914] hover:bg-red-700 text-white rounded-lg transition-colors font-medium">Browse More Anime</button></div>
                )}
              </>
            ) : ( <NotFoundComponent title="No Anime Found" message="No anime found for this category." actionText="Try Again" onAction={() => fetchAnimeForTab(activeTab, 1)} /> )}
          </>
        )}
      </main>

      {selectedAnimeForMobile && (
        <MobileAnimePopup
            anime={selectedAnimeForMobile}
            onClose={() => setSelectedAnimeForMobile(null)}
            onWatchNow={() => {
                if (selectedAnimeForMobile?._id) { router.push(`/anime-detail?id=${selectedAnimeForMobile._id}`); }
                setSelectedAnimeForMobile(null);
            }}
            isWatchlisted={watchlist.has(selectedAnimeForMobile._id)}
            isFavorited={favorites.has(selectedAnimeForMobile._id)}
            onToggleWatchlist={handleToggleWatchlist}
            onToggleFavorite={handleToggleFavorite}
        />
      )}
    </div>
  );
};

export default HomePage;
