'use client';
import React, { useState, useEffect, Suspense, useCallback, useRef, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import {
Play, Star, Bookmark, Heart, Trophy, Film, Tv, Tag, X, RefreshCw, Plus, Share2
} from 'lucide-react';
import { useProfileStore } from '@/lib/profileStore';
import Header from '@/components/Header';
import { ErrorComponent, NotFoundComponent } from '@/components/StatusComponents';

// --- API Service ---
class AnimeDetailsApiService {
static baseUrl = (() => {
    const configured = process.env.NEXT_PUBLIC_API_URL;
    const fallback = 'http://localhost:3001/api';
    try {
        const url = new URL(configured || fallback);
        if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('Invalid protocol');
        return url.toString().replace(/\/$/, '');
    } catch {
        return fallback;
    }
})();

static async request(endpoint, { timeoutMs = 10000 } = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(new Error('Request timed out')), timeoutMs);
    try {
    const response = await fetch(url, { signal: controller.signal, headers: { 'Accept': 'application/json' } });
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return await response.json();
    } catch (error) {
    console.error('API request failed:', error);
    throw new Error(`Failed to fetch data from ${url}.`);
    } finally {
    clearTimeout(timeoutId);
    }
}

static getAnimeDetails(id) {
    if (!id) throw new Error('Anime ID is required.');
    const safeId = encodeURIComponent(String(id));
    return this.request(`/anime/${safeId}`);
}

static async searchAnime(query, filters = {}) {
    const params = new URLSearchParams({
        q: query || '',
        page: String(filters.page || 1),
        limit: String(filters.limit || 20)
    });
    if (filters.genres && Array.isArray(filters.genres)) {
        filters.genres.forEach(genre => {
            if (genre) params.append('genre', genre);
        });
    }
    const data = await this.request(`/anime/search?${params.toString()}`);
    return data.results || data || [];
}
}

// --- UI Components ---

const Skeleton = ({ className }) => (
<div className={`animate-pulse rounded-md bg-gray-700/50 ${className}`} />
);

const PageSkeleton = () => (
    <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
        <Header />
        <section className="relative min-h-[50vh] md:min-h-[400px] flex items-end p-4">
            <Skeleton className="absolute inset-0" />
            <div className="relative container mx-auto w-full pb-8 pt-24">
                <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-center md:items-end">
                    <Skeleton className="w-36 h-56 sm:w-48 sm:h-72 rounded-lg flex-shrink-0" />
                    <div className="flex-1 text-center md:text-left space-y-4 w-full">
                        <Skeleton className="h-10 w-3/4 mx-auto md:mx-0" />
                        <Skeleton className="h-6 w-2/3 mx-auto md:mx-0" />
                        <Skeleton className="h-4 w-full" />
                        <div className="flex gap-3 justify-center md:justify-start">
                            <Skeleton className="h-12 w-32" />
                            <Skeleton className="h-12 w-12" />
                        </div>
                    </div>
                </div>
            </div>
        </section>
        <main className="container mx-auto p-4 py-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6"><Skeleton className="h-64 w-full rounded-xl" /></div>
                <div className="space-y-6"><Skeleton className="h-64 w-full rounded-xl" /></div>
            </div>
        </main>
    </div>
);

const InfoCard = ({ title, icon, children }) => (
    <div className="bg-[#18181B] rounded-xl p-4 sm:p-6 border border-gray-700/50">
        <h2 className="text-xl sm:text-2xl font-bold text-white mb-4 flex items-center gap-3">
            {icon} {title}
        </h2>
        {children}
    </div>
);

const DetailItem = ({ label, value }) => (
    <div className="flex justify-between items-start py-2 border-b border-gray-700/30">
        <span className="text-gray-400 text-sm">{label}</span>
        <span className="text-white font-medium text-sm text-right">{value || 'N/A'}</span>
    </div>
);

// --- Anime Card Components (Synced with search/page.js) ---
const SkeletonCard = () => (
  <div className="rounded-lg overflow-hidden bg-[#18181B] border border-gray-700/30">
    <Skeleton className="w-full aspect-[2/3]" />
    <div className="p-4"><Skeleton className="h-5 w-3/4 mb-3" /><Skeleton className="h-4 w-1/2 mb-2" /><Skeleton className="h-4 w-2/3" /></div>
  </div>
);

