"use client";
import React, { useState, useEffect, useMemo, useCallback, useReducer, useRef } from 'react';
import { Star, Play, Plus, Search, Menu, X } from 'lucide-react';

// --- MOCKED IMPORTS & COMPONENTS ---
// NOTE: These are placeholders to fix compilation errors in a standard React environment.
// In a Next.js project, you would use the original imports.

// A more realistic mock for useProfileStore that reads from localStorage
const useProfileStore = () => {
  const [profile, setProfile] = useState({
    isLoggedIn: false,
    user: null,
    token: null,
    favorites: [],
    watchlist: [],
  });

  useEffect(() => {
    try {
      const storedProfile = localStorage.getItem('profile-storage');
      if (storedProfile) {
        const parsedData = JSON.parse(storedProfile);
        if (parsedData && parsedData.state) {
          setProfile(prev => ({
            ...prev,
            isLoggedIn: parsedData.state.isLoggedIn || false,
            user: parsedData.state.user || null,
            token: parsedData.state.token || null,
          }));
        }
      }
    } catch (error) {
      console.error("Failed to parse profile from localStorage", error);
    }
  }, []);

  const logout = () => {
      try {
          const storedProfile = localStorage.getItem('profile-storage');
          if (storedProfile) {
              const parsedData = JSON.parse(storedProfile);
              parsedData.state.isLoggedIn = false;
              parsedData.state.user = null;
              parsedData.state.token = null;
              localStorage.setItem('profile-storage', JSON.stringify(parsedData));
              setProfile({ isLoggedIn: false, user: null, token: null, favorites: [], watchlist: [] });
              if (typeof window !== 'undefined') {
                window.location.reload();
              }
          }
      } catch (error) {
          console.error("Failed to logout", error);
      }
  };

  return {
    ...profile,
    logout,
    toggleFavorites: async (id) => console.log(`(Mock) Toggling favorite for ${id}`),
    toggleWatchlist: async (id) => console.log(`(Mock) Toggling watchlist for ${id}`),
  };
};


// Mock for useRouter
const useRouter = () => {
    return {
        push: (path) => {
            if (typeof window !== 'undefined') {
                 window.location.href = path;
            }
        }
    };
};

// Mock for Link component (uses simple anchor tag)
const Link = ({ href, children, ...props }) => <a href={href} {...props}>{children}</a>;

// FIX: Renamed the mock component to avoid conflict with next/image linter rules.
// This component now uses a standard <img> tag.
const CustomImage = ({ src, alt, width, height, className, onError, ...props }) => (
  <img
    src={src}
    alt={alt}
    width={width}
    height={height}
    className={className}
    onError={onError}
    {...props}
    style={{ objectFit: 'cover' }} // removed forced width/height 100%
  />
);

