'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import {
  Play, Star, Clock, Eye, ChevronRight, ChevronLeft, Search, Filter,
  TrendingUp, Bookmark, Share2, Download, Settings, User, Bell,
  Menu, X, Check, AlertCircle, Heart, Tv, Film, Sparkles, Clapperboard, RefreshCw
} from 'lucide-react';
import Login from "./login/page";
import { getAuthToken } from '@/lib/profileStore';
import { ErrorComponent, NotFoundComponent } from '@/components/StatusComponents';

// --- IMPROVEMENT: Unified API Service ---
// All API calls are now consolidated into this single class for consistency and maintainability.
class ApiService {
  static baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

  static async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const token = getAuthToken();
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };

    const maxRetries = 3;
    let retries = 0;

    while (retries < maxRetries) {
      try {
        const response = await fetch(url, config);
        if (!response.ok) {
          if (response.status === 204 && options.method === 'DELETE') {
            return {};
          }
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        if (response.status === 204) {
            return {};
        }
        const data = await response.json();
        
        // --- MODIFICATION START ---
        // Handle specific encoded dashboard responses
        if (endpoint.includes('/dashboard')) {
            if (data.status === true && typeof data.data === 'string') {
                try {
                    // Decode Base64 string to JSON string using browser's atob
                    const decodedString = atob(data.data);
                    // Parse the JSON string to get the original data object
                    const decodedData = JSON.parse(decodedString);
                    // Return the decoded data which includes the 'success' flag and payload
                    return decodedData; 
                } catch (e) {
                    console.error('Failed to decode or parse dashboard data:', e);
                    throw new Error('Received malformed data from the server.');
                }
            } else if (data.status === false && typeof data.data === 'string') {
                try {
                    // Decode the Base64 encoded error message
                    const errorMessage = atob(data.data);
                    throw new Error(errorMessage);
                } catch (e) {
                    throw new Error('Received malformed error message from the server.');
                }
            } else if (data.hasOwnProperty('status') && data.hasOwnProperty('data')) {
                // It looks like an encoded response but is not in the expected format
                 throw new Error('Unexpected dashboard response format from the server.');
            }
        }
        // --- MODIFICATION END ---

        return data.results || data;
      } catch (error) {
        console.error(`API request failed on attempt ${retries + 1}:`, error);
        retries++;
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, retries) * 100));
      }
    }

    throw new Error('Max retries exceeded. Failed to fetch data.');
  }

  static async getHomeDashboard() {
      return this.request('/home/dashboard');
  }

  static async searchAnime(query, filters = {}) {
    const params = new URLSearchParams({
      q: query || '',
      genre: filters.genre || '',
      year: filters.year || '',
      type: filters.type || '',
      status: filters.status || '',
      page: filters.page || 1,
      limit: filters.limit || 20
    });
    return this.request(`/anime/search?${params.toString()}`);
  }

  static async getList(type = 'trending', page = 1, limit = 18) {
      return this.request(`/anime/${type}?page=${page}&limit=${limit}`);
  }

  static async getAnimeDetails(id) {
    return this.request(`/anime/${id}`);
  }

  static async addToWatchlist(animeId) {
    return this.request('/user/watchlist', {
      method: 'POST',
      body: JSON.stringify({ animeId }),
    });
  }

  static async removeFromWatchlist(animeId) {
    return this.request(`/user/watchlist/${animeId}`, {
      method: 'DELETE',
    });
  }

  static async addToFavorites(animeId) {
    return this.request('/user/favorites', {
      method: 'POST',
      body: JSON.stringify({ animeId }),
    });
  }

  static async removeFromFavorites(animeId) {
    return this.request(`/user/favorites/${animeId}`, {
      method: 'DELETE',
    });
  }

  static async getHistory() {
    return this.request('/user/history');
  }

  static async updateHistory(animeId, episode) {
    return this.request('/user/history', {
      method: 'POST',
      body: JSON.stringify({ animeId, episode }),
    });
  }
}


// Custom Hooks
const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);
  return debouncedValue;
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