const AnimeHoverPopup = ({ anime, onAnimeClick, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
    if (!anime) return null;
    return (
        <div className="w-full min-h-60 rounded-xl bg-[#1c1c1f] border border-gray-700 shadow-2xl p-4 text-white flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div><h3 className="font-bold text-lg line-clamp-2 mb-2">{anime.title_english || anime.title}</h3><div className="flex items-center gap-2 text-xs text-gray-400 mb-3 flex-wrap">{anime.score && <><div className="flex items-center gap-1 text-yellow-400 font-semibold"><Star className="w-3.5 h-3.5 fill-current" /><span>{anime.score}</span></div><span className="text-gray-600">•</span></>}<span>{anime.type}</span><span className="text-gray-600">•</span><span>{anime.episodes || '?'} Ep</span>{anime.status && <><span className="text-gray-600">•</span><span className="capitalize">{anime.status.replace(/_/g, ' ')}</span></>}</div><p className="text-sm text-gray-300 line-clamp-4 mb-4">{anime.background || 'No synopsis available.'}</p>{Array.isArray(anime.genre) && anime.genre.length > 0 && <div className="flex flex-wrap gap-1.5 mb-4">{anime.genre.slice(0, 3).map(g => <span key={g} className="text-xs bg-gray-700/50 px-2 py-1 rounded-full">{g}</span>)}</div>}</div>
            <div className="flex items-center gap-2 mt-auto">
                <button onClick={() => onAnimeClick(anime)} className="flex-1 bg-[#E50914] hover:bg-red-700 text-white px-4 py-2 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors text-sm"><Play className="w-4 h-4" />Watch Now</button>
                <button onClick={(e) => { e.stopPropagation(); onToggleWatchlist(anime._id); }} className={`p-2 rounded-lg transition-colors ${isWatchlisted ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`} title={isWatchlisted ? "In Watchlist" : "Add to Watchlist"}><Bookmark className={`w-5 h-5 ${isWatchlisted ? 'fill-current' : ''}`} /></button>
                <button onClick={(e) => { e.stopPropagation(); onToggleFavorite(anime._id); }} className={`p-2 rounded-lg transition-colors ${isFavorited ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`} title={isFavorited ? "Favorited" : "Add to Favorites"}><Heart className={`w-5 h-5 ${isFavorited ? 'fill-current' : ''}`} /></button>
            </div>
        </div>
    );
};

const LazyAnimeHoverPopup = dynamic(() => Promise.resolve(AnimeHoverPopup), {
  loading: () => <div className="w-full min-h-60 rounded-xl bg-[#1c1c1f] border border-gray-700 shadow-2xl p-4 flex flex-col"><Skeleton className="h-5 w-3/4 mb-3" /><Skeleton className="h-4 w-1/2 mb-4" /><Skeleton className="h-12 w-full mb-4" /><Skeleton className="h-4 w-1/4 mb-4" /><div className="flex gap-2 mt-auto"><Skeleton className="h-10 flex-1" /><Skeleton className="h-10 w-10" /></div></div>,
  ssr: false,
});

const AnimeCard = ({ anime, onAnimeClick, isFavorited, isWatchlisted, onToggleFavorite, onToggleWatchlist }) => {
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [popupStyle, setPopupStyle] = useState({});
  const hoverTimeoutRef = useRef(null);
  const cardRef = useRef(null);
  const { image_url, title, title_english, type, episodes, score, aired_from_year, genres, status } = anime;
  const genreArray = useMemo(() => (typeof genres === 'string' ? genres.split(',').map(g => g.trim()) : (genres || [])), [genres]);
  
  const handleMouseEnter = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) return;
    clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => {
        if (cardRef.current) {
            const rect = cardRef.current.getBoundingClientRect();
            const popupWidth = 288, popupMargin = 16, spaceRight = window.innerWidth - rect.right;
            const style = { top: '-2rem', transformOrigin: 'left center' };
            if (spaceRight > popupWidth + popupMargin) style.left = `calc(100% + ${popupMargin}px)`;
            else { style.right = `calc(100% + ${popupMargin}px)`; style.transformOrigin = 'right center'; }
            setPopupStyle(style);
        }
        setIsHovered(true);
    }, 200);
  };
  
  const handleMouseLeave = () => {
    clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => setIsHovered(false), 300);
  };
  
  return (
    <div className="relative">
      <div ref={cardRef} className="group bg-[#18181B] rounded-xl overflow-hidden border border-gray-700/30 hover:border-gray-600/50 transition-all duration-300 hover:shadow-xl hover:shadow-black/20 transform hover:-translate-y-1 h-full flex flex-col" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
        <div className="aspect-[2/3] relative overflow-hidden">
          <Image src={imageError ? 'https://placehold.co/400x600/1a1a1a/666666?text=No+Image' : image_url} alt={title_english || title || 'Anime cover'} fill className="object-cover transition-transform duration-500 group-hover:scale-110" onError={() => setImageError(true)} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
            <button onClick={(e) => { e.stopPropagation(); onAnimeClick(anime); }} className="bg-[#E50914]/90 backdrop-blur-sm hover:bg-[#E50914] text-white p-4 rounded-full transition-all transform scale-0 group-hover:scale-100" aria-label={`Watch ${title_english || title}`}><Play className="w-6 h-6" /></button>
          </div>
          {status && <div className="absolute top-3 left-3"><span className={`px-2 py-1 text-xs font-medium rounded-full backdrop-blur-sm ${status.toLowerCase().includes('airing') ? 'bg-green-600/90' : status.toLowerCase().includes('finished') ? 'bg-blue-600/90' : 'bg-gray-600/90'} text-white`}>{status}</span></div>}
          <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity"><span className="bg-black/80 backdrop-blur-sm text-white px-2 py-1 rounded-full text-xs font-medium">{episodes || '?'} EP</span></div>
        </div>
        <div className="p-4 flex flex-col flex-1">
          <div className="flex-grow"><h3 className="font-bold text-white text-lg leading-tight mb-2 line-clamp-2 group-hover:text-[#E50914] transition-colors">{title_english || title}</h3><div className="flex items-center justify-between mb-3"><div className="flex items-center gap-2 text-sm text-gray-400"><span className="px-2 py-1 bg-gray-700/50 rounded text-xs">{type || 'N/A'}</span><span>{aired_from_year || 'N/A'}</span></div>{score && <div className="flex items-center gap-1"><Star className="w-4 h-4 text-yellow-500" /><span className="text-yellow-500 font-semibold text-sm">{score}</span></div>}</div></div>
        </div>
        <div className="absolute inset-0 cursor-pointer" onClick={() => onAnimeClick(anime)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onAnimeClick(anime); }} aria-label={`View details for ${title_english || title}`} />
      </div>
      <div className={`absolute w-72 z-50 transition-all duration-200 ease-out hidden lg:block ${isHovered ? 'scale-105 opacity-100' : 'scale-100 opacity-0 pointer-events-none'}`} style={popupStyle} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
        {isHovered && <LazyAnimeHoverPopup anime={{...anime, genre: genreArray}} onAnimeClick={onAnimeClick} isFavorited={isFavorited} isWatchlisted={isWatchlisted} onToggleFavorite={onToggleFavorite} onToggleWatchlist={onToggleWatchlist} />}
      </div>
    </div>
  );
};