// --- MODIFIED Login Component ---
const Login = () => {
  const { isLoggedIn, user, logout } = useProfileStore();
  const router = useRouter();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Use the existing custom hook to close dropdown on outside click
  useClickOutside(dropdownRef, () => {
    if (isDropdownOpen) {
      setIsDropdownOpen(false);
    }
  });

  if (isLoggedIn && user) {
    return (
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setIsDropdownOpen(!isDropdownOpen)} // Toggle dropdown visibility
          className="flex items-center gap-2 text-white hover:text-gray-300 transition-colors"
          aria-haspopup="true"
          aria-expanded={isDropdownOpen}
        >
          <CustomImage
            src={user.profilePicture || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.username)}&background=E50914&color=fff`}
            alt={user.username}
            width={32}
            height={32}
            className="w-11 h-11 rounded-full border-2 border-gray-600"
          />
          <span className="hidden sm:inline text-sm font-medium">{user.username}</span>
        </button>

        {/* The Dropdown Menu */}
        {isDropdownOpen && (
          <div className="absolute right-0 mt-2 w-48 bg-[#18181B] border border-gray-700 rounded-lg shadow-xl z-50 py-1">
            <button
              onClick={() => {
                router.push('/my-profile');
                setIsDropdownOpen(false);
              }}
              className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-700/50 hover:text-white transition-colors"
            >
              Profile
            </button>
            <div className="border-t border-gray-700 my-1"></div>
            <button
              onClick={() => {
                logout();
                setIsDropdownOpen(false);
              }}
              className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-gray-700/50 hover:text-red-300 transition-colors"
            >
              Logout
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <button onClick={() => router.push('/login')} className="px-4 py-2 bg-[#E50914] text-white rounded-lg text-sm hover:bg-red-700 transition-colors">
      Login
    </button>
  );
};

// API Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://sakuratv-backend.onrender.com/api';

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
    <Skeleton className="w-full aspect-[2/3]" />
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

// --- UPDATED --- Anime Hover Popup Component
const AnimeHoverPopup = ({ anime, onAnimeClick }) => {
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
                <button className="p-2 rounded-lg transition-colors bg-gray-800/80 hover:bg-gray-700/80 border border-gray-600" title="Add to Watchlist">
                    <Plus className="w-5 h-5" />
                </button>
            </div>
        </div>
    );
};

// --- UPDATED --- Anime Card with Hover Logic
const AnimeCard = ({ anime, onAnimeClick }) => {
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [popupStyle, setPopupStyle] = useState({});
  const hoverTimeoutRef = useRef(null);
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
    if (typeof window !== 'undefined' && window.innerWidth < 1024) return;
    hoverTimeoutRef.current = setTimeout(() => {
        if (cardRef.current) {
            const rect = cardRef.current.getBoundingClientRect();
            const popupWidth = 288; // Corresponds to w-72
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
    clearTimeout(hoverTimeoutRef.current);
    setIsHovered(false);
  };

  return (
    <div
        ref={cardRef}
        className="relative"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
    >
      <div className="group bg-[#18181B] rounded-xl overflow-hidden border border-gray-700/30 hover:border-gray-600/50 transition-all duration-300 hover:shadow-xl hover:shadow-black/20 transform hover:-translate-y-1">
        <div className="aspect-[2/3] relative overflow-hidden">
          <CustomImage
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
        className={`absolute w-72 z-50 transition-all duration-200 ease-out ${isHovered ? 'scale-105 opacity-100' : 'scale-100 opacity-0 pointer-events-none'}`}
        style={popupStyle}
      >
        <AnimeHoverPopup anime={anime} onAnimeClick={onAnimeClick} />
      </div>
    </div>
  );
};

// --- FIXED --- Pagination Component
const Pagination = ({ currentPage, totalPages, onPageChange, totalResults }) => {
  const getVisiblePages = () => {
    const delta = 2;
    const range = [];
    const rangeWithDots = [];

    // Only show page numbers if there are pages to show
    if (totalPages > 1) {
        for (let i = Math.max(2, currentPage - delta); i <= Math.min(totalPages - 1, currentPage + delta); i++) {
            range.push(i);
        }

        if (currentPage - delta > 2) {
            rangeWithDots.push(1, '...');
        } else {
            rangeWithDots.push(1);
        }

        rangeWithDots.push(...range);

        if (currentPage + delta < totalPages - 1) {
            rangeWithDots.push('...', totalPages);
        } else if (currentPage < totalPages) {
            rangeWithDots.push(totalPages);
        }
    }
    
    // Ensure unique values, especially for small totalPages
    return [...new Set(rangeWithDots)];
  };

  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8" role="navigation" aria-label="Pagination">
      <div className="text-sm text-gray-400">
        showing {Math.min((currentPage - 1) * 20 + 1, totalResults)} to {Math.min(currentPage * 20, totalResults)} of {totalResults}
      </div>
      {/* CHANGE: Added flex-wrap and justify-center to prevent overflow on small screens */}
      <nav className="flex items-center justify-center flex-wrap gap-2">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="px-3 py-2 rounded-md bg-gray-800 hover:bg-[#E50914] disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-white text-sm"
          aria-label="Go to previous page"
        >
          Pichla
        </button>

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

// Enhanced Search Component with dropdown results
const HeaderSearchBar = ({ onResultClick }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef(null);
  const router = useRouter();
  const { token } = useProfileStore();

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
      const params = new URLSearchParams({ q: query, limit: '6' });
      const headers = {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      };
      const response = await fetch(`${API_BASE_URL}/anime/search?${params}`, { headers });
      if(!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Search request failed' }));
        throw new Error(errorData.message);
      }
      const data = await response.json();
      setSearchResults(data.results || []);
      setShowResults(true);
    } catch (error) {
      console.error('Search failed:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, [token]);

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
      router.push(`/Search?search=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  const handleViewAllResults = () => {
    if (searchTerm.trim()) {
      setShowResults(false);
      router.push(`/Search?search=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  return (
    <div className="relative flex-1 max-w-md mx-auto md:mx-4" ref={searchRef}>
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
                      <CustomImage
                        src={anime.image_url || 'https://placehold.co/48x64/1a1a1a/666666?text=?'}
                        alt={anime.title_english || anime.title}
                        width={48}
                        height={64}
                        className="w-full h-full object-cover"
                        onError={(e) => { e.currentTarget.src = 'https://placehold.co/48x64/1a1a1a/666666?text=?'; }}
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

              {searchResults.length >= 6 && (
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
              <p>No anime found for &quot;{searchTerm}&quot;</p>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};

// Header Component
const Header = ({ onAnimeClick }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="bg-black/50 backdrop-blur-sm sticky top-0 z-50 border-b border-gray-800">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="text-2xl font-bold text-[#E50914] hover:text-red-400 transition-colors flex-shrink-0">
            sakuraTV
          </Link>

          <div className="hidden md:flex items-center gap-6 flex-1">
            <nav className="flex items-center gap-6">
              <Link href="/" className="text-gray-300 hover:text-white transition-colors">Home</Link>
              <Link href="/Search" className="text-[#E50914] font-medium">Browse</Link>
              <Link href="/my-profile" className="text-gray-300 hover:text-white transition-colors">Profile</Link>
            </nav>
            <HeaderSearchBar onResultClick={onAnimeClick} />
          </div>

          <div className="flex items-center gap-4">
            <Link href="/Search" className="md:hidden text-gray-400 hover:text-white p-2 rounded-md hover:bg-gray-700/50 transition-colors">
              <Search className="w-5 h-5" />
            </Link>
            <Link href="/community" className="hidden sm:block text-gray-400 hover:text-white text-sm transition-colors">
              community
            </Link>
            <Login />
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 text-gray-400 hover:text-white transition-colors"
              aria-label="Toggle mobile menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-gray-700 py-4">
            <div className="space-y-4">
              <HeaderSearchBar onResultClick={onAnimeClick} />
              <nav className="flex flex-col space-y-1 px-2">
                <Link href="/" className="block px-2 py-2 rounded text-gray-300 hover:text-white hover:bg-gray-700/50" onClick={() => setIsMobileMenuOpen(false)}>
                  Home
                </Link>
                <Link href="/Search" className="block px-2 py-2 rounded text-[#E50914] font-medium bg-gray-700/50" onClick={() => setIsMobileMenuOpen(false)}>
                  Browse
                </Link>
                <Link href="/my-profile" className="block px-2 py-2 rounded text-gray-300 hover:text-white hover:bg-gray-700/50" onClick={() => setIsMobileMenuOpen(false)}>
                  Profile
                </Link>
                <Link href="/community" className="block px-2 py-2 rounded text-gray-300 hover:text-white hover:bg-gray-700/50" onClick={() => setIsMobileMenuOpen(false)}>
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

// --- UPDATED & FIXED Mobile Anime Details Popup ---
const MobileAnimePopup = ({ anime, onClose, onWatchNow }) => {
    const popupRef = useRef(null);
    useClickOutside(popupRef, onClose);

    // FIX: Moved useEffect hook before the early return to respect the Rules of Hooks.
    // The effect now depends on the `anime` prop to conditionally apply styles.
    useEffect(() => {
        if (anime) {
            const originalStyle = window.getComputedStyle(document.body).overflow;
            document.body.style.overflow = 'hidden';
            return () => {
                document.body.style.overflow = originalStyle;
            };
        }
    }, [anime]); // Re-run the effect when the anime prop changes.

    if (!anime) return null;

    const synopsis = anime.background || 'No synopsis available.';

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
            <div 
                ref={popupRef} 
                className="w-full max-w-full sm:max-w-sm bg-gradient-to-br from-[#1c1c1f] to-[#121212] border-t-2 sm:border-2 border-[#E50914]/50 rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[85vh] flex flex-col animate-slide-up-fade"
            >
                {/* Header with CustomImage and Close Button (non-scrollable) */}
                <div className="relative h-48 sm:h-56 rounded-t-2xl overflow-hidden flex-shrink-0">
                     <CustomImage
                        src={anime.image_url || 'https://placehold.co/400x225/1a1a1a/666666?text=Anime'}
                        alt={anime.title_english || anime.title}
                        width={400}
                        height={225}
                        className="w-full h-full object-cover"
                        onError={(e) => { e.currentTarget.src = 'https://placehold.co/400x225/1a1a1a/666666?text=Anime'; }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#18181B] via-[#18181B]/70 to-transparent" />
                    <button onClick={onClose} className="absolute top-4 right-4 bg-black/60 p-2 rounded-full text-white hover:bg-black/80 transition-colors z-10" aria-label="Close popup">
                        <X className="w-5 h-5" />
                    </button>
                    <div className="absolute bottom-0 left-0 p-4 w-full">
                         <h3 className="font-bold text-xl text-white line-clamp-2">{anime.title_english || anime.title}</h3>
                    </div>
                </div>

                {/* --- KEPT AS PER REQUEST --- Scrollable Content Area */}
                {/* This div now grows to fill available space and scrolls internally */}
                <div className="p-4 flex-1 overflow-y-auto custom-scrollbar">
                    <div className="flex items-center gap-2 text-xs text-gray-400 mb-4 flex-wrap">
                        {anime.score && (
                            <div className="flex items-center gap-1 text-yellow-400 font-semibold">
                                <Star className="w-3.5 h-3.5 fill-current" />
                                <span>{anime.score}</span>
                            </div>
                        )}
                        {anime.score && <span className="text-gray-600">•</span>}
                        <span className="bg-gray-700/50 px-2 py-0.5 rounded text-gray-300">{anime.type}</span>
                        <span className="text-gray-600">•</span>
                        <span>{anime.episodes || '?'} Ep</span>
                        {anime.status && <><span className="text-gray-600">•</span><span className="capitalize">{anime.status.replace(/_/g, ' ')}</span></>}
                    </div>

                    <p className="text-sm text-gray-300 mb-4">
                        {synopsis}
                    </p>
                    
                    {Array.isArray(anime.genre) && anime.genre.length > 0 && (
                         <div className="flex flex-wrap gap-1.5 mb-2">
                            {anime.genre.map(g => (
                                <span key={g} className="text-xs bg-gray-700/50 px-2 py-1 rounded-full">{g}</span>
                            ))}
                        </div>
                    )}
                </div>
                
                {/* Action Buttons Footer (non-scrollable) */}
                <div className="flex items-center gap-3 p-4 border-t border-gray-700/50 flex-shrink-0">
                    <button
                        onClick={onWatchNow}
                        className="flex-1 bg-[#E50914] hover:bg-red-700 text-white px-4 py-2.5 rounded-lg font-semibold flex items-center justify-center gap-2 transition-transform duration-200 transform hover:scale-105"
                    >
                        <Play className="w-4 h-4" />
                        Watch Now
                    </button>
                    <button className="p-2.5 rounded-lg transition-colors bg-gray-800/80 hover:bg-gray-700/80 border border-gray-600" title="Add to Watchlist">
                        <Plus className="w-5 h-5" />
                    </button>
                </div>
            </div>
        </div>
    );
};


// Main Component
function AnimeListPage() {
  const [animeList, setAnimeList] = useState([]);
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [initialLoad, setInitialLoad] = useState(true);
  const router = useRouter();
  // NEW: State for mobile popup
  const [selectedAnimeForMobile, setSelectedAnimeForMobile] = useState(null);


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

  // MODIFIED: Handle clicks for mobile popup and desktop navigation
  const handleAnimeClick = (anime) => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setSelectedAnimeForMobile(anime);
    } else if (anime?._id) {
        router.push(`/anime-detail?id=${anime._id}`);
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
        <Header onAnimeClick={handleAnimeClick} />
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
        /* --- FIX: Added global styles to prevent overflow and ensure proper box-sizing --- */
        html, body {
          max-width: 100%;
          overflow-x: hidden;
        }
        * {
          box-sizing: border-box;
        }
        body {
          background-color: #0B0B0B;
        }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #2d2d2d; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #555; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #777; }
        .line-clamp-1 { display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
        .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .line-clamp-4 { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
        
        /* NEW: Styles for the mobile popup animation */
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out forwards;
        }

        @keyframes slide-up-fade {
          from {
            opacity: 0;
            transform: translateY(40px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @media (max-width: 640px) {
          @keyframes slide-up-fade {
            from {
              opacity: 0;
              transform: translateY(100%);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
        }
        .animate-slide-up-fade {
          animation: slide-up-fade 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      <Header onAnimeClick={handleAnimeClick} />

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
                      {animeList.map(anime => <AnimeCard key={anime._id} anime={anime} onAnimeClick={handleAnimeClick} />)}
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
      
      {/* NEW: Render the Mobile Anime Details Popup when an anime is selected */}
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
        />
      )}
    </div>
  );
}

// --- UPDATED: Sidebar component to remove internal scrollbar ---
const FilterSidebar = ({ filters, dispatchFilters, genres, onSearch, isLoading }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <aside className={`transition-all duration-300 ${isCollapsed ? 'w-16' : 'w-full lg:w-80'} flex-shrink-0`}>
      {/* --- CHANGE: Removed sticky and top-24 classes to allow the sidebar to scroll with the page. --- */}
      <div className="bg-[#18181B] rounded-xl border border-gray-700/50 flex flex-col">
        {/* Header - Not scrollable */}
        <div className="p-4 border-b border-gray-700/50 flex items-center justify-between flex-shrink-0">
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

        {/* --- CHANGE: Removed 'overflow-y-auto' and 'flex-grow'. The container will now expand naturally with the page. --- */}
        {!isCollapsed && (
          <div>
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
                <div className="space-y-3">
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

export default AnimeListPage;
