"use client";
import React, { useState, useEffect, useMemo, useCallback, useReducer, useRef, Suspense } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { Star, Play, Plus, Search, Menu, X, Share2, Bookmark, Heart, AlertCircle } from 'lucide-react';
import Header from '@/components/Header'; // Import the shared Header
import { useSearchParams, useRouter } from 'next/navigation'; // Import useSearchParams and useRouter

// --- API Service for backend communication ---
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://sakuratv-backend.onrender.com/api';

const apiService = {
  request: async (endpoint, options = {}) => {
    let token = null;
    if (typeof window !== 'undefined') {
        try {
            const storedProfile = localStorage.getItem('profile-storage');
            if (storedProfile) {
                const parsed = JSON.parse(storedProfile);
                token = parsed?.state?.token;
            }
        } catch (e) {
            console.error("Could not parse token from localStorage", e);
        }
    }

    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });

    if (!response.ok) {
        if (response.status === 204) return null; // Handle No Content success
        const errorData = await response.json().catch(() => ({ message: 'An unknown error occurred' }));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }
    if (response.status === 204) return null;
    return response.json();
  },

  addToWatchlist: (animeId) => apiService.request('/user/watchlist', {
    method: 'POST',
    body: JSON.stringify({ animeId }),
  }),

  removeFromWatchlist: (animeId) => apiService.request(`/user/watchlist/${animeId}`, {
    method: 'DELETE',
  }),

  addToFavorites: (animeId) => apiService.request('/user/favorites', {
    method: 'POST',
    body: JSON.stringify({ animeId }),
  }),

  removeFromFavorites: (animeId) => apiService.request(`/user/favorites/${animeId}`, {
    method: 'DELETE',
  }),
  
  getFullProfile: () => apiService.request('/user/full-profile'),
};