const useClickOutside = (ref, handler) => {
    useEffect(() => {
        const listener = (event) => {
            if (!ref.current || ref.current.contains(event.target)) {
                return;
            }
            handler(event);
        };

        document.addEventListener('mousedown', listener);
        document.addEventListener('touchstart', listener);

        return () => {
            document.removeEventListener('mousedown', listener);
            document.removeEventListener('touchstart', listener);
        };
    }, [ref, handler]);
};

// Mobile popup component
const MobileAnimePopup = ({ anime, onClose, onWatchNow, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
    const popupRef = useRef(null);
    
    // FIX: Moved useMemo hook to the top level of the component.
    // It's now called on every render, before any potential early returns.
    const genreArray = useMemo(() => (
        anime?.genres && typeof anime.genres === 'string' 
        ? anime.genres.split(',').map(g => g.trim()) 
        : []
    ), [anime?.genres]);

    useClickOutside(popupRef, onClose);

    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, []);

    if (!anime) return null;

    const synopsis = anime.background || 'No synopsis available.';

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
            <div
                ref={popupRef}
                className="w-full max-w-full sm:max-w-md bg-gradient-to-br from-[#1c1c1f] to-[#121212] border-t-2 sm:border-2 border-[#E50914]/50 rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col animate-slide-up-fade"
            >
                <div className="relative h-48 sm:h-64 rounded-t-2xl overflow-hidden flex-shrink-0">
                    <Image
                        src={anime.image_url || 'https://placehold.co/400x256/1a1a1a/666666?text=Anime'}
                        alt={anime.title_english || anime.title}
                        fill
                        className="w-full h-full object-cover"
                        onError={(e) => { e.currentTarget.src = 'https://placehold.co/400x256/1a1a1a/666666?text=Anime'; }}
                    />
                    
                    <div className="absolute inset-0 bg-gradient-to-t from-[#18181B] via-[#18181B]/70 to-transparent" />
                    <button onClick={onClose} className="absolute top-4 right-4 bg-black/60 p-2 rounded-full text-white hover:bg-black/80 transition-colors z-10" aria-label="Close popup">
                        <X className="w-5 h-5" />
                    </button>
                    <div className="absolute bottom-0 left-0 p-4 w-full">
                         <h3 className="font-bold text-xl sm:text-2xl text-white line-clamp-2">{anime.title_english || anime.title}</h3>
                    </div>
                </div>
                <div className="p-4 flex-1 overflow-y-auto no-scrollbar">
                    <div className="flex items-center gap-2 text-sm text-gray-400 mb-4 flex-wrap">
                        {anime.score && (<div className="flex items-center gap-1 text-yellow-400 font-semibold"><Star className="w-4 h-4 fill-current" /><span>{anime.score}</span></div>)}
                        {anime.score && <span className="text-gray-600">•</span>}
                        <span className="bg-gray-700/50 px-2 py-0.5 rounded text-gray-300">{anime.type}</span>
                        <span className="text-gray-600">•</span>
                        <span>{anime.episodes || '?'} Ep</span>
                        {anime.status && <><span className="text-gray-600">•</span><span className="capitalize">{anime.status.replace(/_/g, ' ')}</span></>}
                    </div>

                    {Array.isArray(genreArray) && genreArray.length > 0 && (
                         <div className="flex flex-wrap gap-2 mb-4">
                            {genreArray.map(g => (<span key={g} className="text-xs bg-gray-700/50 px-2.5 py-1 rounded-full">{g}</span>))}
                        </div>
                    )}
                    <p className="text-sm sm:text-base text-gray-300">{synopsis}</p>
                </div>
                <div className="flex items-center gap-3 p-4 border-t border-gray-700/50 flex-shrink-0 bg-[#1c1c1f]/50">
                    <button onClick={onWatchNow} className="flex-1 bg-[#E50914] hover:bg-red-700 text-white px-4 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-transform duration-200 transform hover:scale-105"><Play className="w-5 h-5" />Watch Now</button>
                    <button onClick={() => onToggleWatchlist(anime._id)} className={`p-3 rounded-lg transition-colors ${isWatchlisted ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`} title={isWatchlisted ? "In Watchlist" : "Add to Watchlist"} aria-pressed={isWatchlisted}><Bookmark className={`w-5 h-5 ${isWatchlisted ? 'fill-current' : ''}`} /></button>
                    <button onClick={() => onToggleFavorite(anime._id)} className={`p-3 rounded-lg transition-colors ${isFavorited ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`} title={isFavorited ? "Favorited" : "Add to Favorites"} aria-pressed={isFavorited}><Heart className={`w-5 h-5 ${isFavorited ? 'fill-current' : ''}`} /></button>
                </div>
            </div>
        </div>
    );
};

