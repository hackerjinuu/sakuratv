'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Play, Star, Calendar, Clock, Eye, ChevronRight, Search, Filter,
  TrendingUp, Bookmark, Share2, Download, Settings, User, Bell,
  Grid3X3, List, ChevronLeft, Volume2, VolumeX, Maximize,
  Heart, MessageCircle, ThumbsUp, MoreHorizontal, X, Plus,
  CheckCircle, AlertCircle, Info, Zap, Crown, Award, Target,
  Menu, Moon, Sun, Globe, ChevronDown, Shuffle, History
} from 'lucide-react';
import Login from "../login/page";

// API Service Layer for backend integration
// Updated API Service Layer for your data structure
class ApiService {
  static baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/anime';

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

  static async searchAnime(query, filters = {}) {
    const params = new URLSearchParams({
      q: query,
      genre: filters.genre || '',
      year: filters.year || '',
      type: filters.type || '',
      status: filters.status || '',
      page: filters.page || 1,
      limit: filters.limit || 20
    });
    return this.request(`/search?${params.toString()}`);
  }

  static async getGenres() {
    try {
      return await this.request('/genres');
    } catch (error) {
      console.error('Failed to load genres:', error);
      // Fallback genres
      return [
        { id: 1, name: 'Action', slug: 'action', count: 0 },
        { id: 2, name: 'Adventure', slug: 'adventure', count: 0 },
        { id: 3, name: 'Comedy', slug: 'comedy', count: 0 },
        { id: 4, name: 'Drama', slug: 'drama', count: 0 },
        { id: 5, name: 'Fantasy', slug: 'fantasy', count: 0 },
        { id: 6, name: 'Romance', slug: 'romance', count: 0 },
        { id: 7, name: 'Sci-Fi', slug: 'sci-fi', count: 0 },
        { id: 8, name: 'Supernatural', slug: 'supernatural', count: 0 }
      ];
    }
  }

  static async getTrending(page = 1, limit = 12) {
    try {
      return await this.request(`/trending?page=${page}&limit=${limit}`);
    } catch (error) {
      console.error('Failed to load trending anime:', error);
      return [];
    }
  }

  static async getLatest(page = 1, limit = 12) {
    try {
      return await this.request(`/latest?page=${page}&limit=${limit}`);
    } catch (error) {
      console.error('Failed to load latest anime:', error);
      return [];
    }
  }

  static async getTopRated(page = 1, limit = 12) {
    try {
      return await this.request(`/top-rated?page=${page}&limit=${limit}`);
    } catch (error) {
      console.error('Failed to load top rated anime:', error);
      return [];
    }
  }

  static async getAnimeDetails(id) {
    try {
      const data = await this.request(`/${id}`);
      return this.normalizeAnimeData(data);
    } catch (error) {
      console.error('Failed to load anime details:', error);
      throw error;
    }
  }

  static async addToWatchlist(animeId) {
    try {
      return await this.request('/user/watchlist', {
        method: 'POST',
        body: JSON.stringify({ animeId }),
      });
    } catch (error) {
      console.error('Failed to add to watchlist:', error);
      throw error;
    }
  }

  static async removeFromWatchlist(animeId) {
    try {
      return await this.request(`/user/watchlist/${animeId}`, { method: 'DELETE' });
    } catch (error) {
      console.error('Failed to remove from watchlist:', error);
      throw error;
    }
  }

  static async addToFavorites(animeId) {
    try {
      return await this.request('/user/favorites', {
        method: 'POST',
        body: JSON.stringify({ animeId }),
      });
    } catch (error) {
      console.error('Failed to add to favorites:', error);
      throw error;
    }
  }

  static async getPopular(page = 1, limit = 12) {
    try {
      return await this.request(`/popular?page=${page}&limit=${limit}`);
    } catch (error) {
      console.error('Failed to load popular anime:', error);
      return [];
    }
  }

  static async getByGenre(genre, page = 1, limit = 12) {
    try {
      return await this.request(`/genre/${genre}?page=${page}&limit=${limit}`);
    } catch (error) {
      console.error('Failed to load anime by genre:', error);
      return [];
    }
  }