// UI Components
// --- IMPROVEMENT: Enhanced Toast with ARIA support and Retry button ---
const Toast = ({ message, type, onDismiss, onRetry }) => {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 5000); // Increased duration for retriable errors
    return () => clearTimeout(timer);
  }, [onDismiss]);

  const baseClasses = "fixed bottom-5 right-5 p-4 rounded-lg shadow-lg text-white z-[150] transition-all duration-300 animate-slide-up-fade flex items-center justify-between gap-4";
  const typeClasses = {
    success: 'bg-green-600',
    error: 'bg-red-600',
    info: 'bg-blue-600',
  };

  return (
    <div
      className={`${baseClasses} ${typeClasses[type] || typeClasses.info}`}
      role="alert"
      aria-live="polite" // Makes screen readers announce the toast
    >
      <span>{message}</span>
      {onRetry && type === 'error' && (
        <button onClick={() => { onRetry(); onDismiss(); }} className="p-1 rounded-full hover:bg-white/20 transition-colors">
          <RefreshCw className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};


const LoadingSpinner = ({ size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12'
  };

  return (
    <div className="flex items-center justify-center p-8">
      <div className={`animate-spin rounded-full border-2 border-gray-300 border-t-[#E50914] ${sizeClasses[size]}`}></div>
    </div>
  );
};

const Skeleton = ({ className }) => (
  <div className={`animate-pulse rounded-md bg-gray-700/50 ${className}`} />
);

const SkeletonCard = () => (
  <div className="group relative bg-[#18181B] rounded-xl overflow-hidden border border-gray-700/30">
    <Skeleton className="w-full aspect-[2/3]" />
    <div className="p-4">
      <Skeleton className="h-5 w-3/4 mb-3" />
      <Skeleton className="h-4 w-1/2 mb-2" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  </div>
);

const StarIcon = ({ className, filled = true }) => (
  <svg className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 20 20">
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
  </svg>
);

const AnimeHoverPopup = ({ anime, onAnimeClick, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
    if (!anime) return null;

    const synopsis = anime.background || 'No synopsis available.';

    return (
        <div className="w-full min-h-60 rounded-xl bg-[#1c1c1f] border border-gray-700 shadow-2xl p-4 text-white flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div>
                <h3 className="font-bold text-lg line-clamp-2 mb-2">{anime.title_english || anime.title}</h3>

                <div className="flex items-center gap-2 text-xs text-gray-400 mb-3 flex-wrap">
                    {anime.score && (
                        <div className="flex items-center gap-1 text-yellow-400 font-semibold">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            <span>{anime.score}</span>
                        </div>
                    )}
                    {anime.score && <span className="text-gray-600">•</span>}
                    <span>{anime.type}</span>
                    <span className="text-gray-600">•</span>
                    <span>{anime.episodes || '?'} Ep</span>
                    {anime.status && <><span className="text-gray-600">•</span><span className="capitalize">{anime.status.replace(/_/g, ' ')}</span></>}
                </div>

                <p className="text-sm text-gray-300 line-clamp-4 mb-4">
                    {synopsis}
                </p>

                {Array.isArray(anime.genre) && anime.genre.length > 0 && (
                     <div className="flex flex-wrap gap-1.5 mb-4">
                        {anime.genre.slice(0, 3).map(g => (
                            <span key={g} className="text-xs bg-gray-700/50 px-2 py-1 rounded-full">{g}</span>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex items-center gap-2 mt-auto">
                <button
                    onClick={() => onAnimeClick(anime)}
                    className="flex-1 bg-[#E50914] hover:bg-red-700 text-white px-4 py-2 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors text-sm"
                >
                    <Play className="w-4 h-4" />
                    Watch Now
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); onToggleWatchlist(anime._id); }}
                  className={`p-2 rounded-lg transition-colors ${isWatchlisted ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`}
                  title={isWatchlisted ? "In Watchlist" : "Add to Watchlist"}
                  aria-pressed={isWatchlisted} // --- IMPROVEMENT: ARIA support ---
                >
                    <Bookmark className={`w-5 h-5 ${isWatchlisted ? 'fill-current' : ''}`} />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); onToggleFavorite(anime._id); }}
                  className={`p-2 rounded-lg transition-colors ${isFavorited ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`}
                  title={isFavorited ? "Favorited" : "Add to Favorites"}
                  aria-pressed={isFavorited} // --- IMPROVEMENT: ARIA support ---
                >
                    <Heart className={`w-5 h-5 ${isFavorited ? 'fill-current' : ''}`} />
                </button>
            </div>
        </div>
    );
};

const LazyAnimeHoverPopup = dynamic(() => Promise.resolve(AnimeHoverPopup), {
  loading: () => (
    <div className="w-full min-h-60 rounded-xl bg-[#1c1c1f] border border-gray-700 shadow-2xl p-4 flex flex-col">
      <Skeleton className="h-5 w-3/4 mb-3" />
      <Skeleton className="h-4 w-1/2 mb-4" />
      <Skeleton className="h-12 w-full mb-4" />
      <Skeleton className="h-4 w-1/4 mb-4" />
      <div className="flex gap-2 mt-auto">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-10" />
      </div>
    </div>
  ),
  ssr: false,
});

const AnimeCard = ({ anime, onAnimeClick, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [popupStyle, setPopupStyle] = useState({});

  const showTimeoutRef = useRef(null);
  const hideTimeoutRef = useRef(null);
  const cardRef = useRef(null);

  const {
    image_url,
    title,
    title_english,
    type,
    episodes,
    score,
    aired_from_year,
    genre,
    status
  } = anime;

  const handleImageError = () => {
    setImageError(true);
  };

  const handleMouseEnter = () => {
    if (window.innerWidth < 1024) return;

    clearTimeout(hideTimeoutRef.current);

    showTimeoutRef.current = setTimeout(() => {
        if (cardRef.current) {
            const rect = cardRef.current.getBoundingClientRect();
            const popupWidth = 288;
            const popupMargin = 16;
            const spaceRight = window.innerWidth - rect.right;

            const style = { top: '-2rem', transformOrigin: 'left center' };

            if (spaceRight > popupWidth + popupMargin) {
                style.left = `calc(100% + ${popupMargin}px)`;
            } else {
                style.right = `calc(100% + ${popupMargin}px)`;
                style.transformOrigin = 'right center';
            }

            setPopupStyle(style);
        }
        setIsHovered(true);
    }, 300);
  };

  const handleMouseLeave = () => {
    clearTimeout(showTimeoutRef.current);

    hideTimeoutRef.current = setTimeout(() => {
        setIsHovered(false);
    }, 200);
  };

  return (
    <div
        className="relative"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
    >
      <div ref={cardRef} className="group bg-[#18181B] rounded-xl overflow-hidden border border-gray-700/30 hover:border-gray-600/50 transition-all duration-300 hover:shadow-xl hover:shadow-black/20 transform hover:-translate-y-1 h-full flex flex-col">
        <div className="aspect-[2/3] relative overflow-hidden">
          <Image
            src={imageError ? 'https://placehold.co/400x600/1a1a1a/666666?text=No+Image' : image_url}
            alt={title_english || title || 'Anime cover image'}
            width={400}
            height={600}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            onError={handleImageError}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
            <button
              onClick={(e) => { e.stopPropagation(); onAnimeClick(anime); }}
              className="bg-[#E50914]/90 backdrop-blur-sm hover:bg-[#E50914] text-white p-4 rounded-full transition-all duration-300 transform scale-0 group-hover:scale-100"
              aria-label={`Watch ${title_english || title}`}
            >
              <Play className="w-6 h-6" />
            </button>
          </div>
          {status && (
            <div className="absolute top-3 left-3">
              <span className={`px-2 py-1 text-xs font-medium rounded-full backdrop-blur-sm ${
                status.toLowerCase().includes('airing')
                  ? 'bg-green-600/90 text-white'
                  : status.toLowerCase().includes('finished')
                  ? 'bg-blue-600/90 text-white'
                  : 'bg-gray-600/90 text-white'
              }`}>
                {status}
              </span>
            </div>
          )}
          <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <span className="bg-black/80 backdrop-blur-sm text-white px-2 py-1 rounded-full text-xs font-medium">
              {episodes || '?'} EP
            </span>
          </div>
        </div>

        <div className="p-4 flex flex-col flex-1">
          <div className='flex-grow'>
            <h3 className="font-bold text-white text-lg leading-tight mb-2 line-clamp-2 group-hover:text-[#E50914] transition-colors">
              {title_english || title || 'Unknown Title'}
            </h3>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <span className="px-2 py-1 bg-gray-700/50 rounded text-xs">{type || 'Unknown'}</span>
                <span>{aired_from_year || 'N/A'}</span>
              </div>
              {score && (
                <div className="flex items-center gap-1">
                  <StarIcon className="w-4 h-4 text-yellow-500" />
                  <span className="text-yellow-500 font-semibold text-sm">{score}</span>
                </div>
              )}
            </div>
          </div>
          {Array.isArray(genre) && genre.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {genre.slice(0, 3).map((g, idx) => (
                <span key={idx} className="px-2 py-1 bg-gray-700/30 text-gray-300 text-xs rounded truncate">
                  {g}
                </span>
              ))}
              {genre.length > 3 && (
                <span className="px-2 py-1 bg-gray-700/30 text-gray-400 text-xs rounded">
                  +{genre.length - 3}
                </span>
              )}
            </div>
          )}
        </div>
        <div
          className="absolute inset-0 cursor-pointer"
          onClick={() => onAnimeClick(anime)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              onAnimeClick(anime);
            }
          }}
          aria-label={`View details for ${title_english || title}`}
        />
      </div>

      <div
        className={`absolute w-72 z-50 transition-all duration-200 ease-out hidden lg:block ${isHovered ? 'scale-105 opacity-100' : 'scale-100 opacity-0 pointer-events-none'}`}
        style={popupStyle}
      >
        {isHovered && <LazyAnimeHoverPopup
          anime={anime}
          onAnimeClick={onAnimeClick}
          isWatchlisted={isWatchlisted}
          isFavorited={isFavorited}
          onToggleWatchlist={onToggleWatchlist}
          onToggleFavorite={onToggleFavorite}
          />}
      </div>
    </div>
  );
};

