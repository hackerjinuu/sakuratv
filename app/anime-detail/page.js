'use client';
import React, { useState, useEffect, Suspense, useCallback, useRef, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import {
Play, Star, Bookmark, Heart, Trophy, Film, Tv, Tag, X, RefreshCw, Plus, Share2, Calendar, Book, Clock, Building, Activity
} from 'lucide-react';
import { useProfileStore } from '@/lib/profileStore';
import Header from '@/components/Header';
import { ErrorComponent, NotFoundComponent } from '@/components/StatusComponents';

// --- API Service ---
class AnimeDetailsApiService {
static baseUrl = (() => {
    const configured = process.env.NEXT_PUBLIC_API_URL;
    const fallback = 'https://sakuratv-backend.onrender.com//api';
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
<div className={`animate-pulse rounded-md bg-gradient-to-r from-gray-700/30 via-gray-600/30 to-gray-700/30 bg-[length:200%_100%] ${className}`} />
);

const PageSkeleton = () => (
    <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
        <Header />
        
        {/* Hero Section Skeleton */}
        <section className="relative min-h-[80vh] flex items-end overflow-hidden">
            <Skeleton className="absolute inset-0" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/90 to-[#0B0B0B]/50" />
            
            <div className="relative container mx-auto px-4 w-full pb-12 pt-16">
                <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-center lg:items-end">
                    {/* Poster Skeleton */}
                    <div className="w-48 sm:w-64 lg:w-72 flex-shrink-0">
                        <Skeleton className="w-full h-[432px] rounded-2xl" />
                    </div>
                    
                    {/* Info Skeleton */}
                    <div className="flex-1 text-center lg:text-left space-y-6">
                        <div className="space-y-3">
                            <Skeleton className="h-12 w-3/4 mx-auto lg:mx-0" />
                            <Skeleton className="h-6 w-1/2 mx-auto lg:mx-0" />
                        </div>
                        
                        <div className="flex flex-wrap justify-center lg:justify-start gap-3">
                            {[...Array(4)].map((_, i) => (
                                <Skeleton key={i} className="h-8 w-20 rounded-full" />
                            ))}
                        </div>
                        
                        <div className="space-y-2">
                            {[...Array(3)].map((_, i) => (
                                <Skeleton key={i} className="h-4 w-full" />
                            ))}
                        </div>
                        
                        <div className="flex flex-wrap justify-center lg:justify-start gap-4">
                            <Skeleton className="h-12 w-32" />
                            <Skeleton className="h-12 w-12" />
                            <Skeleton className="h-12 w-12" />
                            <Skeleton className="h-12 w-12" />
                        </div>
                    </div>
                </div>
            </div>
        </section>
        
        {/* Main Content Skeleton */}
        <main className="container mx-auto px-4 py-8 sm:py-12">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                    <Skeleton className="h-48 w-full rounded-2xl" />
                    <Skeleton className="h-64 w-full rounded-2xl" />
                    <Skeleton className="h-32 w-full rounded-2xl" />
                </div>
                <div className="space-y-6">
                    <Skeleton className="h-48 w-full rounded-2xl" />
                    <Skeleton className="h-32 w-full rounded-2xl" />
                </div>
            </div>
        </main>
        
        {/* Recommendations Skeleton */}
        <section className="container mx-auto px-4 py-12">
            <div className="mb-8">
                <Skeleton className="h-8 w-64 mb-4" />
                <Skeleton className="h-6 w-96" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
                {[...Array(12)].map((_, i) => (
                    <SkeletonCard key={i} />
                ))}
            </div>
        </section>
    </div>
);

const InfoCard = ({ title, icon, children, className = "" }) => (
    <div className={`bg-gradient-to-br from-[#18181B] to-[#1a1a1d] rounded-2xl p-6 sm:p-8 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-300 shadow-xl ${className}`}>
        <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-[#E50914]/20 rounded-lg border border-[#E50914]/30">
                {icon}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
                {title}
            </h2>
        </div>
        {children}
    </div>
);

const DetailItem = ({ label, value, icon }) => (
    <div className="group flex justify-between items-start py-3 px-4 rounded-lg hover:bg-gray-800/30 transition-colors duration-200">
        <div className="flex items-center gap-3">
            {icon && <div className="text-gray-500 group-hover:text-gray-400 transition-colors">{icon}</div>}
            <span className="text-gray-400 text-sm font-medium">{label}</span>
        </div>
        <span className="text-white font-semibold text-sm text-right max-w-[60%]">{value || 'N/A'}</span>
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
                
                /* Enhanced mobile touch interactions */
                @media (max-width: 768px) {
                    .touch-target { min-height: 44px; min-width: 44px; }
                    .mobile-text-sm { font-size: 0.875rem; line-height: 1.25rem; }
                    .mobile-text-base { font-size: 1rem; line-height: 1.5rem; }
                    .mobile-text-lg { font-size: 1.125rem; line-height: 1.75rem; }
                    .mobile-text-xl { font-size: 1.25rem; line-height: 1.75rem; }
                    .mobile-text-2xl { font-size: 1.5rem; line-height: 2rem; }
                    .mobile-text-3xl { font-size: 1.875rem; line-height: 2.25rem; }
                    .mobile-p-2 { padding: 0.5rem; }
                    .mobile-p-3 { padding: 0.75rem; }
                    .mobile-p-4 { padding: 1rem; }
                    .mobile-p-6 { padding: 1.5rem; }
                    .mobile-gap-2 { gap: 0.5rem; }
                    .mobile-gap-3 { gap: 0.75rem; }
                    .mobile-gap-4 { gap: 1rem; }
                    .mobile-gap-6 { gap: 1.5rem; }
                }
                
                /* Smooth scrolling for mobile */
                @media (max-width: 768px) {
                    html { scroll-behavior: smooth; }
                    .mobile-scroll-snap { scroll-snap-type: y mandatory; }
                    .mobile-scroll-snap > * { scroll-snap-align: start; }
                }
                
                /* Better focus states for accessibility */
                .focus-visible:focus-visible { 
                    outline: 2px solid #E50914; 
                    outline-offset: 2px; 
                }
                
                /* Improved button hover states for touch devices */
                @media (hover: none) {
                    .hover\:bg-red-700:hover { background-color: #b91c1c; }
                    .hover\:bg-gray-700\/80:hover { background-color: rgba(55, 65, 81, 0.8); }
                    .hover\:text-white:hover { color: white; }
                    .hover\:scale-105:hover { transform: scale(1.05); }
                }
            `}</style>
            <Header />

            {/* Hero Section */}
<section className="relative min-h-[60vh] md:min-h-[70vh] flex items-end overflow-hidden">
  {/* Background Image */}
  <div className="absolute inset-0">
    <Image
      src={anime.image_url || 'https://placehold.co/1920x1080?text=Anime'}
      alt={anime.title}
      fill
      className="object-cover scale-110 blur-sm"
      priority
      onError={(e) => e.currentTarget.src = 'https://placehold.co/1920x1080?text=Anime'}
    />
  </div>
  
  {/* Gradient Overlays */}
  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/0 to-[#0B0B0B]/20" />
  <div className="absolute inset-0 bg-gradient-to-r from-[#0B0B0B]/0 via-transparent to-[#0B0B0B]/0" />

  {/* Hero Content */}
  <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 w-full pb-8 pt-12">
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-center lg:items-end">
      {/* Anime Poster */}
      <div className="w-32 sm:w-40 md:w-48 lg:w-56 flex-shrink-0 relative group">
        <div className="relative overflow-hidden rounded-xl shadow-2xl border border-gray-700/50 group-hover:border-[#E50914]/50 transition-all duration-300">
          <Image
            src={anime.image_url || 'https://placehold.co/224x336?text=Image'}
            alt={anime.title}
            width={224}
            height={336}
            className="w-full h-auto object-cover transition-transform duration-500 group-hover:scale-105"
            priority
            onError={(e) => e.currentTarget.src = 'https://placehold.co/224x336?text=Image'}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        </div>
        
        {/* Status Badge */}
        {anime.status && (
          <div className="absolute -top-2 -right-2">
            <span className={`px-2 py-1 text-xs font-bold rounded-full backdrop-blur-sm border ${
              anime.status.toLowerCase().includes('airing') 
                ? 'bg-green-600/90 border-green-500 text-white' 
                : anime.status.toLowerCase().includes('finished') 
                ? 'bg-blue-600/90 border-blue-500 text-white' 
                : 'bg-gray-600/90 border-gray-500 text-white'
            }`}>
              {anime.status.replace(/_/g, ' ')}
            </span>
          </div>
        )}
      </div>

      {/* Anime Info */}
      <div className="flex-1 text-center lg:text-left space-y-4">
        {/* Title */}
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white leading-tight">
            {anime.title_english || anime.title}
          </h1>
          {anime.title_japanese && anime.title_japanese !== anime.title_english && (
            <p className="text-sm sm:text-base md:text-lg text-gray-400 font-medium">
              {anime.title_japanese}
            </p>
          )}
        </div>

        {/* Meta Information */}
        <div className="flex flex-wrap justify-center lg:justify-start items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-1.5 bg-gray-900/80 backdrop-blur-sm px-3 py-1.5 rounded-full border border-gray-700/50">
            <Star className="w-4 h-4 text-yellow-400 fill-current" />
            <span className="font-semibold text-yellow-400 text-sm">{anime.score || 'N/A'}</span>
          </div>
          
          <div className="flex items-center gap-1.5 bg-gray-900/80 backdrop-blur-sm px-3 py-1.5 rounded-full border border-gray-700/50">
            <Film className="w-3.5 h-3.5 text-gray-300" />
            <span className="text-gray-300 font-medium text-sm">{anime.aired_from_year || 'N/A'}</span>
          </div>
          
          <div className="flex items-center gap-1.5 bg-gray-900/80 backdrop-blur-sm px-3 py-1.5 rounded-full border border-gray-700/50">
            <Tv className="w-3.5 h-3.5 text-gray-300" />
            <span className="text-gray-300 font-medium text-sm capitalize">{anime.type || 'TV'}</span>
          </div>
          
          <div className="flex items-center gap-1.5 bg-gray-900/80 backdrop-blur-sm px-3 py-1.5 rounded-full border border-gray-700/50">
            <span className="text-gray-300 font-medium text-sm">{anime.episodes || '?'} Episodes</span>
          </div>
        </div>

        {/* Genres */}
        {anime.genre && anime.genre.length > 0 && (
          <div className="flex flex-wrap justify-center lg:justify-start gap-2">
            {anime.genre.slice(0, 4).map((genre, index) => (
              <span key={index} className="bg-[#E50914]/20 text-[#E50914] px-2.5 py-1 rounded-full text-xs font-medium border border-[#E50914]/30 backdrop-blur-sm">
                {genre}
              </span>
            ))}
          </div>
        )}

        {/* Description */}
        <div className="max-w-3xl mx-auto lg:mx-0">
          <p className={`text-gray-300 text-sm sm:text-base leading-relaxed ${!showFullDescription ? 'line-clamp-3' : ''}`}>
            {anime.background || 'No background information available.'}
          </p>
          
          {/* Show More / Less Button */}
          {anime.background && anime.background.length > 200 && (
            <button
              onClick={() => setShowFullDescription(!showFullDescription)}
              className="text-[#E50914] hover:text-red-400 text-xs font-medium mt-2 transition-colors flex items-center gap-1"
            >
              {showFullDescription ? 'Show Less' : 'Read More'}
              <span className="text-xs">{showFullDescription ? '↑' : '↓'}</span>
            </button>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap justify-center lg:justify-start items-center gap-3 pt-2">
          <button
            onClick={handleWatchNow}
            className="bg-[#E50914] hover:bg-red-700 text-white px-6 py-3 rounded-lg font-semibold flex items-center gap-2 transition-all duration-200 text-sm shadow-lg hover:shadow-red-500/25 transform hover:scale-105"
          >
            <Play className="w-5 h-5" />
            Watch Now
          </button>
          
          <button
            onClick={() => toggleWatchlist(anime._id)}
            className={`p-3 rounded-lg transition-all duration-200 border backdrop-blur-sm ${
              isInWatchlist 
                ? 'bg-blue-600/80 border-blue-500 text-white shadow-lg hover:shadow-blue-500/25' 
                : 'bg-gray-800/80 border-gray-600 text-gray-300 hover:bg-gray-700/80 hover:border-gray-500'
            }`}
            title={isInWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
          >
            <Bookmark className={`w-5 h-5 ${isInWatchlist ? 'fill-current' : ''}`} />
          </button>
          
          <button
            onClick={() => toggleFavorites(anime._id)}
            className={`p-3 rounded-lg transition-all duration-200 border backdrop-blur-sm ${
              isInFavorites 
                ? 'bg-red-600/80 border-red-500 text-white shadow-lg hover:shadow-red-500/25' 
                : 'bg-gray-800/80 border-gray-600 text-gray-300 hover:bg-gray-700/80 hover:border-gray-500'
            }`}
            title={isInFavorites ? 'In Favorites' : 'Add to Favorites'}
          >
            <Heart className={`w-5 h-5 ${isInFavorites ? 'fill-current' : ''}`} />
          </button>
          
          <button
            onClick={() => navigator.share ? navigator.share({ title: anime.title, url: window.location.href }) : navigator.clipboard.writeText(window.location.href)}
            className="p-3 rounded-lg transition-all duration-200 border border-gray-600 bg-gray-800/80 text-gray-300 hover:bg-gray-700/80 hover:border-gray-500 backdrop-blur-sm"
            title="Share"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  </div>
</section>

            


            {/* Main Content */}
            <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                        <InfoCard title="Synopsis" icon={<Film className="w-5 h-5 text-[#E50914]" />}>
                            <div className="bg-gray-900/30 rounded-lg p-4 border border-gray-700/30">
                                <p className="text-gray-300 leading-relaxed text-sm sm:text-base">{anime.background || 'No synopsis available.'}</p>
                            </div>
                        </InfoCard>
                        
                        <InfoCard title="Details" icon={<Tv className="w-5 h-5 text-[#E50914]" />}>
                            <div className="space-y-1">
                                <DetailItem 
                                    label="Japanese Title" 
                                    value={anime.title_japanese} 
                                    icon={<Tag className="w-3.5 h-3.5" />}
                                />
                                <DetailItem 
                                    label="Aired" 
                                    value={anime.aired_string} 
                                    icon={<Calendar className="w-3.5 h-3.5" />}
                                />
                                <DetailItem 
                                    label="Type" 
                                    value={anime.type} 
                                    icon={<Tv className="w-3.5 h-3.5" />}
                                />
                                <DetailItem 
                                    label="Premiered" 
                                    value={anime.premiered} 
                                    icon={<Calendar className="w-3.5 h-3.5" />}
                                />
                                <DetailItem 
                                    label="Episodes" 
                                    value={anime.episodes} 
                                    icon={<Film className="w-3.5 h-3.5" />}
                                />
                                <DetailItem 
                                    label="Source" 
                                    value={anime.source} 
                                    icon={<Book className="w-3.5 h-3.5" />}
                                />
                                <DetailItem 
                                    label="Duration" 
                                    value={anime.duration} 
                                    icon={<Clock className="w-3.5 h-3.5" />}
                                />
                                <DetailItem 
                                    label="Studios" 
                                    value={anime.studio} 
                                    icon={<Building className="w-3.5 h-3.5" />}
                                />
                                <DetailItem 
                                    label="Status" 
                                    value={anime.status} 
                                    icon={<Activity className="w-3.5 h-3.5" />}
                                />
                                <DetailItem 
                                    label="Rating" 
                                    value={anime.rating} 
                                    icon={<Star className="w-3.5 h-3.5" />}
                                />
                            </div>
                        </InfoCard>
                        
                        {anime.genre.length > 0 && (
                            <InfoCard title="Genres" icon={<Tag className="w-5 h-5 text-[#E50914]" />}>
                                <div className="flex flex-wrap gap-2">
                                    {anime.genre.map((g, index) => g && (
                                        <span key={index} className="bg-gradient-to-r from-[#E50914]/20 to-[#E50914]/10 text-[#E50914] px-3 py-1.5 rounded-full text-xs font-medium border border-[#E50914]/30 hover:border-[#E50914]/50 transition-colors cursor-pointer">
                                            {g}
                                        </span>
                                    ))}
                                </div>
                            </InfoCard>
                        )}
                        
                        {/* Character Section */}
                        {anime.characters && anime.characters.length > 0 && (
                            <InfoCard title="Characters" icon={<Star className="w-5 h-5 text-[#E50914]" />}>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {anime.characters.slice(0, 6).map((character, index) => (
                                        <div key={index} className="group bg-gray-900/30 rounded-lg p-3 border border-gray-700/30 hover:border-gray-600/50 transition-all duration-300">
                                            <div className="flex items-center gap-3">
                                                <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-700 flex-shrink-0">
                                                    <Image
                                                        src={character.image_url || 'https://placehold.co/48x48?text=Character'}
                                                        alt={character.name}
                                                        width={48}
                                                        height={48}
                                                        className="w-full h-full object-cover"
                                                        onError={(e) => e.currentTarget.src = 'https://placehold.co/48x48?text=Character'}
                                                    />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="font-semibold text-white text-sm group-hover:text-[#E50914] transition-colors line-clamp-1">
                                                        {character.name}
                                                    </h4>
                                                    <p className="text-gray-400 text-xs line-clamp-1">
                                                        {character.role || 'Character'}
                                                    </p>
                                                    {character.description && (
                                                        <p className="text-gray-500 text-xs line-clamp-1 mt-1">
                                                            {character.description}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                {anime.characters.length > 6 && (
                                    <div className="text-center mt-3">
                                        <button className="text-[#E50914] hover:text-red-400 text-xs font-medium transition-colors">
                                            View All Characters ({anime.characters.length})
                                        </button>
                                    </div>
                                )}
                            </InfoCard>
                        )}
                    </div>

                    <div className="space-y-4">
                        <InfoCard title="Statistics" icon={<Trophy className="w-5 h-5 text-[#E50914]" />}>
                            <div className="space-y-3">
                                <div className="bg-gradient-to-r from-yellow-500/20 to-yellow-600/10 p-3 rounded-lg border border-yellow-500/30">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Star className="w-4 h-4 text-yellow-400 fill-current" />
                                            <span className="text-gray-300 font-medium text-sm">Score</span>
                                        </div>
                                        <span className="text-xl font-bold text-yellow-400">{anime.score || 'N/A'}</span>
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-2">
                                    <div className="bg-gray-900/50 p-2.5 rounded-lg text-center border border-gray-700/30 hover:border-gray-600/50 transition-colors">
                                        <div className="text-base font-bold text-white mb-1">#{anime.rank || 'N/A'}</div>
                                        <div className="text-gray-400 text-xs">Rank</div>
                                    </div>
                                    <div className="bg-gray-900/50 p-2.5 rounded-lg text-center border border-gray-700/30 hover:border-gray-600/50 transition-colors">
                                        <div className="text-base font-bold text-white mb-1">#{anime.popularity || 'N/A'}</div>
                                        <div className="text-gray-400 text-xs">Popularity</div>
                                    </div>
                                </div>
                                
                                <div className="bg-gradient-to-r from-blue-500/20 to-blue-600/10 p-3 rounded-lg border border-blue-500/30">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Heart className="w-4 h-4 text-blue-400" />
                                            <span className="text-gray-300 font-medium text-sm">Members</span>
                                        </div>
                                        <span className="text-lg font-bold text-blue-400">
                                            {anime.members ? `${(anime.members / 1000).toFixed(1)}K` : 'N/A'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </InfoCard>
                        
                        {/* Quick Actions */}
                        <InfoCard title="Quick Actions" icon={<Plus className="w-5 h-5 text-[#E50914]" />}>
                            <div className="space-y-2">
                                <button 
                                    onClick={handleWatchNow}
                                    className="w-full bg-[#E50914] hover:bg-red-700 text-white py-2.5 px-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors text-sm"
                                >
                                    <Play className="w-4 h-4" />
                                    Watch Now
                                </button>
                                
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        onClick={() => toggleWatchlist(anime._id)}
                                        className={`py-2 px-2 rounded-lg font-medium flex items-center justify-center gap-1.5 transition-colors text-xs ${
                                            isInWatchlist 
                                                ? 'bg-blue-600/80 text-white border border-blue-500' 
                                                : 'bg-gray-800/80 text-gray-300 border border-gray-600 hover:bg-gray-700/80'
                                        }`}
                                    >
                                        <Bookmark className={`w-3.5 h-3.5 ${isInWatchlist ? 'fill-current' : ''}`} />
                                        {isInWatchlist ? 'Watching' : 'Watchlist'}
                                    </button>
                                    
                                    <button
                                        onClick={() => toggleFavorites(anime._id)}
                                        className={`py-2 px-2 rounded-lg font-medium flex items-center justify-center gap-1.5 transition-colors text-xs ${
                                            isInFavorites 
                                                ? 'bg-red-600/80 text-white border border-red-500' 
                                                : 'bg-gray-800/80 text-gray-300 border border-gray-600 hover:bg-gray-700/80'
                                        }`}
                                    >
                                        <Heart className={`w-3.5 h-3.5 ${isInFavorites ? 'fill-current' : ''}`} />
                                        {isInFavorites ? 'Liked' : 'Like'}
                                    </button>
                                </div>
                            </div>
                        </InfoCard>
                    </div>
                </div>
            </main>


            {/* Recommendations Section */}
            {(recommendations.length > 0 || recommendationsLoading) && (
                <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <div className="mb-6">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                            <div>
                                <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2 flex items-center gap-2">
                                    <Trophy className="w-6 h-6 text-[#E50914]" />
                                    More Like This
                                </h2>
                                <p className="text-gray-400 text-sm sm:text-base">Discover similar anime you might enjoy</p>
                            </div>
                            
                            {recommendations.length > 0 && !recommendationsLoading && (
                                <div className="flex items-center gap-2 text-xs text-gray-400">
                                    <span>Based on genres:</span>
                                    <div className="flex gap-1">
                                        {anime.genre.slice(0, 2).map((genre, index) => (
                                            <span key={index} className="bg-[#E50914]/20 text-[#E50914] px-2 py-1 rounded-full text-xs">
                                                {genre}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                    
                    {recommendationsLoading ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
                            {[...Array(10)].map((_, i) => <SkeletonCard key={i} />)}
                        </div>
                    ) : (
                        <>
                           {recommendations.length > 0 ? (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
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
                                    
                                    {/* View More Recommendations */}
                                    <div className="text-center">
                                        <button className="bg-gradient-to-r from-[#E50914] to-red-600 hover:from-red-600 hover:to-red-700 text-white px-6 py-2.5 rounded-lg font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-red-500/25 text-sm">
                                            Discover More Anime
                                        </button>
                                    </div>
                                </div>
                           ) : (
                                <div className="text-center py-8">
                                    <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700/50 max-w-sm mx-auto">
                                        <Trophy className="w-10 h-10 text-gray-500 mx-auto mb-3" />
                                        <h3 className="text-lg font-semibold text-white mb-2">No Recommendations Found</h3>
                                        <p className="text-gray-400 mb-4 text-sm">We couldn&apos;t find similar anime based on this title&apos;s genres.</p>
                                        <button
                                            onClick={() => router.push('/Search')}
                                            className="bg-[#E50914] hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors text-sm"
                                        >
                                            Browse All Anime
                                        </button>
                                    </div>
                                </div>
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