  // Data normalization for your specific structure
  static normalizeAnimeData(data) {
    return {
      id: data._id, // Using _id from your data
      title: data.title,
      description: data.description,
      image: data.poster_url, // Using poster_url from your data
      poster: data.poster_url,
      episodes: data.episodes ? data.episodes.length : 0,
      totalEpisodes: data.episodes ? data.episodes.length : 0,
      year: data.year || new Date().getFullYear(),
      type: data.type || 'TV',
      status: data.status || 'completed',
      rating: data.rating || 'N/A',
      genres: data.genres || []
    };
  }

  // Normalize episode data for your structure
  static normalizeEpisodeData(episode, animeId) {
    return {
      id: `${animeId}-${episode.number}`,
      number: episode.number,
      title: episode.title,
      video_url: episode.video_url, // Direct video URL from your data
      description: episode.description || `Episode ${episode.number}`,
      duration: episode.duration || 1440, // 24 minutes default
      thumbnail: episode.thumbnail || `https://via.placeholder.com/300x169?text=Episode+${episode.number}`,
      airDate: episode.airDate || new Date().toISOString(),
      isWatched: episode.isWatched || false,
      progress: episode.progress || 0
    };
  }
}

// Updated Video Player API Service for your data structure
class VideoPlayerApiService {
  static baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/anime';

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
      
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return await response.json();
      }
      return await response.text();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  static async getAnimeDetails(animeId) {
    try {
      const data = await this.request(`/${animeId}`);
      return this.normalizeAnimeData(data);
    } catch (error) {
      console.error('Failed to fetch anime details:', error);
      throw error;
    }
  }

  static async getEpisodes(animeId) {
    try {
      // Get anime details which includes episodes array
      const data = await this.request(`/${animeId}`);
      const episodes = data.episodes || [];
      return episodes.map(episode => this.normalizeEpisodeData(episode, animeId));
    } catch (error) {
      console.error('Failed to fetch episodes:', error);
      return [];
    }
  }

  static async getVideoSources(animeId, episodeNumber) {
    try {
      // Get anime details first
      const data = await this.request(`/${animeId}`);
      const episode = data.episodes?.find(ep => ep.number === episodeNumber);
      
      if (!episode || !episode.video_url) {
        throw new Error('Episode not found or no video URL');
      }

      // Return video sources based on your data structure
      return {
        sources: [
          {
            quality: '1080p',
            url: episode.video_url,
            server: 'Primary Server'
          }
        ],
        subtitles: [
          // Add subtitle URLs if you have them
          // { language: 'English', url: episode.subtitle_url }
        ]
      };
    } catch (error) {
      console.error('Failed to fetch video sources:', error);
      // Return fallback for testing
      return {
        sources: [
          {
            quality: '1080p',
            url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
            server: 'Fallback Server'
          }
        ],
        subtitles: []
      };
    }
  }

  static async updateWatchProgress(animeId, episodeNumber, currentTime, duration) {
    try {
      await this.request(`/${animeId}/episode/${episodeNumber}/progress`, {
        method: 'POST',
        body: JSON.stringify({ 
          currentTime, 
          duration,
          progress: (currentTime / duration) * 100
        }),
      });
    } catch (error) {
      console.error('Failed to save watch progress:', error);
    }
  }

  static async markEpisodeWatched(animeId, episodeNumber) {
    try {
      await this.request(`/${animeId}/episode/${episodeNumber}/watched`, {
        method: 'POST',
      });
    } catch (error) {
      console.error('Failed to mark episode as watched:', error);
    }
  }

  static async getWatchProgress(animeId, episodeNumber) {
    try {
      const data = await this.request(`/${animeId}/episode/${episodeNumber}/progress`);
      return data.currentTime || 0;
    } catch (error) {
      console.error('Failed to get watch progress:', error);
      return 0;
    }
  }

  static async addToWatchlist(animeId) {
    try {
      await this.request(`/${animeId}/watchlist`, {
        method: 'POST',
      });
    } catch (error) {
      console.error('Failed to add to watchlist:', error);
    }
  }

  static async removeFromWatchlist(animeId) {
    try {
      await this.request(`/${animeId}/watchlist`, {
        method: 'DELETE',
      });
    } catch (error) {
      console.error('Failed to remove from watchlist:', error);
    }
  }

  // Data normalization methods for your structure
  static normalizeAnimeData(data) {
    return {
      id: data._id, // Using _id
      title: data.title,
      description: data.description,
      totalEpisodes: data.episodes ? data.episodes.length : 0,
      images: {
        poster: data.poster_url, // Using poster_url
        banner: data.banner_url || data.poster_url // Use banner_url if available, fallback to poster
      },
      rating: data.rating || 'N/A',
      year: data.year || new Date().getFullYear(),
      status: data.status || 'completed',
      type: data.type || 'TV',
      genres: data.genres || []
    };
  }

  static normalizeEpisodeData(episode, animeId) {
    return {
      id: `${animeId}-${episode.number}`,
      number: episode.number,
      title: episode.title,
      video_url: episode.video_url, // Keep original video_url
      description: episode.description || `Episode ${episode.number}`,
      duration: episode.duration || 1440, // 24 minutes in seconds
      thumbnail: episode.thumbnail || `https://via.placeholder.com/300x169?text=Episode+${episode.number}`,
      airDate: episode.airDate || new Date().toISOString(),
      isWatched: episode.isWatched || false,
      progress: episode.progress || 0
    };
  }
}