const LazyAnimeCard = ({ anime, onAnimeClick, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
  const [isVisible, setIsVisible] = useState(false);
  const placeholderRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            obs.unobserve(entry.target);
          }
        });
      },
      {
        // --- PERFORMANCE: Increased rootMargin for smoother pre-loading ---
        rootMargin: '0px 0px 400px 0px',
      }
    );

    const currentRef = placeholderRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, []);

  return isVisible ? (
    <AnimeCard
      anime={anime}
      onAnimeClick={onAnimeClick}
      isWatchlisted={isWatchlisted}
      isFavorited={isFavorited}
      onToggleWatchlist={onToggleWatchlist}
      onToggleFavorite={onToggleFavorite}
       />
  ) : (
    <div ref={placeholderRef}>
      <SkeletonCard />
    </div>
  );
};

const HeaderSearchBar = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef(null);
  const router = useRouter();

  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  const handleCloseResults = useCallback(() => {
      setShowResults(false);
  }, []);

  useClickOutside(searchRef, handleCloseResults);

  const performSearch = useCallback(async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }
    setIsSearching(true);
    try {
      // --- IMPROVEMENT: Uses the unified ApiService class ---
      const results = await ApiService.searchAnime(query, { limit: 5 });
      setSearchResults(results || []);
      setShowResults(true);
    } catch (error) {
      console.error('Search failed:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    performSearch(debouncedSearchTerm);
  }, [debouncedSearchTerm, performSearch]);

  const handleInputChange = (e) => setSearchTerm(e.target.value);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      router.push(`/Search?search=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  return (
    <div className="relative flex-1 max-w-md mx-4" ref={searchRef}>
      <form onSubmit={handleSearchSubmit} className="relative">
        <input
          type="text"
          placeholder="Search anime..."
          value={searchTerm}
          onChange={handleInputChange}
          className="w-full px-4 py-2 pl-10 pr-4 bg-gray-800/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#E50914] focus:border-transparent transition-all"
        />
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
        {isSearching && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <div className="w-4 h-4 animate-spin rounded-full border-2 border-gray-400 border-t-[#E50914]"></div>
          </div>
        )}
      </form>
      {showResults && searchResults.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#18181B] border border-gray-700 rounded-lg shadow-xl z-50 max-h-96 overflow-y-auto">
          {searchResults.map((anime) => (
             <Link key={anime._id} href={`/anime-detail?id=${anime._id}`} className="flex items-center gap-3 p-3 hover:bg-gray-700/50 cursor-pointer transition-colors border-b border-gray-700/50 last:border-b-0">
              <div className="w-12 h-16 flex-shrink-0 rounded overflow-hidden bg-gray-700 relative">
                <Image src={anime.image_url} alt={anime.title_english || anime.title} layout="fill" className="object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-white font-medium line-clamp-1 mb-1">{anime.title_english || anime.title}</h4>
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <span>{anime.type}</span> • <span>{anime.aired_from_year}</span>
                  {anime.score && (<><span>•</span><div className="flex items-center gap-1"><StarIcon className="w-3 h-3 text-yellow-500" /><span>{anime.score}</span></div></>)}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

const Header = () => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    return (
        <header className="bg-black/50 backdrop-blur-sm sticky top-0 z-50 border-b border-gray-800">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <Link href="/" className="text-2xl font-bold text-[#E50914] hover:text-red-400 transition-colors flex-shrink-0">
                        sakuraTV
                    </Link>
                    <div className="hidden md:flex items-center gap-6 flex-1 ml-6">
                        <nav className="flex items-center gap-6">
                            <Link href="/" className="text-gray-300 hover:text-white transition-colors">Home</Link>
                            <Link href="/Search" className="text-gray-300 hover:text-white transition-colors">Search</Link>
                            <Link href="/community" className="text-gray-300 font-medium">Community</Link>
                        </nav>
                        <HeaderSearchBar />
                    </div>
                    <div className="flex items-center gap-4">
                        <Link href="/Search" className="md:hidden text-gray-400 hover:text-white p-2 rounded-md hover:bg-gray-700/50 transition-colors">
                            <Search className="w-5 h-5" />
                        </Link>
                        <Login />
                        <button
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            className="md:hidden p-2 text-gray-400 hover:text-white" aria-label="Toggle mobile menu">
                            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-6 h-6" />}
                        </button>
                    </div>
                </div>

                {isMobileMenuOpen && (
                    <div className="md:hidden border-t border-gray-700 py-4">
                        <div className="space-y-4">
                            <HeaderSearchBar />
                            <nav className="flex flex-col space-y-3">
                                <Link href="/" className="text-gray-300 hover:text-white transition-colors" onClick={() => setIsMobileMenuOpen(false)}>Home</Link>
                                <Link href="/Search" className="text-gray-300 hover:text-white transition-colors" onClick={() => setIsMobileMenuOpen(false)}>Browse</Link>
                                <Link href="/community" className="text-[#E50914] font-medium" onClick={() => setIsMobileMenuOpen(false)}>Community</Link>
                            </nav>
                        </div>
                    </div>
                )}
            </div>
        </header>
    );
};

// --- IMPROVEMENT: Welcome Popup with "Don't show again" functionality ---
const WelcomePopup = ({ onClose, onDontShowAgain }) => {
  const popupRef = useRef(null);
  useClickOutside(popupRef, onClose);

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] transition-opacity duration-300 animate-fade-in grid place-items-center p-4">
      <div
        ref={popupRef}
        className="w-full max-w-sm bg-gradient-to-br from-[#1c1c1f] to-[#121212] border border-gray-700/50 rounded-xl shadow-2xl text-center max-h-[90vh] overflow-y-auto animate-slide-up-fade p-6"
      >
        <div className="w-12 h-12 sm:w-14 sm:h-14 mx-auto mb-3 sm:mb-4 bg-[#E50914]/20 rounded-full flex items-center justify-center border-2 border-[#E50914]">
          <Tv className="w-6 h-6 sm:w-7 sm:h-7 text-[#E50914]" />
        </div>
        
        <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-white mb-2">Welcome to sakuraTV!</h2>
        <p className="text-gray-400 mb-4 sm:mb-6 text-xs sm:text-sm">Your ultimate destination for Hindi-dubbed anime. Here&apos;s what we offer:</p>
        
        <ul className="space-y-3 sm:space-y-4 text-left mb-6 sm:mb-8">
          <li className="flex items-start gap-3 sm:gap-4"><div className="bg-[#E50914]/10 p-1.5 rounded-full mt-0.5 flex-shrink-0"><Film className="w-4 h-4 sm:w-5 sm:h-5 text-[#E50914]" /></div><div><h4 className="font-semibold text-white text-sm sm:text-base">Vast Hindi-Dubbed Library</h4><p className="text-gray-400 text-xs sm:text-sm">Explore thousands of episodes and movies in Hindi.</p></div></li>
          <li className="flex items-start gap-3 sm:gap-4"><div className="bg-[#E50914]/10 p-1.5 rounded-full mt-0.5 flex-shrink-0"><Clapperboard className="w-4 h-4 sm:w-5 sm:h-5 text-[#E50914]" /></div><div><h4 className="font-semibold text-white text-sm sm:text-base">Full HD Streaming</h4><p className="text-gray-400 text-xs sm:text-sm">Enjoy your favorite shows in glorious 1080p.</p></div></li>
          <li className="flex items-start gap-3 sm:gap-4"><div className="bg-[#E50914]/10 p-1.5 rounded-full mt-0.5 flex-shrink-0"><Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-[#E50914]" /></div><div><h4 className="font-semibold text-white text-sm sm:text-base">New Content Daily</h4><p className="text-gray-400 text-xs sm:text-sm">We&apos;re constantly adding new series and episodes.</p></div></li>
        </ul>

        <div className="mb-4">
            <label className="flex items-center justify-center gap-2 text-gray-400 text-sm cursor-pointer">
                <input type="checkbox" onChange={(e) => onDontShowAgain(e.target.checked)} className="form-checkbox h-4 w-4 text-[#E50914] bg-gray-800 border-gray-600 rounded focus:ring-[#E50914]" />
                Don&apos;t show this again
            </label>
        </div>

        <button
          onClick={onClose}
          className="w-full bg-[#E50914] hover:bg-red-700 text-white font-medium py-2.5 sm:py-3 px-4 rounded-lg transition-all transform hover:scale-105 text-sm sm:text-base"
        >
          Start Exploring
        </button>
      </div>
    </div>
  );
};


const MobileAnimePopup = ({ anime, onClose, onWatchNow, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
    const popupRef = useRef(null);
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

                    {Array.isArray(anime.genre) && anime.genre.length > 0 && (
                         <div className="flex flex-wrap gap-2 mb-4">
                            {anime.genre.map(g => (<span key={g} className="text-xs bg-gray-700/50 px-2.5 py-1 rounded-full">{g}</span>))}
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

// Main HomePage Component
const HomePage = () => {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState('trending');
  const [animeData, setAnimeData] = useState({ trending: [], latest: [], topRated: [], popular: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pages, setPages] = useState({ trending: 1, latest: 1, topRated: 1, popular: 1 });
  const [hasMore, setHasMore] = useState({ trending: true, latest: true, topRated: true, popular: true });
  const [showPopup, setShowPopup] = useState(false);
  const [dontShowPopupAgain, setDontShowPopupAgain] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [selectedAnimeForMobile, setSelectedAnimeForMobile] = useState(null);

  const [watchlist, setWatchlist] = useState(new Set());
  const [favorites, setFavorites] = useState(new Set());
  const [isAuthenticated, setIsAuthenticated] = useState(false);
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

  // --- IMPROVEMENT: Optimistic updates for Watchlist ---
  const handleToggleWatchlist = useCallback(async (animeId) => {
    if (!isAuthenticated) {
      showToast("Please log in to use the watchlist.", "error");
      return;
    }
    if (!animeId) return;

    const originalWatchlist = new Set(watchlist);
    const newWatchlist = new Set(watchlist);
    const isInWatchlist = originalWatchlist.has(animeId);

    // Optimistically update UI
    if (isInWatchlist) {
      newWatchlist.delete(animeId);
    } else {
      newWatchlist.add(animeId);
    }
    setWatchlist(newWatchlist);

    try {
      if (isInWatchlist) {
        await ApiService.removeFromWatchlist(animeId);
        showToast("Removed from watchlist.", "success");
      } else {
        await ApiService.addToWatchlist(animeId);
        showToast("Added to watchlist!", "success");
      }
    } catch (error) {
      showToast("Failed to update watchlist.", "error", () => handleToggleWatchlist(animeId));
      // Rollback on error
      setWatchlist(originalWatchlist);
    }
  }, [isAuthenticated, watchlist]);

  // --- IMPROVEMENT: Optimistic updates for Favorites ---
  const handleToggleFavorite = useCallback(async (animeId) => {
    if (!isAuthenticated) {
      showToast("Please log in to add favorites.", "error");
      return;
    }
    if (!animeId) return;

    const originalFavorites = new Set(favorites);
    const newFavorites = new Set(favorites);
    const isFavorited = originalFavorites.has(animeId);

    // Optimistically update UI
    if (isFavorited) {
        newFavorites.delete(animeId);
    } else {
        newFavorites.add(animeId);
    }
    setFavorites(newFavorites);

    try {
      if (isFavorited) {
        await ApiService.removeFromFavorites(animeId);
        showToast("Removed from favorites.", "success");
      } else {
        await ApiService.addToFavorites(animeId);
        showToast("Added to favorites!", "success");
      }
    } catch (error) {
      showToast("Failed to update favorites.", "error", () => handleToggleFavorite(animeId));
      // Rollback on error
      setFavorites(originalFavorites);
    }
  }, [isAuthenticated, favorites]);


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

        if (dashboardData.watchlist) {
            setIsAuthenticated(true);
            setWatchlist(new Set(dashboardData.watchlist));
        }
        if (dashboardData.favorites) {
            setIsAuthenticated(true);
            setFavorites(new Set(dashboardData.favorites));
        }

      } catch (err) {
        setError('Failed to load initial anime data. Please try again later.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }, []);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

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
    if (animeData.trending.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % Math.min(animeData.trending.length, 4));
    }, 5000);
    return () => clearInterval(interval);
  }, [animeData.trending.length]);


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

      {trendingAnimeForSlider.length > 0 && (
        <section className="relative h-[60vh] md:h-[500px] overflow-hidden bg-[#0B0B0B]">
          {trendingAnimeForSlider.map((anime, index) => {
            const isWatchlisted = watchlist.has(anime._id);
            const isFavorited = favorites.has(anime._id);
            return (
              <div key={anime._id} className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${currentSlide === index ? 'opacity-100 z-20' : 'opacity-0 z-10'}`}>
                <div className="relative h-full w-full">
