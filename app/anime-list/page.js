"use client";
import React, { useState, useEffect, useMemo, useCallback, useReducer } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { useProfileStore } from '@/lib/profileStore';
import Login from "../login/page";
import { useRouter } from 'next/navigation';

// API Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

// Reducer for managing filter state
const filterReducer = (state, action) => {
  switch (action.type) {
    case 'SET_SEARCH_TERM':
      return { ...state, searchTerm: action.payload };
    case 'SET_TYPE':
      return { ...state, type: action.payload };
    case 'SET_STATUS':
      return { ...state, status: action.payload };
    case 'TOGGLE_GENRE':
      const newGenres = state.genres.includes(action.payload)
        ? state.genres.filter(g => g !== action.payload)
        : [...state.genres, action.payload];
      return { ...state, genres: newGenres };
    case 'SET_SCORE':
      return { ...state, score: action.payload };
    case 'SET_YEAR':
      return { ...state, year: action.payload };
    case 'CLEAR_FILTERS':
      return {
        searchTerm: '',
        type: 'All',
        status: 'All',
        genres: [],
        score: 0,
        year: ''
      };
    default:
      return state;
  }
};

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

// Components
const LoadingSpinner = ({ size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12'
  };

  return (
    <div className={`animate-spin rounded-full border-2 border-gray-300 border-t-[#E50914] ${sizeClasses[size]}`} role="status" aria-label="loading" />
  );
};

const ErrorMessage = ({ message, onRetry }) => (
  <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-4 text-center" role="alert" aria-live="assertive">
    <p className="text-red-400 mb-2">{message}</p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-md text-white text-sm transition-colors"
      >
        Retry
      </button>
    )}
  </div>
);

const Skeleton = ({ className }) => (
  <div className={`animate-pulse rounded-md bg-gray-700/50 ${className}`} />
);

const SkeletonCard = () => (
  <div className="rounded-lg overflow-hidden bg-[#18181B] border border-gray-700/30">
    <Skeleton className="w-full h-72" />
    <div className="p-4">
      <Skeleton className="h-5 w-3/4 mb-3" />
      <Skeleton className="h-4 w-1/2 mb-2" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  </div>
);

const StarIcon = ({ className, filled = true }) => (
  <svg className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
  </svg>
);

const HeartIcon = ({ className, filled = false }) => (
  <svg className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
  </svg>
);

const BookmarkIcon = ({ className, filled = false }) => (
  <svg className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
  </svg>
);

