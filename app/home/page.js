'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Play, Star, Calendar, Clock, Eye, ChevronRight, Search, Filter, 
  TrendingUp, Bookmark, Share2, Download, Settings, User, Bell,
  Grid3X3, List, ChevronLeft, Volume2, VolumeX, Maximize,
  Heart, MessageCircle, ThumbsUp, MoreHorizontal, X, Plus,
  CheckCircle, AlertCircle, Info, Zap, Crown, Award, Target,
  Menu, Moon, Sun, Globe, ChevronDown, Shuffle, History
} from 'lucide-react';
import Login from "../login/page";

// API-ready data structure
// This mock data simulates what your backend API would return.
const mockApiData = {
  trending: [
    {
      id: 1,
      slug: 'attack-on-titan-final-season',
      title: 'Attack on Titan: Final Season',
      alternativeTitles: {
        english: 'Attack on Titan: The Final Season',
        japanese: '進撃の巨人 The Final Season',
        romaji: 'Shingeki no Kyojin: The Final Season'
      },
      type: 'TV',
      status: 'completed',
      episodes: {
        current: 16,
        total: 16
      },
      duration: 24,
      year: 2023,
      season: 'spring',
      rating: {
        average: 9.0,
        count: 125420
      },
      popularity: {
        rank: 1,
        views: 12500000,
        favorites: 89234
      },
      genres: [
        { id: 1, name: 'Action', slug: 'action' },
        { id: 8, name: 'Drama', slug: 'drama' },
        { id: 10, name: 'Fantasy', slug: 'fantasy' }
      ],
      studios: [
        { id: 858, name: 'Wit Studio' },
        { id: 569, name: 'MAPPA' }
      ],
      images: {
        poster: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=300&h=400&fit=crop',
        banner: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=1200&h=400&fit=crop',
        thumbnail: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=150&h=200&fit=crop'
      },
      description: 'The final battle for humanity begins as the Survey Corps faces their greatest threat yet.',
      trailer: {
        youtube_id: 'SlNpRThS9t8',
        thumbnail: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=225&fit=crop'
      },
      availability: {
        sub: true,
        dub: true,
        quality: ['HD', '4K'],
        servers: ['server1', 'server2', 'server3']
      },
      metadata: {
        source: 'Manga',
        aired: {
          from: '2023-03-04',
          to: '2023-11-05'
        },
        premiered: 'Spring 2023',
        broadcast: 'Sundays at 12:05 (JST)',
        licensors: ['Funimation', 'Crunchyroll'],
        rating_system: 'R - 17+ (violence & profanity)'
      },
      relations: [
        { id: 2, title: 'Attack on Titan', relation: 'prequel' }
      ],
      recommendations: [2, 3, 4],
      tags: ['military', 'titans', 'survival', 'war', 'mature'],
      created_at: '2023-03-01T00:00:00Z',
      updated_at: '2023-11-05T00:00:00Z'
    },
    {
      id: 2,
      slug: 'demon-slayer-swordsmith-village',
      title: 'Demon Slayer: Swordsmith Village Arc',
      alternativeTitles: {
        english: 'Demon Slayer: Kimetsu no Yaiba Swordsmith Village Arc',
        japanese: '鬼滅の刃 刀鍛冶の里編',
        romaji: 'Kimetsu no Yaiba: Katanakaji no Sato-hen'
      },
      type: 'TV',
      status: 'completed',
      episodes: {
        current: 11,
        total: 11
      },
      duration: 24,
      year: 2023,
      season: 'spring',
      rating: {
        average: 8.8,
        count: 98765
      },
      popularity: {
        rank: 2,
        views: 15200000,
        favorites: 76543
      },
      genres: [
        { id: 1, name: 'Action', slug: 'action' },
        { id: 37, name: 'Supernatural', slug: 'supernatural' },
        { id: 13, name: 'Historical', slug: 'historical' }
      ],
      studios: [
        { id: 43, name: 'Ufotable' }
      ],
      images: {
        poster: 'https://images.unsplash.com/photo-1613376023733-0a73315d9b06?w=300&h=400&fit=crop',
        banner: 'https://images.unsplash.com/photo-1613376023733-0a73315d9b06?w=1200&h=400&fit=crop',
        thumbnail: 'https://images.unsplash.com/photo-1613376023733-0a73315d9b06?w=150&h=200&fit=crop'
      },
      description: 'Tanjiro ventures to the Swordsmith Village where he will find weapons that will help him defeat demons.',
      trailer: {
        youtube_id: 'a9tq0aS5Zu8',
        thumbnail: 'https://images.unsplash.com/photo-1613376023733-0a73315d9b06?w=400&h=225&fit=crop'
      },
      availability: {
        sub: true,
        dub: true,
        quality: ['HD', '4K'],
        servers: ['server1', 'server2', 'server3']
      },
      metadata: {
        source: 'Manga',
        aired: {
          from: '2023-04-09',
          to: '2023-06-18'
        },
        premiered: 'Spring 2023',
        broadcast: 'Sundays at 23:15 (JST)',
        licensors: ['Aniplex', 'Funimation'],
        rating_system: 'R - 17+ (violence & profanity)'
      },
      relations: [
        { id: 1, title: 'Demon Slayer: Entertainment District Arc', relation: 'prequel' }
      ],
      recommendations: [1, 3, 5],
      tags: ['demons', 'swords', 'family', 'revenge'],
      created_at: '2023-04-01T00:00:00Z',
      updated_at: '2023-06-18T00:00:00Z'
    }
  ],
  latest: [],
  topRated: [],
  genres: [
    { id: 1, name: 'Action', slug: 'action', count: 1243 },
    { id: 2, name: 'Adventure', slug: 'adventure', count: 987 },
    { id: 3, name: 'Comedy', slug: 'comedy', count: 856 },
    { id: 4, name: 'Drama', slug: 'drama', count: 1456 },
    { id: 5, name: 'Fantasy', slug: 'fantasy', count: 743 },
    { id: 6, name: 'Romance', slug: 'romance', count: 634 },
    { id: 7, name: 'Sci-Fi', slug: 'sci-fi', count: 423 },
    { id: 8, name: 'Supernatural', slug: 'supernatural', count: 567 }
  ]
};