// --- Zustand-like Store for Profile Management ---
const useProfileStore = () => {
  const [profile, setProfile] = useState({
    isLoggedIn: false,
    user: null,
    token: null,
    favorites: [], // Will store anime IDs
    watchlist: [], // Will store anime IDs
  });
  
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
      setToast({ message, type, id: Date.now() });
      setTimeout(() => setToast(null), 3000);
  };

  // Load initial state from localStorage and fetch full profile
  useEffect(() => {
    let initialToken = null;
    try {
      const storedProfile = localStorage.getItem('profile-storage');
      if (storedProfile) {
        const parsedData = JSON.parse(storedProfile);
        if (parsedData && parsedData.state && parsedData.state.isLoggedIn) {
          setProfile(prev => ({
            ...prev,
            isLoggedIn: true,
            user: parsedData.state.user,
            token: parsedData.state.token,
          }));
          initialToken = parsedData.state.token;
        }
      }
    } catch (error) {
      console.error("Failed to parse profile from localStorage", error);
    }
    
    if (initialToken) {
        apiService.getFullProfile()
            .then(data => {
                if (data.success) {
                    setProfile(prev => ({
                        ...prev,
                        watchlist: data.watchlist.map(item => item._id),
                        favorites: data.favorites.map(item => item._id),
                    }));
                }
            })
            .catch(err => console.error("Failed to fetch full profile:", err));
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
  
  const toggleWatchlist = async (animeId) => {
    if (!profile.isLoggedIn) {
        showToast("Please log in to manage your watchlist.", "error");
        return;
    }
    const isInWatchlist = profile.watchlist.includes(animeId);
    const originalWatchlist = [...profile.watchlist];
    
    // Optimistic update
    setProfile(prev => ({
        ...prev,
        watchlist: isInWatchlist ? prev.watchlist.filter(id => id !== animeId) : [...prev.watchlist, animeId]
    }));

    try {
        if (isInWatchlist) {
            await apiService.removeFromWatchlist(animeId);
            showToast("Removed from watchlist", "success");
        } else {
            await apiService.addToWatchlist(animeId);
            showToast("Added to watchlist", "success");
        }
    } catch (error) {
        console.error("Watchlist toggle failed:", error);
        showToast(`Error: ${error.message}`, "error");
        // Revert on failure
        setProfile(prev => ({ ...prev, watchlist: originalWatchlist }));
    }
  };

  const toggleFavorites = async (animeId) => {
    if (!profile.isLoggedIn) {
        showToast("Please log in to manage your favorites.", "error");
        return;
    }
    const isFavorite = profile.favorites.includes(animeId);
    const originalFavorites = [...profile.favorites];

    // Optimistic update
    setProfile(prev => ({
        ...prev,
        favorites: isFavorite ? prev.favorites.filter(id => id !== animeId) : [...prev.favorites, animeId]
    }));
    
    try {
        if (isFavorite) {
            await apiService.removeFromFavorites(animeId);
            showToast("Removed from favorites", "success");
        } else {
            await apiService.addToFavorites(animeId);
            showToast("Added to favorites", "success");
        }
    } catch (error) {
        console.error("Favorites toggle failed:", error);
        showToast(`Error: ${error.message}`, "error");
        // Revert on failure
        setProfile(prev => ({ ...prev, favorites: originalFavorites }));
    }
  };

  return { ...profile, toast, logout, toggleFavorites, toggleWatchlist };
};

// Reducer for managing filter state
const filterReducer = (state, action) => {
  switch (action.type) {
    case 'SET_SEARCH_TERM': return { ...state, searchTerm: action.payload };
    case 'SET_TYPE': return { ...state, type: action.payload };
    case 'SET_STATUS': return { ...state, status: action.payload };
    case 'TOGGLE_GENRE':
      const newGenres = state.genres.includes(action.payload)
        ? state.genres.filter(g => g !== action.payload)
        : [...state.genres, action.payload];
      return { ...state, genres: newGenres };
    case 'SET_ANIME_GENRE': return { ...state, anime_genre: action.payload };
    case 'SET_SCORE': return { ...state, score: action.payload };
    case 'SET_YEAR': return { ...state, year: action.payload };
    case 'CLEAR_FILTERS': return { searchTerm: state.searchTerm, type: 'All', status: 'All', genres: [], anime_genre: 'All', score: 0, year: '' };
    default: return state;
  }
};

// Custom Hooks
const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
};

const useClickOutside = (ref, handler) => {
  useEffect(() => {
    const listener = (event) => {
      if (!ref.current || ref.current.contains(event.target)) return;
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

// --- UI Components ---
const Toast = ({ message, type = 'info', onDismiss }) => {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 3000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  const typeClasses = {
    success: 'bg-green-600 border-green-500',
    error: 'bg-red-600 border-red-500',
    info: 'bg-blue-600 border-blue-500',
  };

  return (
    <div className={`fixed bottom-5 right-5 flex items-center gap-3 p-4 rounded-lg shadow-2xl text-white z-[200] border-l-4 transition-all duration-300 animate-slide-up-fade ${typeClasses[type]}`}>
       {type === 'error' && <AlertCircle className="w-5 h-5" />}
       <span>{message}</span>
    </div>
  );
};

const LoadingSpinner = ({ size = 'md' }) => {
  const sizeClasses = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' };
  return <div className={`animate-spin rounded-full border-2 border-gray-300 border-t-[#E50914] ${sizeClasses[size]}`} role="status" aria-label="loading" />;
};

const ErrorMessage = ({ message, onRetry }) => (
  <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-4 text-center" role="alert" aria-live="assertive">
    <p className="text-red-400 mb-2">{message}</p>
    {onRetry && <button onClick={onRetry} className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-md text-white text-sm transition-colors">Retry</button>}
  </div>
);

const Skeleton = ({ className }) => <div className={`animate-pulse rounded-md bg-gray-700/50 ${className}`} />;

const SkeletonCard = () => (
  <div className="rounded-lg overflow-hidden bg-[#18181B] border border-gray-700/30">
    <Skeleton className="w-full aspect-[2/3]" />
    <div className="p-4"><Skeleton className="h-5 w-3/4 mb-3" /><Skeleton className="h-4 w-1/2 mb-2" /><Skeleton className="h-4 w-2/3" /></div>
  </div>
);

const FilterSection = ({ title, children, collapsible = false }) => {
  const [isExpanded, setIsExpanded] = useState(!collapsible);
  return (
    <div className="py-4 border-b border-gray-700/50">
      <div className={`flex justify-between items-center mb-3 ${collapsible ? 'cursor-pointer' : ''}`} onClick={() => collapsible && setIsExpanded(!isExpanded)} aria-expanded={isExpanded}><h3 className="font-semibold text-white text-md">{title}</h3>{collapsible && <svg className={`w-4 h-4 transform transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>}</div>
      {isExpanded && <div>{children}</div>}
    </div>
  );
};

const GenreTag = ({ genre, isSelected, onClick }) => (
  <button onClick={() => onClick(genre)} className={`px-3 py-1 text-sm rounded-full border transition-all duration-200 ${isSelected ? 'bg-[#E50914] border-[#E50914] text-white shadow-lg' : 'bg-gray-800/50 border-gray-600 text-gray-300 hover:border-gray-500 hover:bg-gray-700/50'}`} aria-pressed={isSelected}>{genre}</button>
);

const SortOption = ({ value, label, currentSort, onSortChange }) => (
  <button onClick={() => onSortChange(value)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${currentSort === value ? 'bg-[#E50914] text-white' : 'bg-gray-800/50 text-gray-300 hover:bg-gray-700/50'}`}>{label}</button>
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
  const genreArray = useMemo(() => (typeof genres === 'string' ? genres.split(',').map(g => g.trim()) : []), [genres]);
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
        {isHovered && <LazyAnimeHoverPopup anime={anime} onAnimeClick={onAnimeClick} isFavorited={isFavorited} isWatchlisted={isWatchlisted} onToggleFavorite={onToggleFavorite} onToggleWatchlist={onToggleWatchlist} />}
      </div>
    </div>
  );
};

const Pagination = ({ currentPage, totalPages, onPageChange, totalResults }) => {
  const getVisiblePages = () => {
    const delta = 2, range = [], rangeWithDots = [];
    if (totalPages > 1) {
        for (let i = Math.max(2, currentPage - delta); i <= Math.min(totalPages - 1, currentPage + delta); i++) range.push(i);
        if (currentPage - delta > 2) rangeWithDots.push(1, '...');
        else if (totalPages > 1) rangeWithDots.push(1);
        rangeWithDots.push(...range);
        if (currentPage + delta < totalPages - 1) rangeWithDots.push('...', totalPages);
        else if (currentPage < totalPages && totalPages > 1) rangeWithDots.push(totalPages);
    }
    return [...new Set(rangeWithDots)];
  };
  if (totalPages <= 1) return null;
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8" role="navigation">
      <div className="text-sm text-gray-400">showing {Math.min((currentPage - 1) * 20 + 1, totalResults)} to {Math.min(currentPage * 20, totalResults)} of {totalResults}</div>
      <nav className="flex items-center justify-center flex-wrap gap-2">
        <button onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1} className="px-3 py-2 rounded-md bg-gray-800 hover:bg-[#E50914] disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-white text-sm">Previous</button>
        {getVisiblePages().map((page, idx) => <button key={idx} onClick={() => typeof page === 'number' && onPageChange(page)} disabled={page === '...'} className={`w-10 h-10 rounded-md text-sm font-medium transition-colors ${currentPage === page ? 'bg-[#E50914] text-white' : page === '...' ? 'text-gray-500 cursor-default' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'}`}>{page}</button>)}
        <button onClick={() => onPageChange(currentPage + 1)} disabled={currentPage === totalPages} className="px-3 py-2 rounded-md bg-gray-800 hover:bg-[#E50914] disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-white text-sm">Next</button>
      </nav>
    </div>
  );
};

const MobileAnimePopup = ({ anime, onClose, onWatchNow }) => {
    const popupRef = useRef(null);
    const [imageError, setImageError] = useState(false);

    // FIX: Moved useMemo hook before the early return to follow Rules of Hooks.
    // Also added optional chaining to prevent errors if `anime` is null.
    const genreArray = useMemo(() => (
        anime?.genres && typeof anime.genres === 'string' 
        ? anime.genres.split(',').map(g => g.trim()) 
        : []
    ), [anime?.genres]);
    
    useClickOutside(popupRef, onClose);
    useEffect(() => {
        if (anime) { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = 'unset'; }; }
    }, [anime]);

    if (!anime) return null; // Early return

    const synopsis = anime.background || 'No synopsis available.';
    const imageUrl = imageError 
        ? 'https://placehold.co/400x256/1a1a1a/666666?text=Anime' 
        : anime.image_url || 'https://placehold.co/400x256/1a1a1a/666666?text=Anime';
        
    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
            <div ref={popupRef} className="w-full max-w-full sm:max-w-md bg-gradient-to-br from-[#1c1c1f] to-[#121212] border-t-2 sm:border-2 border-[#E50914]/50 rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col animate-slide-up-fade">
                <div className="relative h-48 sm:h-64 rounded-t-2xl overflow-hidden flex-shrink-0">
                    <Image 
                        src={imageUrl} 
                        alt={anime.title_english || anime.title} 
                        fill
                        className="object-cover" 
                        onError={() => setImageError(true)} 
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#18181B] via-[#18181B]/70 to-transparent" />
                    <button onClick={onClose} className="absolute top-4 right-4 bg-black/60 p-2 rounded-full text-white hover:bg-black/80 z-10"><X className="w-5 h-5" /></button>
                    <div className="absolute bottom-0 left-0 p-4 w-full"><h3 className="font-bold text-xl sm:text-2xl text-white line-clamp-2">{anime.title_english || anime.title}</h3></div>
                </div>
                <div className="p-4 flex-1 overflow-y-auto no-scrollbar"><div className="flex items-center gap-2 text-sm text-gray-400 mb-4 flex-wrap">{anime.score && <><div className="flex items-center gap-1 text-yellow-400 font-semibold"><Star className="w-4 h-4 fill-current" /><span>{anime.score}</span></div><span className="text-gray-600">•</span></>}<span className="bg-gray-700/50 px-2 py-0.5 rounded text-gray-300">{anime.type}</span><span className="text-gray-600">•</span><span>{anime.episodes || '?'} Ep</span>{anime.anime_genre && <><span className="text-gray-600">•</span><span>{anime.anime_genre}</span></>}
                {anime.status && <><span className="text-gray-600">•</span><span className="capitalize">{anime.status.replace(/_/g, ' ')}</span></>}</div>{Array.isArray(genreArray) && genreArray.length > 0 && <div className="flex flex-wrap gap-2 mb-4">{genreArray.map(g => <span key={g} className="text-xs bg-gray-700/50 px-2.5 py-1 rounded-full">{g}</span>)}</div>}<p className="text-sm sm:text-base text-gray-300">{synopsis}</p></div>
                <div className="flex items-center gap-3 p-4 border-t border-gray-700/50 flex-shrink-0 bg-[#1c1c1f]/50"><button onClick={onWatchNow} className="flex-1 bg-[#E50914] hover:bg-red-700 text-white px-4 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-transform hover:scale-105"><Play className="w-5 h-5" />Watch Now</button><button className="p-3 rounded-lg bg-gray-800/80 hover:bg-gray-700/80 border border-gray-600"><Plus className="w-6 h-6" /></button><button className="p-3 rounded-lg bg-gray-800/80 hover:bg-gray-700/80 border border-gray-600"><Share2 className="w-5 h-5" /></button></div>
            </div>
        </div>
    );
};

const MobileGenreFilters = ({ genres, filters, dispatchFilters }) => {
    return (
        <div className="bg-[#18181B] rounded-xl border border-gray-700/50 p-4 mb-6">
             <FilterSection title="Genres">
                <div className="space-y-3"><div className="flex flex-wrap gap-2">{genres.slice(0, 20).map(({ name }) => <GenreTag key={name} genre={name} isSelected={filters.genres.includes(name)} onClick={() => dispatchFilters({ type: 'TOGGLE_GENRE', payload: name })} />)}</div>{genres.length > 20 && <details className="group"><summary className="cursor-pointer text-[#E50914] hover:text-red-400 text-sm">Show all genres ({genres.length - 20} more)</summary><div className="flex flex-wrap gap-2 mt-3">{genres.slice(20).map(({ name }) => <GenreTag key={name} genre={name} isSelected={filters.genres.includes(name)} onClick={() => dispatchFilters({ type: 'TOGGLE_GENRE', payload: name })} />)}</div></details>}</div>
            </FilterSection>
        </div>
    );
};

// This component contains the original page logic that uses `useSearchParams`
function SearchPageContent() {
  const [animeList, setAnimeList] = useState([]);
  const [genres, setGenres] = useState([]);
  const [animeGenres, setAnimeGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const router = useRouter();
  const [selectedAnimeForMobile, setSelectedAnimeForMobile] = useState(null);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  
  const searchParams = useSearchParams();
  const initialSearchTerm = searchParams.get('search') || '';

  const [filters, dispatchFilters] = useReducer(filterReducer, { 
      searchTerm: initialSearchTerm, 
      type: 'All', 
      status: 'All', 
      genres: [], 
      anime_genre: 'All', 
      score: 0, 
      year: '' 
    });
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1, totalResults: 0 });
  const [sortBy, setSortBy] = useState('popularity');
  const [view, setView] = useState('grid');
  const { toast, favorites, watchlist, toggleFavorites, toggleWatchlist } = useProfileStore();
  const debouncedSearchTerm = useDebounce(filters.searchTerm, 500);

  const request = useCallback(async (url, options = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiService.request(url, options);
      return response;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchAnime = useCallback(async (page = 1, searchTerm = '') => {
    try {
      const params = new URLSearchParams({ page: page.toString(), limit: '20' });
      if (searchTerm) params.append('q', searchTerm);
      if (filters.type !== 'All') params.append('type', filters.type);
      if (filters.status !== 'All') params.append('status', filters.status);
      if (filters.genres.length > 0) filters.genres.forEach(genre => params.append('genre', genre));
      if (filters.anime_genre !== 'All') params.append('anime_genre', filters.anime_genre);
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
      const data = await request(`${endpoint}?${params.toString()}`);
      if (data.success) {
        setAnimeList(data.results || []);
        setPagination(data.pagination || { currentPage: page, totalPages: 1, totalResults: 0 });
      } else {
        setAnimeList([]);
        setPagination({ currentPage: 1, totalPages: 1, totalResults: 0 });
      }
    } catch (err) { console.error('Error fetching anime:', err); } 
  }, [request, filters, sortBy]);

  const fetchMeta = useCallback(async () => {
    try {
      const [genresData, animeGenresData] = await Promise.all([
        request('/anime/genres'),
        request('/anime/anime-genres')
      ]);
      if (genresData.success) setGenres(genresData.results || []);
      if (animeGenresData.success) setAnimeGenres(animeGenresData.results || []);
    } catch (err) { console.error('Error fetching meta:', err); }
  }, [request]);

  useEffect(() => { fetchMeta(); }, [fetchMeta]);
  useEffect(() => { fetchAnime(1, debouncedSearchTerm); }, [debouncedSearchTerm, filters.type, filters.status, filters.genres, filters.anime_genre, filters.score, filters.year, sortBy, fetchAnime]);

  const handlePageChange = (page) => {
    setPagination(prev => ({ ...prev, currentPage: page }));
    fetchAnime(page, filters.searchTerm);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnimeClick = (anime) => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) setSelectedAnimeForMobile(anime);
    else if (anime?._id) router.push(`/anime-detail?id=${anime._id}`);
  };

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.type !== 'All') count++;
    if (filters.status !== 'All') count++;
    if (filters.genres.length > 0) count++;
    if (filters.anime_genre !== 'All') count++;
    if (filters.score > 0) count++;
    if (filters.year) count++;
    return count;
  }, [filters]);

  useEffect(() => {
    if (isMobileFilterOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isMobileFilterOpen]);

  return (
    <div className="bg-[#0B0B0B] min-h-screen text-gray-300 overflow-x-hidden">
      <style jsx global>{`
        * { box-sizing: border-box; } body { background-color: #0B0B0B; }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; } .custom-scrollbar::-webkit-scrollbar-track { background: #2d2d2d; border-radius: 10px; } .custom-scrollbar::-webkit-scrollbar-thumb { background: #555; border-radius: 10px; } .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #777; }
        .line-clamp-1, .line-clamp-2, .line-clamp-4 { display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; } .line-clamp-1 { -webkit-line-clamp: 1; } .line-clamp-2 { -webkit-line-clamp: 2; } .line-clamp-4 { -webkit-line-clamp: 4; }
        .no-scrollbar::-webkit-scrollbar { display: none; } .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } } .animate-fade-in { animation: fade-in 0.3s ease-out forwards; }
        @keyframes slide-up-fade { from { opacity: 0; transform: translateY(40px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } } @media (max-width: 640px) { @keyframes slide-up-fade { from { opacity: 0; transform: translateY(100%); } to { opacity: 1; transform: translateY(0); } } } .animate-slide-up-fade { animation: slide-up-fade 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>
      
      {toast && <Toast key={toast.id} message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />}
      <Header />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <FilterSidebar filters={filters} dispatchFilters={dispatchFilters} genres={genres} animeGenres={animeGenres} onSearch={() => fetchAnime(1, filters.searchTerm)} isLoading={loading} isMobileOpen={isMobileFilterOpen} setMobileOpen={setIsMobileFilterOpen} />
          <main className="flex-1 min-w-0" aria-live="polite">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
              <div><h1 className="text-2xl font-bold text-white mb-2">Browse Anime{activeFiltersCount > 0 && <span className="ml-3 px-2 py-1 bg-[#E50914]/20 text-[#E50914] text-sm rounded-full">{activeFiltersCount} filter{activeFiltersCount > 1 ? 's' : ''} active</span>}</h1>{pagination.totalResults > 0 && <p className="text-gray-400">{pagination.totalResults.toLocaleString()} Anime found</p>}</div>
              <div className="flex items-center gap-2 self-stretch w-full sm:w-auto"><button onClick={() => setIsMobileFilterOpen(true)} className="lg:hidden flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2 bg-gray-800/50 border border-gray-600 rounded-lg text-sm font-medium text-gray-300 hover:bg-gray-700/50 relative" aria-label="Open filters"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 4h18M7 12h10M11 20h2" /></svg><span>Filters</span>{activeFiltersCount > 0 && <span className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#E50914] text-xs font-bold text-white">{activeFiltersCount}</span>}</button><div className="hidden sm:flex items-center gap-2"><span className="text-sm text-gray-400 hidden sm:block">Sort by:</span><div className="flex flex-wrap gap-2"><SortOption value="trending" label="Trending" currentSort={sortBy} onSortChange={setSortBy} /><SortOption value="popularity" label="Popular" currentSort={sortBy} onSortChange={setSortBy} /><SortOption value="score" label="Top Rated" currentSort={sortBy} onSortChange={setSortBy} /><SortOption value="latest" label="Latest" currentSort={sortBy} onSortChange={setSortBy} /></div></div><ViewToggle view={view} setView={setView} /></div>
            </div>
            <div className="block lg:hidden"><MobileGenreFilters filters={filters} dispatchFilters={dispatchFilters} genres={genres} animeGenres={animeGenres} /></div>
            {error && <ErrorMessage message={error} onRetry={() => fetchAnime(pagination.currentPage, filters.searchTerm)} />}
            {loading && <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-6">{[...Array(20)].map((_, i) => <SkeletonCard key={i} />)}</div>}
            {!loading && !error && (
              <>
                {animeList.length > 0 ? (
                  <><div className={`grid gap-6 ${view === 'grid' ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5' : 'grid-cols-1 md:grid-cols-2'}`}>{animeList.map(anime => <AnimeCard key={anime._id} anime={anime} onAnimeClick={handleAnimeClick} isFavorited={favorites.includes(anime._id)} isWatchlisted={watchlist.includes(anime._id)} onToggleFavorite={toggleFavorites} onToggleWatchlist={toggleWatchlist} />)}</div><Pagination currentPage={pagination.currentPage} totalPages={pagination.totalPages} totalResults={pagination.totalResults} onPageChange={handlePageChange} /></>
                ) : (
                  <div className="text-center py-16 bg-[#18181B] rounded-xl border border-gray-700/50"><div className="max-w-md mx-auto"><svg className="w-16 h-16 text-gray-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg><h3 className="text-xl font-semibold text-white mb-2">No Anime Found</h3><p className="text-gray-400 mb-4">We couldn&apos;t find any anime matching your criteria.</p><button onClick={() => dispatchFilters({ type: 'CLEAR_FILTERS' })} className="mt-6 px-8 py-4 bg-[#E50914] hover:bg-red-700 text-white rounded-lg transition-all transform hover:scale-105 font-semibold text-lg">Clear All Filters</button></div></div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
      <footer className="bg-[#18181B] border-t border-gray-800 mt-16"><div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12"><div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-8"><div><h3 className="text-xl font-bold text-[#E50914] mb-4">sakuraTV</h3><p className="text-gray-400 text-sm">Your ultimate destination for anime.</p></div><div><h4 className="font-semibold text-white mb-3">Browse</h4><ul className="space-y-2 text-sm text-gray-400"><li><Link href="/Search" className="hover:text-white">All Anime</Link></li><li><Link href="/Search?type=Movie" className="hover:text-white">Movies</Link></li><li><Link href="/Search?status=Currently Airing" className="hover:text-white">Airing</Link></li></ul></div><div><h4 className="font-semibold text-white mb-3">Community</h4><ul className="space-y-2 text-sm text-gray-400"><li><Link href="/forum" className="hover:text-white">Forum</Link></li><li><Link href="/reviews" className="hover:text-white">Reviews</Link></li><li><Link href="/news" className="hover:text-white">News</Link></li></ul></div><div><h4 className="font-semibold text-white mb-3">Support</h4><ul className="space-y-2 text-sm text-gray-400"><li><Link href="/help" className="hover:text-white">Help Center</Link></li><li><Link href="/contact" className="hover:text-white">Contact Us</Link></li><li><Link href="/feedback" className="hover:text-white">Feedback</Link></li></ul></div></div><div className="border-t border-gray-800 mt-8 pt-8 text-center"><p className="text-gray-500 text-sm">© 2025 sakuraTV. All rights reserved.</p></div></div></footer>
      {selectedAnimeForMobile && <MobileAnimePopup anime={selectedAnimeForMobile} onClose={() => setSelectedAnimeForMobile(null)} onWatchNow={() => { if (selectedAnimeForMobile?._id) router.push(`/anime-detail?id=${selectedAnimeForMobile._id}`); setSelectedAnimeForMobile(null); }} />}
    </div>
  );
}

const FilterSidebar = ({ filters, dispatchFilters, genres, animeGenres, onSearch, isLoading, isMobileOpen, setMobileOpen }) => {
  const sidebarRef = useRef(null);
  useClickOutside(sidebarRef, () => { if (isMobileOpen) setMobileOpen(false); });
  const FilterContent = () => (
    <>
      <FilterSection title="Search"><div className="relative"><input type="text" placeholder="Search anime..." value={filters.searchTerm} onChange={(e) => dispatchFilters({ type: 'SET_SEARCH_TERM', payload: e.target.value })} className="w-full bg-gray-800/50 border border-gray-600 rounded-lg py-3 px-4 pr-10 focus:outline-none focus:ring-2 focus:ring-[#E50914] text-white" /><button onClick={onSearch} disabled={isLoading} className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 hover:bg-gray-700 rounded-lg disabled:opacity-50">{isLoading ? <LoadingSpinner size="sm" /> : <Search className="w-4 h-4 text-gray-400" />}</button></div></FilterSection>
      <FilterSection title="Type"><div className="flex flex-wrap gap-2">{['All', 'TV', 'Movie', 'OVA', 'ONA', 'Special'].map(type => <button key={type} onClick={() => dispatchFilters({ type: 'SET_TYPE', payload: type })} className={`px-3 py-2 text-sm rounded-lg transition-colors ${filters.type === type ? 'bg-[#E50914] text-white' : 'bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 border border-gray-600'}`}>{type}</button>)}</div></FilterSection>
      <FilterSection title="Status"><div className="flex flex-wrap gap-2">{['All', 'Finished Airing', 'Currently Airing', 'Not yet aired'].map(status => <button key={status} onClick={() => dispatchFilters({ type: 'SET_STATUS', payload: status })} className={`px-3 py-2 text-sm rounded-lg transition-colors ${filters.status === status ? 'bg-[#E50914] text-white' : 'bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 border border-gray-600'}`}>{status}</button>)}</div></FilterSection>
      <div className="hidden lg:block"><FilterSection title="Anime Genre"><div className="flex flex-wrap gap-2">{['All', ...animeGenres].map(genre => <button key={genre} onClick={() => dispatchFilters({ type: 'SET_ANIME_GENRE', payload: genre })} className={`px-3 py-2 text-sm rounded-lg transition-colors ${filters.anime_genre === genre ? 'bg-[#E50914] text-white' : 'bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 border border-gray-600'}`}>{genre}</button>)}</div></FilterSection></div>
      <FilterSection title="Year"><input type="number" placeholder="e.g. 2024" min="1960" max={new Date().getFullYear() + 1} value={filters.year} onChange={(e) => dispatchFilters({ type: 'SET_YEAR', payload: e.target.value })} className="w-full bg-gray-800/50 border border-gray-600 rounded-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-[#E50914] text-white" /></FilterSection>
      <FilterSection title="Minimum Score"><div className="space-y-2"><input type="range" min="0" max="10" step="0.1" value={filters.score} onChange={(e) => dispatchFilters({ type: 'SET_SCORE', payload: parseFloat(e.target.value) })} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-[#E50914]" /><div className="flex justify-between text-sm text-gray-400"><span>0</span><span className="font-semibold text-white">{filters.score.toFixed(1)}</span><span>10</span></div></div></FilterSection>
      <div className="hidden lg:block"><FilterSection title="Genres" collapsible><div className="space-y-3"><div className="flex flex-wrap gap-2">{genres.slice(0, 20).map(({ name }) => <GenreTag key={name} genre={name} isSelected={filters.genres.includes(name)} onClick={() => dispatchFilters({ type: 'TOGGLE_GENRE', payload: name })} />)}</div>{genres.length > 20 && <details className="group"><summary className="cursor-pointer text-[#E50914] hover:text-red-400 text-sm">Show all ({genres.length - 20} more)</summary><div className="flex flex-wrap gap-2 mt-3">{genres.slice(20).map(({ name }) => <GenreTag key={name} genre={name} isSelected={filters.genres.includes(name)} onClick={() => dispatchFilters({ type: 'TOGGLE_GENRE', payload: name })} />)}</div></details>}</div></FilterSection></div>
      <div className="pt-4"><button onClick={() => dispatchFilters({ type: 'CLEAR_FILTERS' })} className="w-full px-4 py-2 bg-gray-700/50 hover:bg-gray-600/50 text-gray-300 rounded-lg border border-gray-600">Clear All Filters</button></div>
    </>
  );
  return (
    <>
      <aside className="hidden lg:block w-full lg:w-80 flex-shrink-0"><div className="bg-[#18181B] rounded-xl border border-gray-700/50 sticky top-24"><div className="p-4 border-b border-gray-700/50"><h2 className="font-bold text-white text-xl">Filters</h2></div><div className="p-4 space-y-0"><FilterContent /></div></div></aside>
      <div className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] lg:hidden transition-opacity ${isMobileOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} role="dialog" aria-modal="true" aria-hidden={!isMobileOpen}>
        <div ref={sidebarRef} className={`absolute top-0 left-0 h-full w-full max-w-sm bg-[#18181B] border-r border-gray-700/50 flex flex-col transition-transform duration-300 ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="p-4 border-b border-gray-700/50 flex items-center justify-between flex-shrink-0"><h2 className="font-bold text-white text-xl">Filters</h2><button onClick={() => setMobileOpen(false)} className="p-2 hover:bg-gray-700/50 rounded-full"><X className="w-5 h-5" /></button></div>
          <div className="flex-1 overflow-y-auto p-4 space-y-0 custom-scrollbar"><FilterContent /></div>
           <div className="p-4 border-t border-gray-700/50 flex-shrink-0"><button onClick={() => setMobileOpen(false)} className="w-full px-4 py-3 bg-[#E50914] hover:bg-red-700 text-white rounded-lg font-medium">View Results</button></div>
        </div>
      </div>
    </>
  );
};

const ViewToggle = ({ view, setView }) => (
  <div className="flex items-center bg-gray-800/50 rounded-lg p-1 border border-gray-600">
    <button onClick={() => setView('grid')} className={`p-2 rounded-md transition-colors ${view === 'grid' ? 'bg-[#E50914] text-white' : 'text-gray-400 hover:text-gray-200'}`} title="Grid View"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg></button>
    <button onClick={() => setView('list')} className={`p-2 rounded-md transition-colors ${view === 'list' ? 'bg-[#E50914] text-white' : 'text-gray-400 hover:text-gray-200'}`} title="List View"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg></button>
  </div>
);

// This is the loading skeleton that will be shown during the initial server render
const SearchPageSkeleton = () => (
    <div className="bg-[#0B0B0B] min-h-screen overflow-x-hidden">
        <Header />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex flex-col lg:flex-row gap-8">
                <div className="w-full lg:w-80 flex-shrink-0">
                    <div className="bg-[#18181B] rounded-xl border border-gray-700/50 p-4">
                        <Skeleton className="h-6 w-24 mb-4" />
                        <div className="space-y-4">
                            {[...Array(5)].map((_, i) => <div key={i}><Skeleton className="h-4 w-20 mb-2" /><Skeleton className="h-10 w-full" /></div>)}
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

// This new component is the page's entry point.
// It wraps the client component in a Suspense boundary.
const AnimeListPage = () => (
    <Suspense fallback={<SearchPageSkeleton />}>
        <SearchPageContent />
    </Suspense>
);

export default AnimeListPage;