<<<<<<< HEAD
                  <Image
                    src={anime.image_url}
                    alt={anime.title_english || anime.title || 'Featured Anime Background'}
                    layout="fill"
                    objectFit="cover"
                    className="object-top"
                    quality={80}
                    priority={index === 0}
                    loading={index === 0 ? 'eager' : 'lazy'}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#0B0B0B] lg:via-[#0B0B0B]/70" />
=======
                  <div className="absolute inset-0 lg:hidden">
                    <Image src={anime.image_url} alt={anime.title_english || anime.title || 'Featured Anime Background'} layout="fill" objectFit="cover" className="object-center" quality={75} priority={index === 0} loading={index === 0 ? 'eager' : 'lazy'} />
                    <div className="absolute inset-0 bg-black/60 bg-gradient-to-t from-[#0B0B0B] to-transparent"></div>
                  </div>
                  <div className="absolute inset-0 hidden lg:block bg-gradient-to-r from-[#0B0B0B] via-[#0B0B0B]/80 to-transparent z-10" />
                  <div className= "absolute right-40 top-1/2 -translate-y-1/2 hidden h-[90%] w-2/9 lg:flex items-center justify-center">
                    <div className="relative h-[80%] aspect-[2/3] shadow-2xl rounded-2xl overflow-hidden">
                      <Image src={anime.image_url} alt={anime.title_english || anime.title || 'Featured Anime'} layout="fill" objectFit="cover" className="rounded-2xl" quality={100} priority={index === 0} loading={index === 0 ? 'eager' : 'lazy'} />
                    </div>
                  </div>