// API Service Layer (Ready for backend integration)
class ApiService {
  static baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';
  
  static async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Anime endpoints
  static getTrending(page = 1, limit = 12) {
    return Promise.resolve(mockApiData.trending);
  }

  static getLatest(page = 1, limit = 12) {
    return Promise.resolve([]);
  }

  static getTopRated(page = 1, limit = 12) {
    return Promise.resolve([]);
  }

  static getAnimeDetails(slug) {
    return Promise.resolve(mockApiData.trending.find(a => a.slug === slug));
  }

  static searchAnime(query, filters = {}) {
    return Promise.resolve(mockApiData.trending.filter(a => a.title.toLowerCase().includes(query.toLowerCase())));
  }

  static getGenres() {
    return Promise.resolve(mockApiData.genres);
  }

  // User endpoints
  static addToWatchlist(animeId) {
    return this.request('/user/watchlist', { method: 'POST', body: JSON.stringify({ animeId }) });
  }

  static removeFromWatchlist(animeId) {
    return this.request(`/user/watchlist/${animeId}`, { method: 'DELETE' });
  }

  static addToFavorites(animeId) {
    return this.request('/user/favorites', { method: 'POST', body: JSON.stringify({ animeId }) });
  }

  // Episodes endpoints
  static getEpisodes(animeId) {
    return Promise.resolve([]);
  }

  static getEpisodeStreams(episodeId) {
    return Promise.resolve([]);
  }
}

// Custom Hooks for reusable logic
const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => { setDebouncedValue(value); }, delay);
    return () => { clearTimeout(handler); };
  }, [value, delay]);
  return debouncedValue;
};

const useInfiniteScroll = (callback, hasMore) => {
  useEffect(() => {
    const handleScroll = () => {
      if (window.innerHeight + document.documentElement.scrollTop < document.documentElement.offsetHeight - 100 || !hasMore) {
        return;
      }
      callback();
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [callback, hasMore]);
};

const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      return initialValue;
    }
  });
  const setValue = (value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(error);
    }
  };
  return [storedValue, setValue];
};

