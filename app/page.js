'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  Play, Star, Calendar, Clock, Eye, ChevronRight, Search, Filter,
  TrendingUp, Bookmark, Share2, Download, Settings, User, Bell,
  Menu, X, Plus, AlertCircle, Heart, BookmarkIcon
} from 'lucide-react';
import Login from "./login/page";
import { getAuthToken } from '@/lib/profileStore';

// API Service Layer for backend integration with enhanced error handling and retries
class ApiService {
  static baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

  /**
   * Performs a fetch request with authentication and error handling.
   * @param {string} endpoint The API endpoint to request.
   * @param {object} options Fetch options.
   * @returns {Promise<object>} The response data.
   */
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
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return data.results || data;
      } catch (error) {
        console.error(`API request failed on attempt ${retries + 1}:`, error);
        retries++;
        // Implement exponential backoff
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, retries) * 100));
      }
    }

    throw new Error('Max retries exceeded. Failed to fetch data.');
  }

  static async searchAnime(query, filters = {}) {
    const params = new URLSearchParams({
      q: query || '', // Ensure query is a string
      genre: filters.genre || '',
      year: filters.year || '',
      type: filters.type || '',
      status: filters.status || '',
      page: filters.page || 1,
      limit: filters.limit || 20
    });
    return this.request(`/anime/search?${params.toString()}`);
  }

  static async getGenres() {
    return this.request('/anime/genres');
  }

  static async getTrending(page = 1, limit = 18) {
    return this.request(`/anime/trending?page=${page}&limit=${limit}`);
  }

  static async getLatest(page = 1, limit = 18) {
    return this.request(`/anime/latest?page=${page}&limit=${limit}`);
  }

  static async getTopRated(page = 1, limit = 18) {
    return this.request(`/anime/top-rated?page=${page}&limit=${limit}`);
  }

  static async getPopular(page = 1, limit = 18) {
    return this.request(`/anime/popular?page=${page}&limit=${limit}`);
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

const AnimeCard = ({ anime, onAnimeClick }) => {
  const [imageError, setImageError] = useState(false);
  const {
    _id,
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

  return (
    <div className="group relative bg-[#18181B] rounded-xl overflow-hidden border border-gray-700/30 hover:border-gray-600/50 transition-all duration-300 hover:shadow-xl hover:shadow-black/20 transform hover:-translate-y-1">
      <div className="aspect-[2/3] relative overflow-hidden">
        <Image
          src={imageError ? 'https://placehold.co/400x600/1a1a1a/666666?text=No+Image' : image_url}
          alt={title_english || title || 'Anime cover image'}
          width={400}
          height={600}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          onError={handleImageError}
        />

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Play button */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
          <button
            onClick={(e) => { e.stopPropagation(); onAnimeClick(anime); }}
            className="bg-[#E50914]/90 backdrop-blur-sm hover:bg-[#E50914] text-white p-4 rounded-full transition-all duration-300 transform scale-0 group-hover:scale-100"
            aria-label={`Watch ${title_english || title}`}
          >
            <Play className="w-6 h-6" />
          </button>
        </div>

        {/* Status badge */}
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

        {/* Episode count */}
        <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <span className="bg-black/80 backdrop-blur-sm text-white px-2 py-1 rounded-full text-xs font-medium">
            {episodes || '?'} EP
          </span>
        </div>
      </div>

      <div className="p-4">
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

        {Array.isArray(genre) && genre.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {genre.slice(0, 3).map((g, idx) => (
              <span key={idx} className="px-2 py-1 bg-gray-700/30 text-gray-300 text-xs rounded">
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

      {/* Click overlay */}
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
  );
};

// Enhanced Search Component with dropdown results
const HeaderSearchBar = ({ onResultClick }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef(null);
  const router = useRouter();
  
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  useClickOutside(searchRef, () => setShowResults(false));

  const performSearch = useCallback(async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    setIsSearching(true);
    try {
      const results = await ApiService.searchAnime(query, { limit: 6 });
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

  const handleInputChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleResultClick = (anime) => {
    setSearchTerm('');
    setShowResults(false);
    onResultClick(anime);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      setShowResults(false);
      router.push(`/anime-list?search=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  const handleViewAllResults = () => {
    if (searchTerm.trim()) {
      setShowResults(false);
      router.push(`/anime-list?search=${encodeURIComponent(searchTerm.trim())}`);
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

      {/* Search Results Dropdown */}
      {showResults && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#18181B] border border-gray-700 rounded-lg shadow-xl z-50 max-h-96 overflow-hidden">
          {searchResults.length > 0 ? (
            <>
              <div className="max-h-80 overflow-y-auto">
                {searchResults.map((anime) => (
                  <div
                    key={anime._id}
                    onClick={() => handleResultClick(anime)}
                    className="flex items-center gap-3 p-3 hover:bg-gray-700/50 cursor-pointer transition-colors border-b border-gray-700/50 last:border-b-0"
                  >
                    <div className="w-12 h-16 flex-shrink-0 rounded overflow-hidden bg-gray-700">
                      <Image
                        src={anime.image_url || 'https://placehold.co/48x64/1a1a1a/666666?text=?'}
                        alt={anime.title_english || anime.title}
                        width={48}
                        height={64}
                        className="w-full h-full object-cover"
                        onError={(e) => { e.target.src = 'https://placehold.co/48x64/1a1a1a/666666?text=?'; }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-white font-medium line-clamp-1 mb-1">
                        {anime.title_english || anime.title}
                      </h4>
                      <div className="flex items-center gap-2 text-xs text-gray-400">
                        <span>{anime.type}</span>
                        <span>•</span>
                        <span>{anime.aired_from_year}</span>
                        {anime.score && (
                          <>
                            <span>•</span>
                            <div className="flex items-center gap-1">
                              <StarIcon className="w-3 h-3 text-yellow-500" />
                              <span className="text-yellow-500">{anime.score}</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              {searchResults.length === 6 && (
                <button
                  onClick={handleViewAllResults}
                  className="w-full p-3 bg-[#E50914] hover:bg-red-700 text-white font-medium transition-colors"
                >
                  View All Results
                </button>
              )}
            </>
          ) : searchTerm && !isSearching ? (
            <div className="p-4 text-center text-gray-400">
              <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No anime found for "{searchTerm}"</p>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};

// Enhanced Header Component with integrated search
const Header = ({ onAnimeClick }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="bg-black/50 backdrop-blur-sm sticky top-0 z-50 border-b border-gray-800">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="text-2xl font-bold text-[#E50914] hover:text-red-400 transition-colors flex-shrink-0">
            sakuraTV
          </Link>

          {/* Desktop Navigation & Search */}
          <div className="hidden md:flex items-center gap-6 flex-1">
            <nav className="flex items-center gap-6">
              <Link href="/" className="text-[#E50914] font-medium">Home</Link>
              <Link href="/anime-list" className="text-gray-300 hover:text-white transition-colors">Browse</Link>
              <Link href="/my-profile" className="text-gray-300 hover:text-white transition-colors">Profile</Link>
            </nav>
            
            {/* Search Bar */}
            <HeaderSearchBar onResultClick={onAnimeClick} />
          </div>

          {/* Right side actions */}
          <div className="flex items-center gap-4">
            {/* Mobile search icon */}
            <Link href="/anime-list" className="md:hidden text-gray-400 hover:text-white p-2 rounded-md hover:bg-gray-700/50 transition-colors">
              <Search className="w-5 h-5" />
            </Link>
            
            <Link href="/community" className="hidden sm:block text-gray-400 hover:text-white text-sm transition-colors">
              community
            </Link>
            
            <Login />

            {/* Mobile menu button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 text-gray-400 hover:text-white transition-colors"
              aria-label="Toggle mobile menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-gray-700 py-4">
            <div className="space-y-4">
              {/* Mobile Search */}
              <HeaderSearchBar onResultClick={onAnimeClick} />
              
              {/* Mobile Navigation */}
              <nav className="flex flex-col space-y-3">
                <Link href="/" className="text-[#E50914] font-medium" onClick={() => setIsMobileMenuOpen(false)}>
                  Home
                </Link>
                <Link href="/anime-list" className="text-gray-300 hover:text-white transition-colors" onClick={() => setIsMobileMenuOpen(false)}>
                  Browse
                </Link>
                <Link href="/my-profile" className="text-gray-300 hover:text-white transition-colors" onClick={() => setIsMobileMenuOpen(false)}>
                  Profile
                </Link>
                <Link href="/community" className="text-gray-300 hover:text-white transition-colors" onClick={() => setIsMobileMenuOpen(false)}>
                  Community
                </Link>
              </nav>
            </div>
          </div>
        )}
      </div>
    </header>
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

  const fetchAnimeForTab = useCallback(async (tab, page) => {
    setLoading(true);
    let newData = [];
    try {
      switch (tab) {
        case 'trending': newData = await ApiService.getTrending(page); break;
        case 'latest': newData = await ApiService.getLatest(page); break;
        case 'topRated': newData = await ApiService.getTopRated(page); break;
        case 'popular': newData = await ApiService.getPopular(page); break;
        default: break;
      }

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

  useEffect(() => {
    const fetchInitialData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [trending, latest, topRated, popular] = await Promise.all([
          ApiService.getTrending(1),
          ApiService.getLatest(1),
          ApiService.getTopRated(1),
          ApiService.getPopular(1)
        ]);
        setAnimeData({ trending, latest, topRated, popular });
      } catch (err) {
        setError('Failed to load initial anime data. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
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

  const handleAnimeClick = (anime) => {
    if (anime?._id) {
      router.push(`/anime-detail?id=${anime._id}`);
    }
  };

  const currentData = animeData[activeTab] || [];
  // Use the first popular anime as the featured one
  const featuredAnime = animeData.popular[0];

  if (loading && Object.values(animeData).every(arr => arr.length === 0)) {
    return (
      <div className="bg-[#0B0B0B] min-h-screen text-gray-300">
        <style jsx global>{`
          .line-clamp-1 { display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
          .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
          .line-clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
        `}</style>

        <Header onAnimeClick={handleAnimeClick} />

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Featured skeleton */}
          <div className="relative h-[60vh] md:h-[500px] overflow-hidden rounded-2xl mb-12">
            <Skeleton className="w-full h-full" />
          </div>

          {/* Tab skeleton */}
          <div className="mb-8">
            <div className="flex items-center gap-8 border-b border-gray-800">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-6 w-20 mb-4" />
              ))}
            </div>
          </div>

          {/* Cards skeleton */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
            {[...Array(12)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0B0B0B] min-h-screen text-gray-300">
      <style jsx global>{`
        .line-clamp-1 { display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
        .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .line-clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
      `}</style>

      <Header onAnimeClick={handleAnimeClick} />

      {/* Featured Section */}
      {featuredAnime && (
        <section className="relative h-[60vh] md:h-[500px] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B0B0B] via-[#0B0B0B]/80 to-transparent z-10" />
          <Image
            src={featuredAnime.image_url || 'https://placehold.co/1200x500/1a1a1a/666666?text=Featured+Anime'}
            alt={featuredAnime.title_english || featuredAnime.title || 'Featured Anime'}
            layout="fill"
            className="w-full h-full object-cover object-center"
            quality={100}
            priority={true}
            onError={(e) => { e.target.src = 'https://placehold.co/1200x500/1a1a1a/666666?text=Featured+Anime'; }}
          />
          <div className="absolute inset-0 z-20 flex items-center">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 w-full">
              <div className="max-w-md md:max-w-2xl">
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 text-white">
                  {featuredAnime.title_english || featuredAnime.title || 'Unknown Title'}
                </h1>
                <p className="text-gray-300 mb-6 leading-relaxed line-clamp-3 text-sm sm:text-base">
                  {featuredAnime.background || 'No description available.'}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-6">
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <StarIcon className="w-4 h-4 text-yellow-400" />
                    <span>{featuredAnime.score || 'N/A'}</span>
                  </div>
                  <span className="text-gray-400 hidden sm:inline">•</span>
                  <span className="text-sm text-gray-300">{featuredAnime.aired_from_year || 'N/A'}</span>
                  <span className="text-gray-400 hidden sm:inline">•</span>
                  <span className="text-sm text-gray-300">{featuredAnime.type || 'TV'}</span>
                  <span className="text-400 hidden sm:inline">•</span>
                  <span className="text-sm text-gray-300">{featuredAnime.episodes || '?'} Episodes</span>
                </div>
                <div className="flex items-center gap-2 sm:gap-4">
                  <button
                    onClick={() => handleAnimeClick(featuredAnime)}
                    className="bg-[#E50914] hover:bg-red-700 text-white px-4 py-2 sm:px-8 sm:py-3 rounded-lg font-medium flex items-center gap-2 transition-colors text-sm sm:text-base"
                  >
                    <Play className="w-5 h-5" />
                    Watch Now
                  </button>
                  <button className="bg-gray-800/80 hover:bg-gray-700/80 backdrop-blur-sm text-white px-4 py-2 sm:px-6 sm:py-3 rounded-lg font-medium flex items-center gap-2 transition-colors text-sm sm:text-base border border-gray-600">
                    <Bookmark className="w-5 h-5" />
                    Add to List
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-4 mb-8 text-red-400">
            <AlertCircle className="w-5 h-5 inline-block mr-2" /> {error}
          </div>
        )}

        {/* Tab Navigation */}
        <div className="mb-8 overflow-x-auto">
          <div className="flex items-center gap-4 md:gap-8 border-b border-gray-800 whitespace-nowrap">
            <button
              onClick={() => handleTabChange('trending')}
              className={`pb-4 px-1 font-medium transition-colors flex items-center gap-2 ${
                activeTab === 'trending'
                  ? 'text-[#E50914] border-b-2 border-[#E50914]'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              Trending
            </button>
            <button
              onClick={() => handleTabChange('latest')}
              className={`pb-4 px-1 font-medium transition-colors flex items-center gap-2 ${
                activeTab === 'latest'
                  ? 'text-[#E50914] border-b-2 border-[#E50914]'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Clock className="w-4 h-4" />
              Latest
            </button>
            <button
              onClick={() => handleTabChange('topRated')}
              className={`pb-4 px-1 font-medium transition-colors flex items-center gap-2 ${
                activeTab === 'topRated'
                  ? 'text-[#E50914] border-b-2 border-[#E50914]'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Star className="w-4 h-4" />
              Top Rated
            </button>
            <button
              onClick={() => handleTabChange('popular')}
              className={`pb-4 px-1 font-medium transition-colors flex items-center gap-2 ${
                activeTab === 'popular'
                  ? 'text-[#E50914] border-b-2 border-[#E50914]'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Eye className="w-4 h-4" />
              Popular
            </button>
          </div>
        </div>

        {/* Content */}
        {loading && currentData.length === 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
            {[...Array(12)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : currentData.length > 0 ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
              {currentData.map((anime) => (
                <AnimeCard key={anime._id} anime={anime} onAnimeClick={handleAnimeClick} />
              ))}
            </div>

            {/* Loading spinner for subsequent loads */}
            {loading && <LoadingSpinner />}

            {/* "See More" button */}
            {hasMore[activeTab] && !loading && (
              <div className="text-center mt-12">
                <button
                  onClick={loadMoreAnime}
                  className="px-8 py-3 bg-[#E50914] hover:bg-red-700 text-white rounded-lg transition-colors font-medium disabled:bg-gray-500"
                  disabled={loading}
                >
                  {loading ? 'Loading...' : 'See More'}
                </button>
              </div>
            )}

            {/* End of content message */}
            {!hasMore[activeTab] && !loading && (
              <div className="text-center mt-12 py-8 bg-[#18181B] rounded-xl border border-gray-700/50">
                <p className="text-gray-500">You've reached the end!</p>
                <button
                  onClick={() => router.push('/anime-list')}
                  className="mt-4 px-6 py-2 bg-[#E50914] hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
                >
                  Browse More Anime
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-16 bg-[#18181B] rounded-xl border border-gray-700/50">
            <div className="max-w-md mx-auto">
              <AlertCircle className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">No anime found</h3>
              <p className="text-gray-400 mb-6">No anime found for this category.</p>
              <button
                onClick={() => fetchAnimeForTab(activeTab, 1)}
                className="px-6 py-2 bg-[#E50914] hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
              >
                Try Again
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-[#18181B] border-t border-gray-800 mt-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-xl font-bold text-[#E50914] mb-4">sakuraTV</h3>
              <p className="text-gray-400 text-sm">Your ultimate destination for anime streaming.</p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Browse</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><Link href="/anime-list" className="hover:text-white transition-colors">All Anime</Link></li>
                <li><Link href="/anime-list?type=Movie" className="hover:text-white transition-colors">Movies</Link></li>
                <li><Link href="/anime-list?status=Currently Airing" className="hover:text-white transition-colors">Currently Airing</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Community</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><Link href="/forum" className="hover:text-white transition-colors">Forum</Link></li>
                <li><Link href="/reviews" className="hover:text-white transition-colors">Reviews</Link></li>
                <li><Link href="/news" className="hover:text-white transition-colors">News</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Support</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><Link href="/help" className="hover:text-white transition-colors">Help Center</Link></li>
                <li><Link href="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
                <li><Link href="/feedback" className="hover:text-white transition-colors">Feedback</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center">
            <p className="text-gray-500 text-sm">© 2025 sakuraTV. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