// Custom Hooks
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
    if (typeof window === 'undefined') {
        return initialValue;
    }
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
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      }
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

// Updated AnimeCard component for your data structure
const AnimeCard = ({ anime, onAnimeClick, isInWatchlist, isInFavorites, onToggleWatchlist, onToggleFavorites }) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [showActions, setShowActions] = useState(false);

  // Handle your specific data structure
  const getImageUrl = (anime) => {
    // Use poster_url from your data structure
    if (anime.poster_url) return anime.poster_url;
    if (anime.image) return anime.image;
    if (anime.poster) return anime.poster;
    return 'https://via.placeholder.com/300x400?text=No+Image';
  };

  const getTitle = (anime) => {
    return anime.title || 'Untitled';
  };

  const getRating = (anime) => {
    return anime.rating || 'N/A';
  };

  const getEpisodeCount = (anime) => {
    // Use episodes array length from your data
    if (anime.episodes && Array.isArray(anime.episodes)) {
      return anime.episodes.length;
    }
    if (anime.totalEpisodes) return anime.totalEpisodes;
    return '?';
  };

  const getAnimeId = (anime) => {
    // Use _id from your data structure
    return anime._id || anime.id;
  };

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
          src={getImageUrl(anime)}
          alt={getTitle(anime)}
          className={`w-full h-64 object-cover group-hover:scale-105 transition-transform duration-300 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
          onLoad={() => setImageLoaded(true)}
          onError={(e) => {
            e.target.src = 'https://via.placeholder.com/300x400?text=No+Image';
            setImageLoaded(true);
          }}
          loading="lazy"
        />
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        
        {/* Status badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          <span className="bg-blue-600 text-white px-1.5 py-0.5 rounded text-xs font-medium">SUB</span>
          {anime.hasDub && <span className="bg-green-600 text-white px-1.5 py-0.5 rounded text-xs font-medium">DUB</span>}
        </div>

        {/* Quality badge */}
        <div className="absolute top-2 right-2">
          <span className="bg-black/80 text-white px-1.5 py-0.5 rounded text-xs font-medium">HD</span>
        </div>

        {/* Episode count */}
        <div className="absolute bottom-2 right-2">
          <span className="bg-black/80 text-white px-1.5 py-0.5 rounded text-xs font-medium">
            {getEpisodeCount(anime)} EP
          </span>
        </div>

        {/* Action buttons overlay */}
        <div className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ${showActions ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
          <div className="flex items-center gap-2">
            <button 
              onClick={(e) => { e.stopPropagation(); onAnimeClick(anime); }} 
              className="bg-[#E50914] hover:bg-red-700 text-white p-3 rounded-full transition-colors"
            >
              <Play className="w-6 h-6" />
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); onToggleWatchlist(getAnimeId(anime)); }} 
              className={`p-2 rounded-full transition-colors ${isInWatchlist ? 'bg-blue-600 hover:bg-blue-700 text-white' : 'bg-black/60 hover:bg-black/80 text-white'}`}
            >
              <Bookmark className="w-4 h-4" />
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); onToggleFavorites(getAnimeId(anime)); }} 
              className={`p-2 rounded-full transition-colors ${isInFavorites ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-black/60 hover:bg-black/80 text-white'}`}
            >
              <Heart className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Anime info */}
      <div>
        <h3 className="text-white font-medium text-sm leading-tight group-hover:text-[#E50914] transition-colors line-clamp-2 mb-1">
          {getTitle(anime)}
        </h3>
        <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
          <span>{anime.type || 'TV'} • {anime.year || 'N/A'}</span>
          <div className="flex items-center gap-1">
            <Star className="w-3 h-3 text-yellow-400 fill-current" />
            <span>{getRating(anime)}</span>
          </div>
        </div>
        {anime.views && (
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <Eye className="w-3 h-3" />
            <span>{(anime.views / 1000000).toFixed(1)}M views</span>
          </div>
        )}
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
  const [genres, setGenres] = useState([]);
  const debouncedQuery = useDebounce(query, 300);
  const inputRef = useRef(null);

  // Load genres on mount
  useEffect(() => {
    const loadGenres = async () => {
      try {
        const genresData = await ApiService.getGenres();
        setGenres(genresData);
      } catch (error) {
        console.error('Failed to load genres:', error);
      }
    };
    loadGenres();
  }, []);

  const performSearch = useCallback(async () => {
    if (!debouncedQuery.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const data = await ApiService.searchAnime(debouncedQuery, filters);
      setResults(Array.isArray(data) ? data : data.results || data.data || []);
    } catch (error) {
      console.error('Search failed:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, filters]);

  useEffect(() => {
    if (isOpen) {
      performSearch();
    }
  }, [debouncedQuery, filters, isOpen, performSearch]);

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
              <select 
                value={filters.genre} 
                onChange={(e) => setFilters({...filters, genre: e.target.value})} 
                className="bg-[#0B0B0B] border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-[#E50914]"
              >
                <option value="">All Genres</option>
                {genres.map(genre => (
                  <option key={genre.id} value={genre.slug || genre.name}>
                    {genre.name}
                  </option>
                ))}
              </select>
              <select 
                value={filters.type} 
                onChange={(e) => setFilters({...filters, type: e.target.value})} 
                className="bg-[#0B0B0B] border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-[#E50914]"
              >
                <option value="">All Types</option>
                <option value="TV">TV</option>
                <option value="Movie">Movie</option>
                <option value="OVA">OVA</option>
                <option value="Special">Special</option>
              </select>
              <select 
                value={filters.status} 
                onChange={(e) => setFilters({...filters, status: e.target.value})} 
                className="bg-[#0B0B0B] border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-[#E50914]"
              >
                <option value="">All Status</option>
                <option value="completed">Completed</option>
                <option value="ongoing">Ongoing</option>
                <option value="upcoming">Upcoming</option>
              </select>
              <select 
                value={filters.year} 
                onChange={(e) => setFilters({...filters, year: e.target.value})} 
                className="bg-[#0B0B0B] border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-[#E50914]"
              >
                <option value="">All Years</option>
                {Array.from({length: 10}, (_, i) => new Date().getFullYear() - i).map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="max-h-[50vh] overflow-y-auto custom-scrollbar">
          {loading && <LoadingSpinner />}
          {!loading && results && results.length > 0 && (
            <div className="p-2">
              <p className="text-xs font-semibold text-gray-400 px-2 pb-2">RESULTS ({results.length})</p>
              <ul>
                {results.map(anime => (
                  <li
                    key={anime.id || anime._id}
                    onClick={() => {
                      onSearch(anime);
                      onClose();
                    }}
                    className="flex items-center gap-4 p-3 rounded-md hover:bg-[#E50914]/20 cursor-pointer"
                  >
                    <img 
                      src={anime.images?.poster || anime.image || anime.poster || 'https://via.placeholder.com/40x56?text=No+Image'} 
                      alt={anime.title || anime.name} 
                      className="w-10 h-14 object-cover rounded-md"
                      onError={(e) => {
                        e.target.src = 'https://via.placeholder.com/40x56?text=No+Image';
                      }}
                    />
                    <div>
                      <p className="text-white font-medium">{anime.title || anime.name}</p>
                      <p className="text-xs text-gray-400">{anime.year || 'N/A'} • {anime.type || 'TV'}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {!loading && (!results || results.length === 0) && debouncedQuery.trim() && (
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
      <div className="p-4 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-white">Notifications</h3>
          <button className="text-gray-400 hover:text-white text-sm">Mark all read</button>
        </div>
      </div>
      <div className="max-h-80 overflow-y-auto">
        {notifications && notifications.length > 0 ? (
          notifications.map((notif, index) => (
            <div key={index} className="p-4 border-b border-gray-800 hover:bg-[#0B0B0B] cursor-pointer">
              <div className="flex gap-3">
                <div className="w-2 h-2 bg-[#E50914] rounded-full mt-2 flex-shrink-0"></div>
                <div>
                  <p className="text-white text-sm font-medium">New episode available</p>
                  <p className="text-gray-400 text-xs mt-1">Your favorite anime has a new episode</p>
                  <p className="text-gray-500 text-xs mt-2">2 hours ago</p>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="p-8 text-center text-gray-400">
            <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>No new notifications</p>
          </div>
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
            <button onClick={onClose} className="text-gray-400 hover:text-white">
              <X className="w-6 h-6" />
            </button>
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
  const router = useRouter();
  
  // State Management
  const [activeTab, setActiveTab] = useState('trending');
  const [searchPanelOpen, setSearchPanelOpen] = useState(false);
  const [notificationPanelOpen, setNotificationPanelOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Data State
  const [animeData, setAnimeData] = useState({ trending: [], latest: [], topRated: [], popular: [] });
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [error, setError] = useState(null);
  
  // User State
  const [watchlist, setWatchlist] = useLocalStorage('watchlist', []);
  const [favorites, setFavorites] = useLocalStorage('favorites', []);
  const [theme, setTheme] = useLocalStorage('theme', 'dark');
  
  // Refs
  const notificationRef = useRef(null);

  // Get current tab data
  const getCurrentTabData = () => {
    switch (activeTab) {
      case 'trending': return animeData.trending;
      case 'latest': return animeData.latest;
      case 'topRated': return animeData.topRated;
      case 'popular': return animeData.popular;
      default: return animeData.trending;
    }
  };

  // Load more anime for current tab
  const loadMoreAnime = useCallback(async () => {
    if (loading || !hasMore) return;
    
    setLoading(true);
    try {
      let newData = [];
      const nextPage = page + 1;
      
      switch (activeTab) {
        case 'trending':
          newData = await ApiService.getTrending(nextPage);
          break;
        case 'latest':
          newData = await ApiService.getLatest(nextPage);
          break;
        case 'topRated':
          newData = await ApiService.getTopRated(nextPage);
          break;
        case 'popular':
          newData = await ApiService.getPopular(nextPage);
          break;
      }

      const dataArray = Array.isArray(newData) ? newData : newData.results || newData.data || [];
      
      if (dataArray.length === 0) {
        setHasMore(false);
      } else {
        setAnimeData(prev => ({
          ...prev,
          [activeTab]: [...prev[activeTab], ...dataArray]
        }));
        setPage(nextPage);
      }
    } catch (error) {
      console.error('Failed to load more anime:', error);
      setError('Failed to load more anime');
    } finally {
      setLoading(false);
    }
  }, [page, loading, hasMore, activeTab]);
  
  // Initial data fetch
  useEffect(() => {
    const fetchInitialData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [trending, latest, topRated, popular] = await Promise.allSettled([
          ApiService.getTrending(1, 12),
          ApiService.getLatest(1, 12),
          ApiService.getTopRated(1, 12),
          ApiService.getPopular(1, 12)
        ]);

        const processResult = (result) => {
          if (result.status === 'fulfilled') {
            const data = result.value;
            return Array.isArray(data) ? data : data.results || data.data || [];
          }
          return [];
        };

        setAnimeData({
          trending: processResult(trending),
          latest: processResult(latest),
          topRated: processResult(topRated),
          popular: processResult(popular)
        });
      } catch (error) {
        console.error("Failed to fetch initial data", error);
        setError('Failed to load anime data. Please check your connection.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchInitialData();
  }, []);

  // Reset pagination when tab changes
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setPage(1);
    setHasMore(true);
    setError(null);
  };

  const toggleWatchlist = async (animeId) => {
    try {
      if (watchlist.includes(animeId)) {
        await ApiService.removeFromWatchlist(animeId);
        setWatchlist(prev => prev.filter(id => id !== animeId));
      } else {
        await ApiService.addToWatchlist(animeId);
        setWatchlist(prev => [...prev, animeId]);
      }
    } catch (error) {
      console.error('Failed to update watchlist:', error);
      // Fallback to local storage only
      setWatchlist(prev => 
        prev.includes(animeId) 
          ? prev.filter(id => id !== animeId) 
          : [...prev, animeId]
      );
    }
  };

  const toggleFavorites = async (animeId) => {
    try {
      if (favorites.includes(animeId)) {
        // Note: You'll need to implement removeFromFavorites in your API
        setFavorites(prev => prev.filter(id => id !== animeId));
      } else {
        await ApiService.addToFavorites(animeId);
        setFavorites(prev => [...prev, animeId]);
      }
    } catch (error) {
      console.error('Failed to update favorites:', error);
      // Fallback to local storage only
      setFavorites(prev => 
        prev.includes(animeId) 
          ? prev.filter(id => id !== animeId) 
          : [...prev, animeId]
      );
    }
  };

  // Infinite Scroll Hook
  useInfiniteScroll(loadMoreAnime, hasMore);

  // Event Handlers - UPDATED WITH PROPER NAVIGATION
  const handleAnimeClick = (anime) => {
    const animeId = anime.id || anime._id;
    // Navigate to video player with episode 1
    router.push(`/watch?id=${animeId}&episode=1`);
  };
  
  const handleSearch = (anime) => {
    const animeId = anime.id || anime._id;
    // Navigate to video player from search
    router.push(`/watch?id=${animeId}&episode=1`);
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

  const currentData = getCurrentTabData();
  const featuredAnime = currentData[0];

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
        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .line-clamp-3 {
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      `}</style>
      
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      
      {/* Header */}
      <header className="bg-[#18181B] border-b border-gray-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-8">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setSidebarOpen(!sidebarOpen)} 
                  className="text-gray-400 hover:text-white md:hidden"
                >
                  <Menu className="w-6 h-6" />
                </button>
                <div className="text-[#E50914] font-bold text-2xl">sakuraTV</div>
              </div>
              <nav className="hidden md:flex items-center gap-6">
                <a href="#" className="text-gray-300 hover:text-white transition-colors">Home</a>
                <a href="/anime-list" className="text-gray-300 hover:text-white">Anime List</a>
                <a href="#" className="text-gray-300 hover:text-white transition-colors">Movies</a>
              </nav>
            </div>
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setSearchPanelOpen(true)} 
                className="text-gray-400 hover:text-white transition-colors flex items-center gap-2"
              >
                <Search className="w-5 h-5" />
                <span className="hidden lg:inline text-sm">Search (Ctrl+K)</span>
              </button>
              <div className="relative" ref={notificationRef}>
                <button 
                  onClick={() => setNotificationPanelOpen(!notificationPanelOpen)} 
                  className="text-gray-400 hover:text-white transition-colors relative"
                >
                  <Bell className="w-5 h-5" />
                </button>
                <NotificationPanel 
                  isOpen={notificationPanelOpen} 
                  onClose={() => setNotificationPanelOpen(false)} 
                  notifications={[]} 
                />
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} 
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </button>
              </div>
              <Login />
            </div>
          </div>
        </div>
      </header>

      {/* Featured Section */}
      {featuredAnime && (
        <section className="relative h-[500px] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B0B0B] via-[#0B0B0B]/80 to-transparent z-10" />
          <img 
            src={featuredAnime.images?.banner || featuredAnime.banner || featuredAnime.images?.poster || featuredAnime.image} 
            alt="Featured" 
            className="w-full h-full object-cover"
            onError={(e) => {
              e.target.src = 'https://via.placeholder.com/1200x500?text=Featured+Anime';
            }}
          />
          <div className="absolute inset-0 z-20 flex items-center">
            <div className="max-w-7xl mx-auto px-6 w-full">
              <div className="max-w-2xl">
                <h1 className="text-4xl lg:text-5xl font-bold mb-4">
                  {featuredAnime.title || featuredAnime.name}
                </h1>
                <p className="text-gray-300 mb-6 leading-relaxed line-clamp-3">
                  {featuredAnime.description || featuredAnime.synopsis || 'No description available.'}
                </p>
                <div className="flex items-center gap-4 mb-6">
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <Star className="w-4 h-4 text-yellow-400 fill-current" />
                    <span>{featuredAnime.rating?.average || featuredAnime.score || featuredAnime.rating || 'N/A'}</span>
                  </div>
                  <span className="text-gray-400">•</span>
                  <span className="text-sm text-gray-300">{featuredAnime.year || 'N/A'}</span>
                  <span className="text-gray-400">•</span>
                  <span className="text-sm text-gray-300">{featuredAnime.type || 'TV'}</span>
                </div>
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => handleAnimeClick(featuredAnime)} 
                    className="bg-[#E50914] hover:bg-red-700 text-white px-8 py-3 rounded-lg font-medium flex items-center gap-2 transition-colors"
                  >
                    <Play className="w-5 h-5" />
                    Watch Now
                  </button>
                  <button 
                    onClick={() => toggleWatchlist(featuredAnime.id || featuredAnime._id)}
                    className="bg-gray-800 hover:bg-gray-700 text-white px-6 py-3 rounded-lg font-medium flex items-center gap-2 transition-colors"
                  >
                    <Plus className="w-5 h-5" />
                    Add to List
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Error Display */}
        {error && (
          <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-4 mb-8">
            <div className="flex items-center gap-2 text-red-400">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-8 border-b border-gray-800">
            <button 
              onClick={() => handleTabChange('trending')} 
              className={`pb-4 px-1 font-medium transition-colors ${activeTab === 'trending' ? 'text-[#E50914] border-b-2 border-[#E50914]' : 'text-gray-400 hover:text-white'}`}
            >
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Trending
              </div>
            </button>
            <button 
              onClick={() => handleTabChange('latest')} 
              className={`pb-4 px-1 font-medium transition-colors ${activeTab === 'latest' ? 'text-[#E50914] border-b-2 border-[#E50914]' : 'text-gray-400 hover:text-white'}`}
            >
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Latest
              </div>
            </button>
            <button 
              onClick={() => handleTabChange('topRated')} 
              className={`pb-4 px-1 font-medium transition-colors ${activeTab === 'topRated' ? 'text-[#E50914] border-b-2 border-[#E50914]' : 'text-gray-400 hover:text-white'}`}
            >
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4" />
                Top Rated
              </div>
            </button>
            <button 
              onClick={() => handleTabChange('popular')} 
              className={`pb-4 px-1 font-medium transition-colors ${activeTab === 'popular' ? 'text-[#E50914] border-b-2 border-[#E50914]' : 'text-gray-400 hover:text-white'}`}
            >
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4" />
                Popular
              </div>
            </button>
          </div>
        </div>

        {/* Anime Grid */}
        {loading && currentData.length === 0 ? (
          <LoadingSpinner />
        ) : currentData.length > 0 ? (
          <>
            <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6'>
              {currentData.map((anime) => (
                <AnimeCard 
                  key={anime.id || anime._id} 
                  anime={anime} 
                  onAnimeClick={handleAnimeClick} 
                  isInWatchlist={watchlist.includes(anime.id || anime._id)} 
                  isInFavorites={favorites.includes(anime.id || anime._id)} 
                  onToggleWatchlist={toggleWatchlist} 
                  onToggleFavorites={toggleFavorites} 
                />
              ))}
            </div>
            {loading && <LoadingSpinner />}
            {!hasMore && !loading && (
              <div className="text-center mt-12 text-gray-500">
                <p>You've reached the end!</p>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12 text-gray-400">
            <p>No anime found for this category.</p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-[#18181B] border-t border-gray-800 mt-16">
        <div className="max-w-7xl mx-auto px-6 py-12 text-center">
          <p className="text-gray-500 text-sm">© 2025 sakuraTV. All rights reserved.</p>
        </div>
      </footer>

      {/* Search Panel */}
      <SearchPanel
        isOpen={searchPanelOpen}
        onClose={() => setSearchPanelOpen(false)}
        onSearch={handleSearch}
      />
    </div>
  );
};

export default HomePage;