// UI Components
const LoadingSpinner = () => (
  <div className="flex items-center justify-center p-8">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#E50914]"></div>
  </div>
);

const AnimeCard = ({ anime, onAnimeClick, isInWatchlist, isInFavorites, onToggleWatchlist, onToggleFavorites }) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [showActions, setShowActions] = useState(false);

  return (
    <div 
      className="group cursor-pointer relative"
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
      onClick={() => onAnimeClick(anime)}
    >
      <div className="relative overflow-hidden rounded-lg mb-3 bg-gray-800">
        {!imageLoaded && (
          <div className="w-full h-64 bg-[#18181B] animate-pulse flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-gray-600 border-t-[#E50914] rounded-full animate-spin"></div>
          </div>
        )}
        <img 
          src={anime.images.poster} 
          alt={anime.title}
          className={`w-full h-64 object-cover group-hover:scale-105 transition-transform duration-300 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
          onLoad={() => setImageLoaded(true)}
          loading="lazy"
        />
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {anime.availability.sub && <span className="bg-blue-600 text-white px-1.5 py-0.5 rounded text-xs font-medium">SUB</span>}
          {anime.availability.dub && <span className="bg-green-600 text-white px-1.5 py-0.5 rounded text-xs font-medium">DUB</span>}
        </div>
        <div className="absolute top-2 right-2">
          <span className="bg-black/80 text-white px-1.5 py-0.5 rounded text-xs font-medium">{anime.availability.quality[anime.availability.quality.length - 1]}</span>
        </div>
        <div className="absolute bottom-2 right-2">
          <span className="bg-black/80 text-white px-1.5 py-0.5 rounded text-xs font-medium">{anime.episodes.current}/{anime.episodes.total}</span>
        </div>
        {anime.popularity.rank <= 10 && (
          <div className="absolute top-2 left-1/2 transform -translate-x-1/2">
            <div className="bg-[#E50914] text-white px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1"><Crown className="w-3 h-3" />#{anime.popularity.rank}</div>
          </div>
        )}
        <div className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ${showActions ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
          <div className="flex items-center gap-2">
            <button onClick={(e) => { e.stopPropagation(); onAnimeClick(anime); }} className="bg-[#E50914] hover:bg-red-700 text-white p-3 rounded-full transition-colors"><Play className="w-6 h-6" /></button>
            <button onClick={(e) => { e.stopPropagation(); onToggleWatchlist(anime.id); }} className={`p-2 rounded-full transition-colors ${isInWatchlist ? 'bg-blue-600 hover:bg-blue-700 text-white' : 'bg-black/60 hover:bg-black/80 text-white'}`}><Bookmark className="w-4 h-4" /></button>
            <button onClick={(e) => { e.stopPropagation(); onToggleFavorites(anime.id); }} className={`p-2 rounded-full transition-colors ${isInFavorites ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-black/60 hover:bg-black/80 text-white'}`}><Heart className="w-4 h-4" /></button>
          </div>
        </div>
      </div>
      <div>
        <h3 className="text-white font-medium text-sm leading-tight group-hover:text-[#E50914] transition-colors line-clamp-2 mb-1">{anime.title}</h3>
        <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
          <span>{anime.type} • {anime.year}</span>
          <div className="flex items-center gap-1"><Star className="w-3 h-3 text-yellow-400 fill-current" /><span>{anime.rating.average}</span></div>
        </div>
        <div className="flex items-center gap-1 text-xs text-gray-500"><Eye className="w-3 h-3" /><span>{(anime.popularity.views / 1000000).toFixed(1)}M views</span></div>
      </div>
    </div>
  );
};

const SearchPanel = ({ isOpen, onClose, onSearch }) => {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ genre: '', year: '', type: '', status: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const debouncedQuery = useDebounce(query, 300);
  const inputRef = useRef(null);

  const handleSearch = useCallback(async () => {
    if (!debouncedQuery.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      // Pass filters to the search service
      const data = await ApiService.searchAnime(debouncedQuery, filters);
      setResults(data);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, filters]);

  useEffect(() => {
    if (isOpen) {
      handleSearch();
    }
  }, [debouncedQuery, filters, isOpen, handleSearch]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-start justify-center pt-[15vh]"
      onClick={onClose}
    >
      <div 
        className="bg-[#18181B] rounded-lg w-full max-w-2xl mx-4 border border-gray-700 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center border-b border-gray-700 p-3">
          <Search className="text-gray-400 w-5 h-5 mr-3" />
          <input 
            ref={inputRef}
            type="text" 
            placeholder="Search for an anime..." 
            value={query} 
            onChange={(e) => setQuery(e.target.value)} 
            className="w-full bg-transparent text-white placeholder-gray-400 focus:outline-none text-lg"
          />
          <button 
            onClick={() => setShowFilters(!showFilters)} 
            className={`p-1.5 rounded-md transition-colors ${showFilters ? 'bg-[#E50914]/20 text-[#E50914]' : 'text-gray-400 hover:text-white'}`}
          >
            <Filter className="w-5 h-5" />
          </button>
        </div>
        
        {showFilters && (
          <div className="p-4 border-b border-gray-700 bg-black/20">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <select value={filters.genre} onChange={(e) => setFilters({...filters, genre: e.target.value})} className="bg-[#0B0B0B] border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-[#E50914]"><option value="">All Genres</option>{mockApiData.genres.map(genre => (<option key={genre.id} value={genre.slug}>{genre.name}</option>))}</select>
              <select value={filters.type} onChange={(e) => setFilters({...filters, type: e.target.value})} className="bg-[#0B0B0B] border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-[#E50914]"><option value="">All Types</option><option value="TV">TV</option><option value="Movie">Movie</option></select>
              <select value={filters.status} onChange={(e) => setFilters({...filters, status: e.target.value})} className="bg-[#0B0B0B] border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-[#E50914]"><option value="">All Status</option><option value="completed">Completed</option><option value="ongoing">Ongoing</option></select>
              <select value={filters.year} onChange={(e) => setFilters({...filters, year: e.target.value})} className="bg-[#0B0B0B] border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-[#E50914]"><option value="">All Years</option>{Array.from({length: 10}, (_, i) => new Date().getFullYear() - i).map(year => (<option key={year} value={year}>{year}</option>))}</select>
            </div>
          </div>
        )}

        <div className="max-h-[50vh] overflow-y-auto custom-scrollbar">
          {loading && <LoadingSpinner />}
          {!loading && results.length > 0 && (
            <div className="p-2">
              <p className="text-xs font-semibold text-gray-400 px-2 pb-2">RESULTS</p>
              <ul>
                {results.map(anime => (
                  <li 
                    key={anime.id} 
                    onClick={() => { onSearch(anime); onClose(); }}
                    className="flex items-center gap-4 p-3 rounded-md hover:bg-[#E50914]/20 cursor-pointer"
                  >
                    <img src={anime.images.poster} alt={anime.title} className="w-10 h-14 object-cover rounded-md" />
                    <div>
                      <p className="text-white font-medium">{anime.title}</p>
                      <p className="text-xs text-gray-400">{anime.year} • {anime.type}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {!loading && results.length === 0 && debouncedQuery.trim() && (
            <div className="text-center py-12 text-gray-400">
              <p>No results found for "{debouncedQuery}"</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const NotificationPanel = ({ isOpen, onClose, notifications }) => {
  if (!isOpen) return null;
  return (
    <div className="absolute top-full right-0 mt-2 w-80 bg-[#18181B] border border-gray-700 rounded-lg shadow-xl z-40">
      <div className="p-4 border-b border-gray-700"><div className="flex items-center justify-between"><h3 className="font-semibold text-white">Notifications</h3><button className="text-gray-400 hover:text-white text-sm">Mark all read</button></div></div>
      <div className="max-h-80 overflow-y-auto">
        {notifications && notifications.length > 0 ? (
          notifications.map((notif, index) => (
            <div key={index} className="p-4 border-b border-gray-800 hover:bg-[#0B0B0B] cursor-pointer">
              <div className="flex gap-3">
                <div className="w-2 h-2 bg-[#E50914] rounded-full mt-2 flex-shrink-0"></div>
                <div><p className="text-white text-sm font-medium">New episode available</p><p className="text-gray-400 text-xs mt-1">Attack on Titan Episode 16 is now streaming</p><p className="text-gray-500 text-xs mt-2">2 hours ago</p></div>
              </div>
            </div>
          ))
        ) : (
          <div className="p-8 text-center text-gray-400"><Bell className="w-8 h-8 mx-auto mb-2 opacity-50" /><p>No new notifications</p></div>
        )}
      </div>
    </div>
  );
};

const Sidebar = ({ isOpen, onClose }) => {
  return (
    <>
      <div 
        className={`fixed inset-0 bg-black/60 z-50 transition-opacity duration-300 md:hidden ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />
      <div className={`fixed top-0 left-0 h-full w-64 bg-[#18181B] shadow-xl z-50 transform transition-transform duration-300 md:hidden ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-8">
            <div className="text-[#E50914] font-bold text-2xl">sakuraTV</div>
            <button onClick={onClose} className="text-gray-400 hover:text-white"><X className="w-6 h-6" /></button>
          </div>
          <nav className="flex flex-col gap-4">
            <a href="#" className="text-lg text-gray-300 hover:text-white transition-colors">Home</a>
            <a href="/anime-list" className="text-lg text-gray-300 hover:text-white transition-colors">Anime List</a>
            <a href="#" className="text-lg text-gray-300 hover:text-white transition-colors">Movies</a>
          </nav>
        </div>
      </div>
    </>
  );
};

// Main App Component
const HomePage = () => {
  // State Management
  const [activeTab, setActiveTab] = useState('trending');
  const [searchPanelOpen, setSearchPanelOpen] = useState(false);
  const [notificationPanelOpen, setNotificationPanelOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Data State
  const [animeData, setAnimeData] = useState({ trending: [], latest: [], topRated: [] });
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  
  // User State
  const [watchlist, setWatchlist] = useLocalStorage('watchlist', []);
  const [favorites, setFavorites] = useLocalStorage('favorites', []);
  const [theme, setTheme] = useLocalStorage('theme', 'dark');
  
  // Refs
  const notificationRef = useRef(null);

  // API Integration Functions
  const loadMoreAnime = useCallback(async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    try {
      setTimeout(() => {
        setPage(prev => prev + 1);
        setLoading(false);
        if (page >= 3) setHasMore(false);
      }, 1000);
    } catch (error) {
      console.error('Failed to load more anime:', error);
      setLoading(false);
    }
  }, [activeTab, page, loading, hasMore]);
  
  // Initial data fetch
  useEffect(() => {
    const fetchInitialData = async () => {
      setLoading(true);
      try {
        const trending = await ApiService.getTrending();
        setAnimeData(prev => ({...prev, trending}));
      } catch (error) {
        console.error("Failed to fetch initial data", error);
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  const toggleWatchlist = async (animeId) => {
    try {
      if (watchlist.includes(animeId)) {
        setWatchlist(prev => prev.filter(id => id !== animeId));
      } else {
        setWatchlist(prev => [...prev, animeId]);
      }
    } catch (error) {
      console.error('Failed to update watchlist:', error);
    }
  };

  const toggleFavorites = async (animeId) => {
    try {
      if (favorites.includes(animeId)) {
        setFavorites(prev => prev.filter(id => id !== animeId));
      } else {
        setFavorites(prev => [...prev, animeId]);
      }
    } catch (error) {
      console.error('Failed to update favorites:', error);
    }
  };

  // Infinite Scroll Hook
  useInfiniteScroll(loadMoreAnime, hasMore);

  // Event Handlers
  const handleAnimeClick = (anime) => {
    console.log('Selected Anime:', anime);
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setPage(1);
    setHasMore(true);
  };

  const handleSearch = (anime) => {
    console.log('Searched and selected:', anime);
    setSearchPanelOpen(false);
  };

  // Click outside handler for notifications
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setNotificationPanelOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === '/')) {
        e.preventDefault();
        setSearchPanelOpen(true);
      }
      if (e.key === 'Escape') {
        setSearchPanelOpen(false);
        setNotificationPanelOpen(false);
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, []);

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white">
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
            width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
            background: #2d2d2d;
            border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
            background: #555;
            border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
            background: #777;
        }
      `}</style>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <header className="bg-[#18181B] border-b border-gray-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-8">
              <div className="flex items-center gap-4">
                <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-gray-400 hover:text-white md:hidden"><Menu className="w-6 h-6" /></button>
                <div className="text-[#E50914] font-bold text-2xl">sakuraTV</div>
              </div>
              <nav className="hidden md:flex items-center gap-6">
                <a href="#" className="text-gray-300 hover:text-white transition-colors">Home</a>
                <a href="/anime-list" className="text-gray-300 hover:text-white">Anime List</a>
                <a href="#" className="text-gray-300 hover:text-white transition-colors">Movies</a>
              </nav>
            </div>
            <div className="flex items-center gap-4">
              <button onClick={() => setSearchPanelOpen(true)} className="text-gray-400 hover:text-white transition-colors flex items-center gap-2"><Search className="w-5 h-5" /><span className="hidden lg:inline text-sm">Search (Ctrl+K)</span></button>
              <div className="relative" ref={notificationRef}>
                <button onClick={() => setNotificationPanelOpen(!notificationPanelOpen)} className="text-gray-400 hover:text-white transition-colors relative">
                  <Bell className="w-5 h-5" />
                </button>
                <NotificationPanel isOpen={notificationPanelOpen} onClose={() => setNotificationPanelOpen(false)} notifications={[]} />
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="text-gray-400 hover:text-white transition-colors">{theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}</button>
              </div>
              <Login />
            </div>
          </div>
        </div>
      </header>

      {animeData.trending && animeData.trending.length > 0 && (
        <section className="relative h-[500px] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B0B0B] via-[#0B0B0B]/80 to-transparent z-10" />
          <img src={animeData.trending[0]?.images.banner} alt="Featured" className="w-full h-full object-cover" />
          <div className="absolute inset-0 z-20 flex items-center">
            <div className="max-w-7xl mx-auto px-6 w-full">
              <div className="max-w-2xl">
                <h1 className="text-4xl lg:text-5xl font-bold mb-4">{animeData.trending[0]?.title}</h1>
                <p className="text-gray-300 mb-6 leading-relaxed">{animeData.trending[0]?.description}</p>
                <div className="flex items-center gap-4">
                  <button onClick={() => handleAnimeClick(animeData.trending[0])} className="bg-[#E50914] hover:bg-red-700 text-white px-8 py-3 rounded-lg font-medium flex items-center gap-2 transition-colors"><Play className="w-5 h-5" />Watch Now</button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-8 border-b border-gray-800">
            <button onClick={() => handleTabChange('trending')} className={`pb-4 px-1 font-medium transition-colors ${activeTab === 'trending' ? 'text-[#E50914] border-b-2 border-[#E50914]' : 'text-gray-400 hover:text-white'}`}>Trending</button>
          </div>
        </div>
        {loading && animeData.trending.length === 0 ? (
          <LoadingSpinner />
        ) : (
          <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6'>
            {animeData.trending.map((anime) => (
              <AnimeCard key={anime.id} anime={anime} onAnimeClick={handleAnimeClick} isInWatchlist={watchlist.includes(anime.id)} isInFavorites={favorites.includes(anime.id)} onToggleWatchlist={toggleWatchlist} onToggleFavorites={toggleFavorites} />
            ))}
          </div>
        )}
        {loading && animeData.trending.length > 0 && <LoadingSpinner />}
        {hasMore && !loading && (
          <div className="text-center mt-12">
            <button onClick={loadMoreAnime} className="bg-[#18181B] hover:bg-gray-700 border border-gray-700 text-white px-8 py-3 rounded-lg font-medium transition-colors">Load More</button>
          </div>
        )}
      </main>

      <footer className="bg-[#18181B] border-t border-gray-800 mt-16">
        <div className="max-w-7xl mx-auto px-6 py-12 text-center">
          <p className="text-gray-500 text-sm">© 2025 sakuraTV. All rights reserved.</p>
        </div>
      </footer>

      <SearchPanel isOpen={searchPanelOpen} onClose={() => setSearchPanelOpen(false)} onSearch={handleSearch} />
    </div>
  );
};

export default HomePage;