>>>>>>> c22105f727a7cc2c65d1d2cdf323d02ec97dd626
                  <div className="relative z-30 flex items-center h-full">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8 w-full">
                      <div className="max-w-md md:max-w-2xl md:ml-12 lg:ml-20">
                        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold mb-3 text-white">{anime.title_english || anime.title || 'Unknown Title'}</h1>
                        <p className="text-gray-300 mb-4 leading-relaxed line-clamp-2 sm:line-clamp-3 text-sm">{anime.background || 'No description available.'}</p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-5">
                          <div className="flex items-center gap-2 text-sm text-gray-300"><StarIcon className="w-4 h-4 text-yellow-400" /><span>{anime.score || 'N/A'}</span></div>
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
                {loading && <LoadingSpinner />}
                {hasMore[activeTab] && !loading && (
                  <div className="text-center mt-12"><button onClick={loadMoreAnime} className="px-8 py-3 bg-[#E50914] hover:bg-red-700 text-white rounded-lg transition-colors font-medium disabled:bg-gray-500" disabled={loading}>{loading ? 'Loading...' : 'See More'}</button></div>
                )}
                {!hasMore[activeTab] && !loading && (
                  <div className="text-center mt-12 py-8 bg-[#18181B] rounded-xl border border-gray-700/50"><p className="text-gray-500">You&apos;ve reached the end!</p><button onClick={() => router.push('/Search')} className="mt-4 px-6 py-2 bg-[#E50914] hover:bg-red-700 text-white rounded-lg transition-colors font-medium">Browse More Anime</button></div>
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