const FilterSection = ({ title, children, collapsible = false }) => {
  const [isExpanded, setIsExpanded] = useState(!collapsible);

  return (
    <div className="py-4 border-b border-gray-700/50">
      <div 
        className={`flex justify-between items-center mb-3 ${collapsible ? 'cursor-pointer' : ''}`}
        onClick={() => collapsible && setIsExpanded(!isExpanded)}
        aria-expanded={isExpanded}
        aria-controls={`filter-section-${title.toLowerCase().replace(/\s/g, '-')}`}
      >
        <h3 className="font-semibold text-white text-md">{title}</h3>
        {collapsible && (
          <svg 
            className={`w-4 h-4 transform transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        )}
      </div>
      {isExpanded && (
        <div id={`filter-section-${title.toLowerCase().replace(/\s/g, '-')}`}>
          {children}
        </div>
      )}
    </div>
  );
};

const GenreTag = ({ genre, isSelected, onClick }) => (
  <button
    onClick={() => onClick(genre)}
    className={`px-3 py-1 text-sm rounded-full border transition-all duration-200 ${
      isSelected
        ? 'bg-[#E50914] border-[#E50914] text-white shadow-lg'
        : 'bg-gray-800/50 border-gray-600 text-gray-300 hover:border-gray-500 hover:bg-gray-700/50'
    }`}
    aria-pressed={isSelected}
    aria-label={`Filter by genre: ${genre}`}
  >
    {genre}
  </button>
);

const SortOption = ({ value, label, currentSort, onSortChange }) => (
  <button
    onClick={() => onSortChange(value)}
    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
      currentSort === value
        ? 'bg-[#E50914] text-white'
        : 'bg-gray-800/50 text-gray-300 hover:bg-gray-700/50'
    }`}
    aria-label={`Sort by ${label}`}
  >
    {label}
  </button>
);

const AnimeCard = ({ anime }) => {
  const router = useRouter();
  const { isLoggedIn, favorites, watchlist, toggleFavorites, toggleWatchlist } = useProfileStore();
  const [imageError, setImageError] = useState(false);
  const [loading, setLoading] = useState({ favorite: false, watchlist: false });
  
  const isFavorite = favorites.includes(anime._id);
  const isInWatchlist = watchlist.includes(anime._id);

  const handleToggleFavorite = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLoggedIn) return;
    
    setLoading(prev => ({ ...prev, favorite: true }));
    try {
      await toggleFavorites(anime._id);
    } finally {
      setLoading(prev => ({ ...prev, favorite: false }));
    }
  };

  const handleToggleWatchlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLoggedIn) return;
    
    setLoading(prev => ({ ...prev, watchlist: true }));
    try {
      await toggleWatchlist(anime._id);
    } finally {
      setLoading(prev => ({ ...prev, watchlist: false }));
    }
  };

  const handleCardClick = () => {
    router.push(`/anime-detail?id=${anime._id}`);
  };

  return (
    <div className="group relative bg-[#18181B] rounded-xl overflow-hidden border border-gray-700/30 hover:border-gray-600/50 transition-all duration-300 hover:shadow-xl hover:shadow-black/20 transform hover:-translate-y-1" role="region" aria-label={`Anime card for ${anime.title}`}>
      <div className="aspect-[3/4] relative overflow-hidden">
        <Image
          src={imageError ? 'https://placehold.co/400x600/1a1a1a/666666?text=No+Image' : anime.image_url}
          alt={anime.title}
          layout="fill"
          className="object-cover transition-transform duration-500 group-hover:scale-110"
          onError={() => setImageError(true)}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        
        {isLoggedIn && (
          <div className="absolute top-3 right-3 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-x-2 group-hover:translate-x-0">
            <button
              onClick={handleToggleFavorite}
              disabled={loading.favorite}
              className="p-2 bg-black/70 backdrop-blur-sm rounded-full hover:bg-black/90 transition-colors disabled:opacity-50"
              title={isFavorite ? 'Favorites se hatayein' : 'Favorites mein jodein'}
              aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            >
              {loading.favorite ? (
                <LoadingSpinner size="sm" />
              ) : (
                <HeartIcon className={`w-5 h-5 ${isFavorite ? 'text-red-500' : 'text-white'}`} filled={isFavorite} />
              )}
            </button>
            <button
              onClick={handleToggleWatchlist}
              disabled={loading.watchlist}
              className="p-2 bg-black/70 backdrop-blur-sm rounded-full hover:bg-black/90 transition-colors disabled:opacity-50"
              title={isInWatchlist ? 'Watchlist se hatayein' : 'Watchlist mein jodein'}
              aria-label={isInWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
            >
              {loading.watchlist ? (
                <LoadingSpinner size="sm" />
              ) : (
                <BookmarkIcon className={`w-5 h-5 ${isInWatchlist ? 'text-yellow-500' : 'text-white'}`} filled={isInWatchlist} />
              )}
            </button>
          </div>
        )}

        {anime.status && (
          <div className="absolute top-3 left-3">
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
              anime.status.toLowerCase().includes('airing') 
                ? 'bg-green-600/90 text-white' 
                : anime.status.toLowerCase().includes('finished')
                ? 'bg-blue-600/90 text-white'
                : 'bg-gray-600/90 text-white'
            }`}>
              {anime.status}
            </span>
          </div>
        )}
      </div>

      <div className="p-4">
        <h3 className="font-bold text-white text-lg leading-tight mb-2 line-clamp-2 group-hover:text-[#E50914] transition-colors">
          {anime.title || anime.title_english || 'Unknown Title'}
        </h3>
        
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <span className="px-2 py-1 bg-gray-700/50 rounded text-xs">{anime.type || 'Unknown'}</span>
            <span>{anime.episodes || '?'} eps</span>
          </div>
          
          {anime.score && (
            <div className="flex items-center gap-1">
              <StarIcon className="w-4 h-4 text-yellow-500" />
              <span className="text-yellow-500 font-semibold text-sm">{anime.score}</span>
            </div>
          )}
        </div>

        {Array.isArray(anime.genre) && anime.genre.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {anime.genre.slice(0, 3).map((genre, idx) => (
              <span key={idx} className="px-2 py-1 bg-gray-700/30 text-gray-300 text-xs rounded">
                {genre}
              </span>
            ))}
            {anime.genre.length > 3 && (
              <span className="px-2 py-1 bg-gray-700/30 text-gray-400 text-xs rounded">
                +{anime.genre.length - 3}
              </span>
            )}
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-gray-500">
          {anime.aired_from_year && <span>{anime.aired_from_year}</span>}
          {anime.studio && <span className="truncate">{anime.studio}</span>}
        </div>
      </div>

      <div 
        className="absolute inset-0 cursor-pointer"
        onClick={handleCardClick}
        role="button"
        tabIndex={0}
        aria-label={`View details for ${anime.title}`}
      />
    </div>
  );
};

const Pagination = ({ currentPage, totalPages, onPageChange, totalResults }) => {
  const getVisiblePages = () => {
    const delta = 2;
    const range = [];
    const rangeWithDots = [];

    for (let i = Math.max(2, currentPage - delta); i <= Math.min(totalPages - 1, currentPage + delta); i++) {
      range.push(i);
    }

    if (currentPage - delta > 2) {
      rangeWithDots.push(1, '...');
    } else if (totalPages > 1) {
      rangeWithDots.push(1);
    }

    rangeWithDots.push(...range);

    if (currentPage + delta < totalPages - 1) {
      rangeWithDots.push('...', totalPages);
    } else if (totalPages > 1) {
      rangeWithDots.push(totalPages);
    }
    
    return [...new Set(rangeWithDots)];
  };

  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8" role="navigation" aria-label="Pagination">
      <div className="text-sm text-gray-400">
        showing {Math.min((currentPage - 1) * 20 + 1, totalResults)} to {Math.min(currentPage * 20, totalResults)} of {totalResults}
      </div>
      
      <nav className="flex items-center gap-2">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="px-3 py-2 rounded-md bg-gray-800 hover:bg-[#E50914] disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-white text-sm"
          aria-label="Go to previous page"
        >
          Pichla
        </button>
        
        <div className="flex items-center gap-1">
          {getVisiblePages().map((page, idx) => (
            <button
              key={idx}
              onClick={() => typeof page === 'number' && onPageChange(page)}
              disabled={page === '...'}
              className={`w-10 h-10 rounded-md text-sm font-medium transition-colors ${
                currentPage === page
                  ? 'bg-[#E50914] text-white'
                  : page === '...'
                  ? 'text-gray-500 cursor-default'
                  : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
              }`}
              aria-label={typeof page === 'number' ? `Go to page ${page}` : `More pages`}
            >
              {page}
            </button>
          ))}
        </div>
        
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="px-3 py-2 rounded-md bg-gray-800 hover:bg-[#E50914] disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-white text-sm"
          aria-label="Go to next page"
        >
          next
        </button>
      </nav>
    </div>
  );
};

// Header Component
const Header = () => {
  return (
    <header className="bg-black/50 backdrop-blur-sm sticky top-0 z-50 border-b border-gray-800">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        <div className="flex items-center gap-8">
          <Link href="/" className="text-2xl font-bold text-[#E50914] hover:text-red-400 transition-colors">
            sakuraTV
          </Link>
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/" className="text-gray-300 hover:text-white transition-colors">Home</Link>
            <Link href="/anime-list" className="text-[#E50914] font-medium">Browse</Link>
            <Link href="/my-profile" className="text-gray-300 hover:text-white transition-colors">Profile</Link>
          </nav>
        </div>
        
        <div className="flex items-center gap-4">
          <Login />
        </div>
      </div>
    </header>
  );
};

// Main Component
function AnimeListPage() {
  const [animeList, setAnimeList] = useState([]);
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [initialLoad, setInitialLoad] = useState(true);
  
  const [filters, dispatchFilters] = useReducer(filterReducer, {
    searchTerm: '',
    type: 'All',
    status: 'All',
    genres: [],
    score: 0,
    year: ''
  });

  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalResults: 0
  });

  const [sortBy, setSortBy] = useState('popularity');
  const [view, setView] = useState('grid');
  
  const { token } = useProfileStore();
  const debouncedSearchTerm = useDebounce(filters.searchTerm, 500);

  // Function to make API requests with retry logic
  const request = useCallback(async (url, options = {}, retries = 3) => {
    setLoading(true);
    setError(null);
    try {
      const headers = {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers
      };

      let response = await fetch(`${API_BASE_URL}${url}`, { ...options, headers });
      
      // Implement exponential backoff for retries
      if (!response.ok && response.status === 429 && retries > 0) {
        const delay = Math.pow(2, 3 - retries) * 1000;
        await new Promise(res => setTimeout(res, delay));
        return await request(url, options, retries - 1);
      }

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [token]);

  // Function to fetch anime data based on filters and sorting
  const fetchAnime = useCallback(async (page = 1, searchTerm = '') => {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20'
      });

      if (searchTerm) params.append('q', searchTerm);
      if (filters.type !== 'All') params.append('type', filters.type);
      if (filters.status !== 'All') params.append('status', filters.status);
      if (filters.genres.length > 0) params.append('genre', filters.genres.join(','));
      if (filters.score > 0) params.append('score', filters.score.toFixed(1));
      if (filters.year) params.append('year', filters.year);

      let endpoint = '/anime/search';
      
      if (!searchTerm && filters.type === 'All' && filters.status === 'All' && filters.genres.length === 0 && filters.score === 0) {
        switch (sortBy) {
          case 'popularity': endpoint = '/anime/popular'; break;
          case 'score': endpoint = '/anime/top-rated'; break;
          case 'latest': endpoint = '/anime/latest'; break;
          default: endpoint = '/anime/trending';
        }
      }

      const data = await request(`${endpoint}?${params}`);
      
      if (data.success) {
        setAnimeList(data.results || []);
        setPagination(data.pagination || { currentPage: page, totalPages: 1, totalResults: 0 });
      } else {
        setAnimeList([]);
        setPagination({ currentPage: 1, totalPages: 1, totalResults: 0 });
      }
    } catch (err) {
      console.error('Anime fetch karte waqt error:', err);
    } finally {
      setInitialLoad(false);
    }
  }, [request, filters, sortBy]);

  const fetchGenres = useCallback(async () => {
    try {
      const data = await request('/anime/genres');
      setGenres(data || []);
    } catch (err) {
      console.error('Genres fetch karte waqt error:', err);
    }
  }, [request]);

  useEffect(() => {
    fetchGenres();
  }, [fetchGenres]);

  useEffect(() => {
    fetchAnime(1, debouncedSearchTerm);
  }, [debouncedSearchTerm, filters, sortBy, fetchAnime]);

  const handleSearch = () => {
    setPagination(prev => ({ ...prev, currentPage: 1 }));
    fetchAnime(1, filters.searchTerm);
  };

  const handlePageChange = (page) => {
    setPagination(prev => ({ ...prev, currentPage: page }));
    fetchAnime(page, filters.searchTerm);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.type !== 'All') count++;
    if (filters.status !== 'All') count++;
    if (filters.genres.length > 0) count++;
    if (filters.score > 0) count++;
    if (filters.year) count++;
    return count;
  }, [filters]);

  if (initialLoad) {
    return (
      <div className="bg-[#0B0B0B] min-h-screen">
        <Header />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col lg:flex-row gap-8">
            <div className="w-full lg:w-80 flex-shrink-0">
              <div className="bg-[#18181B] rounded-xl border border-gray-700/50 p-4">
                <Skeleton className="h-6 w-24 mb-4" />
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i}>
                      <Skeleton className="h-4 w-20 mb-2" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex-1">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                {[...Array(20)].map((_, i) => <SkeletonCard key={i} />)}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0B0B0B] min-h-screen text-gray-300">
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #2d2d2d; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #555; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #777; }
        .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      `}</style>

      <Header />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <FilterSidebar
            filters={filters}
            dispatchFilters={dispatchFilters}
            genres={genres}
            onSearch={handleSearch}
            isLoading={loading}
          />

          <main className="flex-1" aria-live="polite">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl font-bold text-white mb-2">
                  Find Any Anime
                  {activeFiltersCount > 0 && (
                    <span className="ml-3 px-2 py-1 bg-[#E50914]/20 text-[#E50914] text-sm rounded-full">
                      {activeFiltersCount} filter{activeFiltersCount > 1 ? 's' : ''} active
                    </span>
                  )}
                </h1>
                {pagination.totalResults > 0 && (
                  <p className="text-gray-400">
                    {pagination.totalResults.toLocaleString()} Anime found
                  </p>
                )}
              </div>
              
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-400 hidden sm:block">Sort by:</span>
                  <div className="flex flex-wrap gap-2">
                    <SortOption value="trending" label="Trending" currentSort={sortBy} onSortChange={setSortBy} />
                    <SortOption value="popularity" label="Popular" currentSort={sortBy} onSortChange={setSortBy} />
                    <SortOption value="score" label="Top Rated" currentSort={sortBy} onSortChange={setSortBy} />
                    <SortOption value="latest" label="Latest" currentSort={sortBy} onSortChange={setSortBy} />
                  </div>
                </div>
                
                <ViewToggle view={view} setView={setView} />
              </div>
            </div>

            {error && <ErrorMessage message={error} onRetry={() => fetchAnime(pagination.currentPage, filters.searchTerm)} />}
            {loading && !initialLoad && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                {[...Array(20)].map((_, i) => <SkeletonCard key={i} />)}
              </div>
            )}
            {!loading && !error && (
              <>
                {animeList.length > 0 ? (
                  <>
                    <div className={`grid gap-6 ${
                      view === 'grid' 
                        ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5'
                        : 'grid-cols-1 md:grid-cols-2'
                    }`}>
                      {animeList.map(anime => <AnimeCard key={anime._id} anime={anime} />)}
                    </div>

                    <Pagination
                      currentPage={pagination.currentPage}
                      totalPages={pagination.totalPages}
                      totalResults={pagination.totalResults}
                      onPageChange={handlePageChange}
                    />
                  </>
                ) : (
                  <div className="text-center py-16 bg-[#18181B] rounded-xl border border-gray-700/50">
                    <div className="max-w-md mx-auto">
                      <svg className="w-16 h-16 text-gray-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      <h3 className="text-xl font-semibold text-white mb-2">Koi anime nahi mila</h3>
                      <p className="text-gray-400 mb-4">Aapke search criteria se milta julta koi anime nahi mila.</p>
                      <button 
                        onClick={() => dispatchFilters({ type: 'CLEAR_FILTERS' })} 
                        className="mt-6 px-6 py-3 bg-[#E50914] hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
                      >
                        Filters Hatayein
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

const FilterSidebar = ({ filters, dispatchFilters, genres, onSearch, isLoading }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <aside className={`transition-all duration-300 ${isCollapsed ? 'w-16' : 'w-full lg:w-80'} flex-shrink-0`}>
      <div className="sticky top-24 bg-[#18181B] rounded-xl border border-gray-700/50 overflow-hidden">
        <div className="p-4 border-b border-gray-700/50 flex items-center justify-between">
          <h2 className={`font-bold text-white ${isCollapsed ? 'hidden' : 'text-xl'}`}>Filters</h2>
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="lg:hidden p-2 hover:bg-gray-700/50 rounded-lg transition-colors"
            aria-label={isCollapsed ? "Expand filters" : "Collapse filters"}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>

        {!isCollapsed && (
          <div className="p-4 space-y-0">
            <FilterSection title="Search">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Anime titles search karein..."
                  value={filters.searchTerm}
                  onChange={(e) => dispatchFilters({ type: 'SET_SEARCH_TERM', payload: e.target.value })}
                  className="w-full bg-gray-800/50 border border-gray-600 rounded-lg py-3 px-4 pr-10 focus:outline-none focus:ring-2 focus:ring-[#E50914] focus:border-transparent text-white placeholder-gray-400"
                />
                <button
                  onClick={onSearch}
                  disabled={isLoading}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50"
                  aria-label="Search anime"
                >
                  {isLoading ? <LoadingSpinner size="sm" /> : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  )}
                </button>
              </div>
            </FilterSection>

            <FilterSection title="Type">
              <div className="flex flex-wrap gap-2">
                {['All', 'TV', 'Movie', 'OVA', 'ONA', 'Special'].map(type => (
                  <button
                    key={type}
                    onClick={() => dispatchFilters({ type: 'SET_TYPE', payload: type })}
                    className={`px-3 py-2 text-sm rounded-lg transition-colors ${
                      filters.type === type
                        ? 'bg-[#E50914] text-white'
                        : 'bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 border border-gray-600'
                    }`}
                    aria-pressed={filters.type === type}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </FilterSection>

            <FilterSection title="Status">
              <div className="flex flex-wrap gap-2">
                {['All', 'Finished Airing', 'Currently Airing', 'Not yet aired'].map(status => (
                  <button
                    key={status}
                    onClick={() => dispatchFilters({ type: 'SET_STATUS', payload: status })}
                    className={`px-3 py-2 text-sm rounded-lg transition-colors ${
                      filters.status === status
                        ? 'bg-[#E50914] text-white'
                        : 'bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 border border-gray-600'
                    }`}
                    aria-pressed={filters.status === status}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </FilterSection>

            <FilterSection title="Saal">
              <input
                type="number"
                placeholder="e.g. 2024"
                min="1960"
                max={new Date().getFullYear() + 1}
                value={filters.year}
                onChange={(e) => dispatchFilters({ type: 'SET_YEAR', payload: e.target.value })}
                className="w-full bg-gray-800/50 border border-gray-600 rounded-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-[#E50914] text-white placeholder-gray-400"
                aria-label="Filter by year"
              />
            </FilterSection>

            <FilterSection title="Minimum Score">
              <div className="space-y-2">
                <input
                  type="range"
                  min="0"
                  max="10"
                  step="0.1"
                  value={filters.score}
                  onChange={(e) => dispatchFilters({ type: 'SET_SCORE', payload: parseFloat(e.target.value) })}
                  className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-[#E50914]"
                  aria-label="Filter by minimum score"
                />
                <div className="flex justify-between text-sm text-gray-400">
                  <span>0</span>
                  <span className="font-semibold text-white">{filters.score.toFixed(1)}</span>
                  <span>10</span>
                </div>
              </div>
            </FilterSection>

            <FilterSection title="Genres" collapsible>
              <div className="space-y-3 max-h-64 overflow-y-auto custom-scrollbar">
                <div className="flex flex-wrap gap-2">
                  {genres.slice(0, 20).map(({ name }) => (
                    <GenreTag
                      key={name}
                      genre={name}
                      isSelected={filters.genres.includes(name)}
                      onClick={() => dispatchFilters({ type: 'TOGGLE_GENRE', payload: name })}
                    />
                  ))}
                </div>
                {genres.length > 20 && (
                  <details className="group">
                    <summary className="cursor-pointer text-[#E50914] hover:text-red-400 text-sm">
                      Show all genres ({genres.length - 20} more)
                    </summary>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {genres.slice(20).map(({ name }) => (
                        <GenreTag
                          key={name}
                          genre={name}
                          isSelected={filters.genres.includes(name)}
                          onClick={() => dispatchFilters({ type: 'TOGGLE_GENRE', payload: name })}
                        />
                      ))}
                    </div>
                  </details>
                )}
              </div>
            </FilterSection>

            <div className="pt-4">
              <button
                onClick={() => dispatchFilters({ type: 'CLEAR_FILTERS' })}
                className="w-full px-4 py-2 bg-gray-700/50 hover:bg-gray-600/50 text-gray-300 rounded-lg transition-colors border border-gray-600"
              >
                Remove All Filters
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

const ViewToggle = ({ view, setView }) => (
  <div className="flex items-center bg-gray-800/50 rounded-lg p-1 border border-gray-600">
    <button
      onClick={() => setView('grid')}
      className={`p-2 rounded-md transition-colors ${
        view === 'grid' ? 'bg-[#E50914] text-white' : 'text-gray-400 hover:text-gray-200'
      }`}
      title="Grid View"
      aria-label="Change to grid view"
    >
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
      </svg>
    </button>
    <button
      onClick={() => setView('list')}
      className={`p-2 rounded-md transition-colors ${
        view === 'list' ? 'bg-[#E50914] text-white' : 'text-gray-400 hover:text-gray-200'
      }`}
      title="List View"
      aria-label="Change to list view"
    >
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
      </svg>
    </button>
  </div>
);

export default dynamic(() => Promise.resolve(AnimeListPage), {
  ssr: false,
  loading: () => (
    <div className="bg-[#0B0B0B] min-h-screen flex items-center justify-center">
      <div className="flex items-center gap-3">
        <div className="animate-spin rounded-full border-2 border-gray-300 border-t-[#E50914] w-8 h-8"></div>
        <span className="text-gray-400">Loading...</span>
      </div>
    </div>
  )
});