// --- Main Page Component ---
const AnimeDetailsPage = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const animeIdRaw = searchParams.get('id');
    const animeId = animeIdRaw ? String(animeIdRaw) : '';

    const [anime, setAnime] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showFullDescription, setShowFullDescription] = useState(false);
    
    // Recommendations state
    const [recommendations, setRecommendations] = useState([]);
    const [recommendationsLoading, setRecommendationsLoading] = useState(true);
    const [selectedAnimeForMobile, setSelectedAnimeForMobile] = useState(null);

    const { watchlist, favorites, toggleWatchlist, toggleFavorites } = useProfileStore();
    const isInWatchlist = watchlist.some(a => String(a._id) === animeId);
    const isInFavorites = favorites.some(a => String(a._id) === animeId);
    
    const loadAnimeDetails = useCallback(async () => {
        if (!animeId) {
            setError("No Anime ID provided.");
            setLoading(false);
            return;
        }
        setLoading(true);
        setError(null);
        let isActive = true;
        try {
            const animeData = await AnimeDetailsApiService.getAnimeDetails(animeId);
            animeData.genre = Array.isArray(animeData.genres) ? animeData.genres : (animeData.genres?.split(',').map(g => g.trim()) || []);
            if (!isActive) return;
            setAnime(animeData);
        } catch (err) {
            if (!isActive) return;
            setError('Failed to load anime details. Please try again.');
        } finally {
            if (!isActive) return;
            setLoading(false);
        }
        return () => { isActive = false; };
    }, [animeId]);

    useEffect(() => {
        let isActive = true;
        const fetchRecommendations = async () => {
            if (!anime || !anime.genre || anime.genre.length === 0) {
                if(isActive) {
                    setRecommendations([]);
                    setRecommendationsLoading(false);
                }
                return;
            }
            
            if(isActive) setRecommendationsLoading(true);
            try {
                // Use first 2 genres for broader but relevant results
                const searchGenres = anime.genre.slice(0, 2); 
                // Fetch 21 to have a buffer in case the current anime is in results
                const relatedData = await AnimeDetailsApiService.searchAnime('', { genres: searchGenres, limit: 21 });
                
                if (isActive) {
                    // Exclude the current anime from the recommendations list
                    const filtered = relatedData.filter(item => String(item._id) !== String(anime._id));
                    setRecommendations(filtered.slice(0, 20)); // Ensure we have at most 20 items
                }
            } catch (err) {
                console.error("Failed to fetch recommendations:", err);
                if (isActive) setRecommendations([]);
            } finally {
                if (isActive) setRecommendationsLoading(false);
            }
        };

        fetchRecommendations();

        return () => {
            isActive = false;
        };
    }, [anime]);

    // Handle anime click for navigation
    const handleAnimeClick = useCallback((clickedAnime) => {
        const isMobile = window.innerWidth < 1024;
        if (isMobile && clickedAnime?._id) {
            setSelectedAnimeForMobile(clickedAnime);
        } else if (clickedAnime?._id) {
            router.push(`/anime-detail?id=${clickedAnime._id}`);
        }
    }, [router]);

    useEffect(() => {
        const cleanup = loadAnimeDetails();
        return () => {
            if (typeof cleanup === 'function') cleanup();
        };
    }, [loadAnimeDetails]);

    const handleWatchNow = () => {
        if (!anime) return;
        const firstEpisode = anime.episodes_list?.[0]?.episode_number || 1;
        const safeEpisode = Number.isFinite(Number(firstEpisode)) ? Number(firstEpisode) : 1;
        router.push(`/watch?id=${encodeURIComponent(animeId)}&episode=${safeEpisode}`);
    };

    if (loading) return <PageSkeleton />;

    if (error) {
        return (
            <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center p-4">
               <ErrorComponent message={error} onRetry={loadAnimeDetails} />
            </div>
        );
    }
    
    if (!anime) {
        return (
            <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center p-4">
                <NotFoundComponent 
                    title="Anime Not Found" 
                    message="We couldn't find details for this anime. It might have been removed or the ID is incorrect."
                    actionText="Go Back"
                    onAction={() => router.back()}
                />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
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
            `}</style>
            <Header />

            {/* Hero Section */}
<section className="relative min-h-[70vh] md:min-h-[300px] flex items-end overflow-hidden">
  {/* Gradient Overlay */}
  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/80 to-transparent" />

  {/* Hero Content */}
  <div className="relative container mx-auto px-4 w-full pb-8 pt-10">
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-center lg:items-end">
      {/* Anime Poster */}
      <div className="w-40 sm:w-56 flex-shrink-0">
        <Image
          src={anime.image_url || 'https://placehold.co/224x336?text=Image'}
          alt={anime.title}
          width={224}
          height={336}
          className="w-full h-auto object-cover rounded-xl shadow-2xl border border-gray-700"
          priority
          onError={(e) => e.currentTarget.src = 'https://placehold.co/224x336?text=Image'}
        />
      </div>

      {/* Anime Info */}
      <div className="flex-1 text-center lg:text-left">
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-3 text-white">
          {anime.title_english || anime.title}
        </h1>

        <div className="flex flex-wrap justify-center lg:justify-start items-center gap-x-3 gap-y-2 mb-4 text-gray-300 text-sm">
          <div className="flex items-center gap-1.5">
            <Star className="w-4 h-4 text-yellow-400 fill-current" />
            <span className="font-semibold">{anime.score || 'N/A'}</span>
          </div>
          <span className="text-gray-500">•</span>
          <span>{anime.aired_from_year || 'N/A'}</span>
          <span className="text-gray-500">•</span>
          <span className="capitalize">{anime.type || 'TV'}</span>
          <span className="text-gray-500">•</span>
          <span>{anime.episodes || '?'} Ep</span>
        </div>

        {/* Description */}
        <p className={`text-gray-400 text-sm leading-relaxed mb-4 max-w-3xl mx-auto lg:mx-0 ${!showFullDescription ? 'line-clamp-3' : ''}`}>
          {anime.background || 'No background information available.'}
        </p>

        {/* Show More / Less Button */}
        {anime.background && anime.background.length > 200 && (
          <button
            onClick={() => setShowFullDescription(!showFullDescription)}
            className="text-[#E50914] hover:text-red-400 text-sm mb-5 transition-colors"
          >
            {showFullDescription ? 'Show Less' : 'Read More'}
          </button>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap justify-center lg:justify-start items-center gap-3">
          <button
            onClick={handleWatchNow}
            className="bg-[#E50914] hover:bg-red-700 text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2 transition-colors text-base"
          >
            <Play className="w-5 h-5" />Watch Now
          </button>
          <button
            onClick={() => toggleWatchlist(anime._id)}
            className={`p-3 rounded-xl transition-colors border ${
              isInWatchlist ? 'bg-blue-600/80 border-blue-500' : 'bg-gray-800/80 border-gray-600'
            }`}
            title={isInWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
          >
            <Bookmark className="w-5 h-5" />
          </button>
          <button
            onClick={() => toggleFavorites(anime._id)}
            className={`p-3 rounded-xl transition-colors border ${
              isInFavorites ? 'bg-red-600/80 border-red-500' : 'bg-gray-800/80 border-gray-600'
            }`}
            title={isInFavorites ? 'In Favorites' : 'Add to Favorites'}
          >
            <Heart className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  </div>
</section>

            

            {/* Main Content */}
            <main className="container mx-auto px-4 py-8 sm:py-12">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-8">
                        <InfoCard title="Synopsis" icon={<Film className="w-6 h-6 text-[#E50914]" />}>
                            <p className="text-gray-300 leading-relaxed text-sm sm:text-base">{anime.background || 'No synopsis available.'}</p>
                        </InfoCard>
                        <InfoCard title="Details" icon={<Tv className="w-6 h-6 text-[#E50914]" />}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
                                <DetailItem label="Japanese Title" value={anime.title_japanese} />
                                <DetailItem label="Aired" value={anime.aired_string} />
                                <DetailItem label="Type" value={anime.type} />
                                <DetailItem label="Premiered" value={anime.premiered} />
                                <DetailItem label="Episodes" value={anime.episodes} />
                                <DetailItem label="Source" value={anime.source} />
                                <DetailItem label="Duration" value={anime.duration} />
                                <DetailItem label="Studios" value={anime.studio} />
                                <DetailItem label="Status" value={anime.status} />
                                <DetailItem label="Rating" value={anime.rating} />
                            </div>
                        </InfoCard>
                        {anime.genre.length > 0 && (
                            <InfoCard title="Genres" icon={<Tag className="w-6 h-6 text-[#E50914]" />}>
                                <div className="flex flex-wrap gap-2">
                                    {anime.genre.map(g => g && <span key={g} className="bg-gray-800/50 px-3 py-1.5 rounded-full text-sm border border-gray-600">{g}</span>)}
                                </div>
                            </InfoCard>
                        )}
                    </div>

                    <div className="space-y-6">
                        <InfoCard title="Statistics" icon={<Trophy className="w-5 h-5 text-[#E50914]" />}>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div className="bg-gray-900/50 p-3 rounded-lg text-center border border-gray-700/30">
                                    <div className="flex items-center justify-center gap-1 font-bold text-lg text-yellow-400 mb-1"><Star className="w-4 h-4 fill-current"/>{anime.score || 'N/A'}</div>
                                    <div className="text-gray-400 text-xs">Score</div>
                                </div>
                                <div className="bg-gray-900/50 p-3 rounded-lg text-center border border-gray-700/30">
                                    <div className="font-bold text-lg text-white mb-1">#{anime.rank || 'N/A'}</div>
                                    <div className="text-gray-400 text-xs">Rank</div>
                                </div>
                                <div className="bg-gray-900/50 p-3 rounded-lg text-center border border-gray-700/30">
                                    <div className="font-bold text-lg text-white mb-1">#{anime.popularity || 'N/A'}</div>
                                    <div className="text-gray-400 text-xs">Popularity</div>
                                </div>
                                <div className="bg-gray-900/50 p-3 rounded-lg text-center border border-gray-700/30">
                                    <div className="font-bold text-lg text-white mb-1">{anime.members ? `${(anime.members / 1000).toFixed(1)}K` : 'N/A'}</div>
                                    <div className="text-gray-400 text-xs">Members</div>
                                </div>
                            </div>
                        </InfoCard>
                    </div>
                </div>
            </main>

            {/* Recommendations Section */}
            {(recommendations.length > 0 || recommendationsLoading) && (
                <section className="container mx-auto px-4 py-8">
                    <div className="mb-6">
                        <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2 flex items-center gap-3">
                            <Trophy className="w-6 h-6 text-[#E50914]" />
                            More Like This
                        </h2>
                        <p className="text-gray-400 text-sm sm:text-base">Discover similar anime you might enjoy</p>
                    </div>
                    
                    {recommendationsLoading ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
                            {[...Array(10)].map((_, i) => <SkeletonCard key={i} />)}
                        </div>
                    ) : (
                        <>
                           {recommendations.length > 0 ? (
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
                                    {recommendations.map((recommendedAnime) => (
                                        <AnimeCard
                                            key={recommendedAnime._id}
                                            anime={recommendedAnime}
                                            onAnimeClick={handleAnimeClick}
                                            isWatchlisted={watchlist.some(a => String(a._id) === String(recommendedAnime._id))}
                                            isFavorited={favorites.some(a => String(a._id) === String(recommendedAnime._id))}
                                            onToggleWatchlist={toggleWatchlist}
                                            onToggleFavorite={toggleFavorites}
                                        />
                                    ))}
                                </div>
                           ) : (
                                <p className="text-gray-500 text-center py-8">No similar anime found.</p>
                           )}
                        </>
                    )}
                </section>
            )}

            {/* Mobile Popup */}
            {selectedAnimeForMobile && (
                <MobileAnimePopup
                    anime={selectedAnimeForMobile}
                    onClose={() => setSelectedAnimeForMobile(null)}
                    onWatchNow={() => {
                        if (selectedAnimeForMobile?._id) {
                            router.push(`/anime-detail?id=${selectedAnimeForMobile._id}`);
                        }
                        setSelectedAnimeForMobile(null);
                    }}
                    isWatchlisted={watchlist.some(a => String(a._id) === String(selectedAnimeForMobile._id))}
                    isFavorited={favorites.some(a => String(a._id) === String(selectedAnimeForMobile._id))}
                    onToggleWatchlist={toggleWatchlist}
                    onToggleFavorite={toggleFavorites}
                />
            )}
        </div>
    );
};

const AnimeDetailsPageWithSuspense = () => (
    <Suspense fallback={<PageSkeleton />}>
        <AnimeDetailsPage />
    </Suspense>
);

export default AnimeDetailsPageWithSuspense;
