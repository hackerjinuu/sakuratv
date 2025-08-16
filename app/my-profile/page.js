"use client";
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  User, History, Heart, Bell, Settings, LogOut, ChevronRight, Share2,
  LogIn, Eye, EyeOff, UserPlus, Loader2, Play, Star, Clock, Download, 
  ArrowLeft, ServerCrash, Home, Edit3, Calendar, Trophy, Filter,
  Search, MoreVertical, Grid, List, TrendingUp, Award, Target,
  Bookmark, ChevronDown, Menu, X, Plus, Trash2, BarChart3, MapPin,
  MessageCircle, Users, Zap, Flame as Fire, Activity, Shield, Gift
} from 'lucide-react';

// ====================================================================================
// 1. ZUSTAND PROFILE STORE (from profileStore.js)
// This section contains the state management logic for the user profile.
// ====================================================================================

// API base URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://sakuratv-backend.onrender.com/api';

// A helper function for authenticated API requests
const apiRequest = async (endpoint, options = {}) => {
  // Get auth token from the store
  const token = useProfileStore.getState().token;
  if (!token) {
    // Do not send request if token is not available
    console.warn('Authentication token not found. API request cancelled.');
    return;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'API request failed');
  }
  return data;
};

export const useProfileStore = create(
  persist(
    (set, get) => ({
      isLoggedIn: false,
      user: null,
      token: null,
      watchlist: [], // Stores only anime IDs
      favorites: [], // Stores only anime IDs

      // Function to fetch user data (watchlist, favorites)
      fetchUserData: async () => {
        if (!get().isLoggedIn) return;
        try {
          console.log("Fetching user data from API...");
          // Fetch watchlist and favorites from the API simultaneously
          const [watchlistData, favoritesData] = await Promise.all([
            apiRequest('/user/watchlist'),
            apiRequest('/user/favorites')
          ]);

          // Update the state (store only IDs)
          set({ 
            watchlist: watchlistData.watchlist.map(item => item.animeId),
            favorites: favoritesData.favorites.map(item => item.animeId)
          });
          console.log("User data fetched successfully:", { watchlist: get().watchlist, favorites: get().favorites });
        } catch (error) {
          console.error("Failed to fetch user data:", error);
          // Can handle token invalidation and logout here
        }
      },

      // Login Action
      login: async (email, password) => {
        try {
          const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
          });

          const data = await response.json();

          if (!response.ok || !data.success) {
            throw new Error(data.message || 'Login failed. Please check your credentials.');
          }

          const { user, token } = data;

          // Update state
          set({ isLoggedIn: true, user, token });
          
          // Fetch user data after login
          await get().fetchUserData();

          return user;
        } catch (error) {
          console.error('Login failed:', error);
          set({ isLoggedIn: false, user: null, token: null });
          throw error;
        }
      },

      // Register Action
      register: async (username, email, password, confirmPassword) => {
        try {
          const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password, confirmPassword }),
          });

          const data = await response.json();

          if (!response.ok || !data.success) {
            throw new Error(data.message || 'Registration failed. Please try again.');
          }

          const { user, token } = data;

          // Update state (lists will be empty for a new user)
          set({ isLoggedIn: true, user, token, watchlist: [], favorites: [] });

          return user;
        } catch (error) {
          console.error('Registration failed:', error);
          set({ isLoggedIn: false, user: null, token: null });
          throw error;
        }
      },

      // Logout Action
      logout: () => {
        // Reset everything on logout
        set({ isLoggedIn: false, user: null, token: null, watchlist: [], favorites: [] });
      },

      // Action to update user data
      updateUser: (updatedData) => {
        set((state) => ({
          user: { ...state.user, ...updatedData },
        }));
      },

      // Action to add/remove anime from watchlist
      toggleWatchlist: async (animeId) => {
        const { watchlist, isLoggedIn } = get();
        if (!isLoggedIn) {
          console.log("User is not logged in. Watchlist will not be updated.");
          return;
        }

        const isInWatchlist = watchlist.includes(animeId);
        
        // Optimistic Update: Update UI immediately
        const newWatchlist = isInWatchlist
          ? watchlist.filter((id) => id !== animeId)
          : [...watchlist, animeId];
        set({ watchlist: newWatchlist });

        try {
          // Make backend API call
          if (isInWatchlist) {
            await apiRequest(`/user/watchlist/${animeId}`, { method: 'DELETE' });
          } else {
            await apiRequest('/user/watchlist', { 
              method: 'POST',
              body: JSON.stringify({ animeId })
            });
          }
          console.log("Watchlist has been updated on the backend.");
        } catch (error) {
          console.error("Watchlist update failed:", error);
          // If it fails, revert to the old state
          set({ watchlist }); 
        }
      },

      // Action to add/remove anime from favorites
      toggleFavorites: async (animeId) => {
        const { favorites, isLoggedIn } = get();
        if (!isLoggedIn) {
          console.log("User is not logged in. Favorites will not be updated.");
          return;
        }

        const isInFavorites = favorites.includes(animeId);

        // Optimistic Update
        const newFavorites = isInFavorites
          ? favorites.filter((id) => id !== animeId)
          : [...favorites, animeId];
        set({ favorites: newFavorites });

        try {
          // Make backend API call
          if (isInFavorites) {
            await apiRequest(`/user/favorites/${animeId}`, { method: 'DELETE' });
          } else {
            await apiRequest('/user/favorites', {
              method: 'POST',
              body: JSON.stringify({ animeId })
            });
          }
          console.log("Favorites have been updated on the backend.");
        } catch (error) {
          console.error("Favorites update failed:", error);
          // If it fails, revert to the old state
          set({ favorites });
        }
      },
    }),
    {
      name: 'profile-storage', // key for localStorage
      partialize: (state) => ({
        isLoggedIn: state.isLoggedIn,
        user: state.user,
        token: state.token,
        watchlist: state.watchlist,
        favorites: state.favorites,
      }),
    }
  )
);

export const getAuthToken = () => useProfileStore.getState().token;


// ====================================================================================
// 2. REACT FRONTEND COMPONENT (from page.js)
// This section contains the UI and component logic for the user profile page.
// It now uses the real `useProfileStore` defined above.
// ====================================================================================

// Mock API Service for fetching detailed content not managed by the profile store
const api = {
  getProfileStats: async () => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    return {
      watched: 0,
      watchlist: 0,
      avgRating: 0,
      totalHours: 0,
      reviewsWritten: 0,
      genresExplored: 0,
      completionRate: 0,
      streak: 0
    };
  },
  updateProfilePhoto: async (imageUrl) => {
    console.log("Mock API: Updating profile photo to", imageUrl);
    await new Promise(resolve => setTimeout(resolve, 1000));
    return { success: true };
  },
  getAnimeByIds: async (ids) => {
    if (!ids || ids.length === 0) return [];
    await new Promise(resolve => setTimeout(resolve, 1000));
    const mockAllAnime = [
      { id: '1', title: 'Jujutsu Kaisen', details: 'Season 2, Episode 18', progress: 75, image: 'https://placehold.co/100x150/7c0f0f/ffffff?text=JJK', rating: 9.2, genre: 'Action', year: 2023, status: 'watching', lastWatched: '2 hours ago' },
      { id: '2', title: 'One Piece', details: 'Episode 1071', progress: 50, image: 'https://placehold.co/100x150/0f3a7c/ffffff?text=OP', rating: 8.8, genre: 'Adventure', year: 1999, status: 'watching', lastWatched: '1 day ago' },
      { id: '3', title: 'Solo Leveling', details: 'Season 1, Episode 5', progress: 90, image: 'https://placehold.co/100x150/4c0f7c/ffffff?text=SL', rating: 9.5, genre: 'Action', year: 2024, status: 'watching', lastWatched: '3 hours ago' },
      { id: '4', title: 'Frieren: Beyond Journey\'s End', details: 'Airing', image: 'https://placehold.co/100x150/cccccc/000000?text=Frieren', rating: 9.8, genre: 'Fantasy', year: 2023, status: 'plan-to-watch' },
      { id: '5', title: 'Vinland Saga', details: '2 Seasons', image: 'https://placehold.co/100x150/a68866/000000?text=Vinland', rating: 9.1, genre: 'Historical', year: 2019, status: 'completed' },
      { id: '6', title: 'Attack on Titan', details: 'Finished', image: 'https://placehold.co/100x150/8a3821/ffffff?text=AOT', rating: 8.9, genre: 'Action', year: 2013, status: 'completed' }
    ];
    return mockAllAnime.filter(anime => ids.includes(anime.id));
  },
  getAchievements: async () => {
    await new Promise(resolve => setTimeout(resolve, 800));
    return [
      { id: 1, name: 'First Watch', description: 'Watched your first anime', unlocked: true, icon: Play, rarity: 'common' },
      { id: 2, name: '100 Hours Club', description: 'Watched 100+ hours of anime', unlocked: true, icon: Clock, rarity: 'uncommon' },
      { id: 3, name: 'Genre Explorer', description: 'Watched anime from 10+ genres', unlocked: true, icon: Target, rarity: 'rare' },
      { id: 4, name: 'Review Master', description: 'Write 50+ reviews', unlocked: false, icon: Edit3, rarity: 'epic' },
      { id: 5, name: 'Streak Master', description: 'Watch anime for 30 consecutive days', unlocked: true, icon: Fire, rarity: 'legendary' },
      { id: 6, name: 'Social Butterfly', description: 'Follow 100+ users', unlocked: false, icon: Users, rarity: 'rare' }
    ];
  },
  getRewardHistory: async () => {
    return apiRequest('/user/reward-history');
  }
};

// --- Enhanced UI Components ---

const StatsCard = ({ icon: Icon, title, value, subtitle, color = "red", trend }) => (
    <div className="bg-gradient-to-br from-gray-900/80 to-black/60 rounded-xl p-4 lg:p-6 border border-gray-800/50 hover:border-red-500/30 transition-all duration-300 group">
      <div className="flex items-center justify-between mb-3">
        <div className={`p-2 lg:p-3 bg-${color}-500/20 rounded-lg group-hover:bg-${color}-500/30 transition-colors`}>
          <Icon className={`h-5 w-5 lg:h-6 lg:w-6 text-${color}-400`} />
        </div>
        {trend && (
          <div className="flex items-center text-green-400 text-xs lg:text-sm">
            <TrendingUp className="h-3 w-3 lg:h-4 lg:w-4 mr-1" />
            +{trend}%
          </div>
        )}
      </div>
      <div className="space-y-1">
        <div className="text-2xl lg:text-3xl font-bold text-white">{value}</div>
        <div className="text-xs lg:text-sm text-gray-400">{title}</div>
        {subtitle && <div className="text-xs text-gray-500">{subtitle}</div>}
      </div>
    </div>
  );
  
  const ProfileSection = ({ title, icon: Icon, onBack, children, actions }) => (
    <div className="bg-gradient-to-br from-gray-950 to-black border-2 border-red-900/30 rounded-2xl p-4 lg:p-8 shadow-2xl shadow-red-900/10 backdrop-blur-md">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 text-gray-400 hover:text-white hover:bg-red-900/20 rounded-lg transition-colors">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="p-2 bg-red-900/30 rounded-lg">
            <Icon className="h-5 w-5 lg:h-6 lg:w-6 text-red-400" />
          </div>
          <h2 className="text-xl lg:text-3xl font-bold text-white">{title}</h2>
        </div>
        {actions && <div className="flex gap-2">{actions}</div>}
      </div>
      <div>{children}</div>
    </div>
  );
  
  const AnimeCard = ({ anime, viewMode = 'grid', onRemove, showActions = false }) => {
    const [showMenu, setShowMenu] = useState(false);
    
    if (viewMode === 'list') {
      return (
        <div className="bg-gray-900/50 rounded-lg p-4 border border-transparent hover:border-red-800/50 hover:bg-red-900/10 transition-all duration-200">
          <div className="flex items-center space-x-4">
            <Image 
                src={anime.image} 
                alt={anime.title} 
                width={64}
                height={96}
                className="w-16 h-24 object-cover rounded-md flex-shrink-0" 
                onError={(e) => { e.target.src='https://placehold.co/100x150/ff0000/ffffff?text=Error'; }} 
            />
            <div className="flex-1 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-semibold text-white truncate text-lg">{anime.title}</h3>
                  <p className="text-sm text-gray-400 truncate">{anime.details}</p>
                  {anime.genre && <span className="text-xs bg-red-900/30 text-red-300 px-2 py-1 rounded-full inline-block mt-1">{anime.genre}</span>}
                </div>
                <div className="flex items-center gap-4 flex-shrink-0">
                  {anime.rating && <div className="flex items-center text-yellow-400"><Star className="h-4 w-4 fill-current mr-1" /><span className="text-sm font-semibold">{anime.rating}</span></div>}
                  {anime.lastWatched && <div className="text-xs text-gray-500">{anime.lastWatched}</div>}
                  {showActions && (
                    <div className="relative">
                      <button onClick={() => setShowMenu(!showMenu)} className="p-1 hover:bg-gray-700 rounded transition-colors"><MoreVertical className="h-4 w-4 text-gray-400" /></button>
                      {showMenu && (
                        <div className="absolute right-0 mt-1 bg-gray-800 rounded-lg shadow-lg border border-gray-700 py-1 z-10 min-w-[120px]">
                          <button onClick={() => { onRemove?.(anime.id); setShowMenu(false); }} className="w-full text-left px-3 py-2 text-sm text-red-400 hover:bg-gray-700 transition-colors">Remove</button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              {anime.progress !== undefined && <div className="w-full bg-gray-700 rounded-full h-1.5 mt-3"><div className="bg-red-600 h-1.5 rounded-full transition-all duration-300" style={{ width: `${anime.progress}%` }}></div></div>}
            </div>
          </div>
        </div>
      );
    }
  
    return (
      <div className="bg-gray-900/50 rounded-lg overflow-hidden hover:bg-red-900/10 transition-all duration-200 border border-transparent hover:border-red-800/50 group">
        <div className="relative">
          <Image 
            src={anime.image} 
            alt={anime.title} 
            width={200}
            height={224}
            className="w-full h-48 lg:h-56 object-cover" 
            onError={(e) => { e.target.src='https://placehold.co/100x150/ff0000/ffffff?text=Error'; }} 
          />
          {anime.rating && <div className="absolute top-2 left-2 bg-black/80 rounded-full px-2 py-1 flex items-center"><Star className="h-3 w-3 fill-yellow-400 text-yellow-400 mr-1" /><span className="text-xs text-white font-semibold">{anime.rating}</span></div>}
          {showActions && (
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => onRemove?.(anime.id)} className="bg-red-600/80 hover:bg-red-600 p-2 rounded-full transition-colors"><Trash2 className="h-4 w-4 text-white" /></button>
            </div>
          )}
        </div>
        <div className="p-4">
          <h3 className="font-semibold text-white truncate mb-1">{anime.title}</h3>
          <p className="text-sm text-gray-400 truncate mb-2">{anime.details}</p>
          <div className="flex items-center justify-between text-xs">
            {anime.genre && <span className="bg-red-900/30 text-red-300 px-2 py-1 rounded-full">{anime.genre}</span>}
            {anime.year && <span className="text-gray-500">{anime.year}</span>}
          </div>
          {anime.progress !== undefined && <div className="w-full bg-gray-700 rounded-full h-1.5 mt-3"><div className="bg-red-600 h-1.5 rounded-full transition-all duration-300" style={{ width: `${anime.progress}%` }}></div></div>}
        </div>
      </div>
    );
  };
  
  const AchievementCard = ({ achievement }) => {
    const Icon = achievement.icon;
    const rarityColors = { common: 'border-gray-500 bg-gray-500/10', uncommon: 'border-green-500 bg-green-500/10', rare: 'border-blue-500 bg-blue-500/10', epic: 'border-purple-500 bg-purple-500/10', legendary: 'border-yellow-500 bg-yellow-500/10' };
  
    return (
      <div className={`rounded-lg p-4 border-2 transition-all duration-300 ${achievement.unlocked ? rarityColors[achievement.rarity] : 'border-gray-700 bg-gray-800/30 opacity-60'} hover:scale-105`}>
        <div className="flex items-center gap-3 mb-2">
          <div className={`p-2 rounded-lg ${achievement.unlocked ? 'bg-current/20' : 'bg-gray-700'}`}><Icon className={`h-5 w-5 ${achievement.unlocked ? 'text-current' : 'text-gray-500'}`} /></div>
          <div className="flex-1">
            <h4 className={`font-semibold ${achievement.unlocked ? 'text-white' : 'text-gray-400'}`}>{achievement.name}</h4>
            <p className="text-xs text-gray-500 capitalize">{achievement.rarity}</p>
          </div>
          {achievement.unlocked && <Trophy className="h-4 w-4 text-yellow-400" />}
        </div>
        <p className={`text-sm ${achievement.unlocked ? 'text-gray-300' : 'text-gray-500'}`}>{achievement.description}</p>
      </div>
    );
  };

// --- Content Components ---

const RewardHistoryContent = () => {
    const [history, setHistory] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchHistory = async () => {
            setIsLoading(true);
            try {
                const data = await api.getRewardHistory();
                setHistory(data.rewardHistory || []);
            } catch (error) {
                console.error("Failed to fetch reward history:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchHistory();
    }, []);

    if (isLoading) {
        return <div className="flex justify-center items-center p-8"><Loader2 className="h-8 w-8 animate-spin text-red-500" /></div>;
    }

    if (history.length === 0) {
        return (
            <div className="text-center text-gray-500 py-16">
                <Gift className="mx-auto h-12 w-12 mb-4 opacity-50" />
                <p className="text-lg">No rewards earned yet.</p>
                <p>Interact with the community to earn XP!</p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto">
            <table className="min-w-full bg-gray-900/50 rounded-lg">
                <thead className="bg-red-900/20">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-red-300 uppercase tracking-wider">Reason</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-red-300 uppercase tracking-wider">XP Earned</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-red-300 uppercase tracking-wider">Date</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                    {history.map((item, index) => (
                        <tr key={index} className="hover:bg-gray-800/50 transition-colors">
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-white">{item.reason}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-400">+{item.amount} XP</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">{new Date(item.date).toLocaleString()}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};


const WatchlistContent = () => {
    const { watchlist, toggleWatchlist } = useProfileStore(); // Get toggle function from store
    const [animeDetails, setAnimeDetails] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [viewMode, setViewMode] = useState('grid');
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('title');
  
    useEffect(() => {
      const fetchDetails = async () => {
        setIsLoading(true);
        try {
          const details = await api.getAnimeByIds(watchlist);
          setAnimeDetails(details);
        } catch (error) {
          console.error("Watchlist fetch failed:", error);
        } finally {
          setIsLoading(false);
        }
      };
      if (watchlist.length > 0) {
        fetchDetails();
      } else {
        setAnimeDetails([]);
        setIsLoading(false);
      }
    }, [watchlist]);
  
    const handleRemove = async (animeId) => {
      // The toggleWatchlist action is optimistic, so UI updates instantly.
      await toggleWatchlist(animeId);
    };
  
    const filteredAnime = animeDetails
      .filter(anime => anime.title.toLowerCase().includes(searchTerm.toLowerCase()))
      .sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
        if (sortBy === 'year') return (b.year || 0) - (a.year || 0);
        return 0;
      });
  
    if (isLoading) return <div className="space-y-4">{[...Array(6)].map((_, i) => <div key={i} className="h-32 bg-gray-900/50 rounded-lg animate-pulse" />)}</div>;
  
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input type="text" placeholder="Search watchlist..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500/50" />
          </div>
          <div className="flex items-center gap-2">
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500/50">
              <option value="title">Sort by Title</option>
              <option value="rating">Sort by Rating</option>
              <option value="year">Sort by Year</option>
            </select>
            <div className="flex bg-gray-800/50 rounded-lg border border-gray-700">
              <button onClick={() => setViewMode('grid')} className={`p-2 rounded-l-lg transition-colors ${viewMode === 'grid' ? 'bg-red-600 text-white' : 'text-gray-400 hover:text-white'}`}><Grid className="h-4 w-4" /></button>
              <button onClick={() => setViewMode('list')} className={`p-2 rounded-r-lg transition-colors ${viewMode === 'list' ? 'bg-red-600 text-white' : 'text-gray-400 hover:text-white'}`}><List className="h-4 w-4" /></button>
            </div>
          </div>
        </div>
        {filteredAnime.length === 0 ? (
          <div className="text-center text-gray-500 py-16">
            <Heart className="mx-auto h-12 w-12 mb-4 opacity-50" />
            <p className="text-lg">{searchTerm ? 'No anime found matching your search.' : 'Your watchlist is empty.'}</p>
          </div>
        ) : (
          <div className={viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6' : 'space-y-4'}>
            {filteredAnime.map(anime => <AnimeCard key={anime.id} anime={anime} viewMode={viewMode} showActions={true} onRemove={handleRemove} />)}
          </div>
        )}
      </div>
    );
  };
  
  const FavoritesContent = () => {
    const { favorites } = useProfileStore();
    const [animeDetails, setAnimeDetails] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
  
    useEffect(() => {
      const fetchDetails = async () => {
        setIsLoading(true);
        try {
          const details = await api.getAnimeByIds(favorites);
          setAnimeDetails(details);
        } catch (error) {
          console.error("Favorites fetch failed:", error);
        } finally {
          setIsLoading(false);
        }
      };
      if (favorites.length > 0) {
        fetchDetails();
      } else {
        setAnimeDetails([]);
        setIsLoading(false);
      }
    }, [favorites]);
  
    if (isLoading) return <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">{[...Array(4)].map((_, i) => <div key={i} className="h-80 bg-gray-900/50 rounded-lg animate-pulse" />)}</div>;
    if (animeDetails.length === 0) return <div className="text-center text-gray-500 py-16"><Star className="mx-auto h-12 w-12 mb-4 opacity-50" /><p className="text-lg">You haven&apos;t favorited any anime yet.</p></div>;
  
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {animeDetails.map(anime => <AnimeCard key={anime.id} anime={anime} />)}
      </div>
    );
  };
  
  // Moved recentlyWatched outside the component to prevent re-creation on every render.
  const recentlyWatched = ['1', '2', '6']; 
  
  const HistoryContent = () => {
    const [animeDetails, setAnimeDetails] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
  
    useEffect(() => {
      const fetchDetails = async () => {
        setIsLoading(true);
        try {
          const details = await api.getAnimeByIds(recentlyWatched);
          setAnimeDetails(details);
        } catch (error) {
          console.error("History fetch failed:", error);
        } finally {
          setIsLoading(false);
        }
      };
      if (recentlyWatched.length > 0) {
        fetchDetails();
      } else {
        setIsLoading(false);
      }
    }, []); // Dependency array is now empty as recentlyWatched is stable.
  
    if (isLoading) return <div className="space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-32 bg-gray-900/50 rounded-lg animate-pulse" />)}</div>;
    if (animeDetails.length === 0) return <div className="text-center text-gray-500 py-16"><Clock className="mx-auto h-12 w-12 mb-4 opacity-50" /><p className="text-lg">No recent watch history.</p></div>;
  
    return <div className="space-y-4">{animeDetails.map(anime => <AnimeCard key={anime.id} anime={anime} viewMode="list" />)}</div>;
  };

const AchievementsContent = () => {
    const [achievements, setAchievements] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
  
    useEffect(() => {
      const fetchAchievements = async () => {
        setIsLoading(true);
        try {
          const data = await api.getAchievements();
          setAchievements(data);
        } catch (error) {
          console.error("Achievements fetch failed:", error);
        } finally {
          setIsLoading(false);
        }
      };
      fetchAchievements();
    }, []);
  
    if (isLoading) return <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(6)].map((_, i) => <div key={i} className="h-32 bg-gray-900/50 rounded-lg animate-pulse" />)}</div>;
  
    const unlockedAchievements = achievements.filter(a => a.unlocked);
    const lockedAchievements = achievements.filter(a => !a.unlocked);
  
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between"><h3 className="text-xl font-bold text-white">Unlocked ({unlockedAchievements.length}/{achievements.length})</h3><div className="text-sm text-gray-400">Progress: {Math.round((unlockedAchievements.length / achievements.length) * 100)}%</div></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{unlockedAchievements.map(achievement => <AchievementCard key={achievement.id} achievement={achievement} />)}</div>
        {lockedAchievements.length > 0 && (
          <><h3 className="text-xl font-bold text-gray-400 mt-8">Locked Achievements</h3><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{lockedAchievements.map(achievement => <AchievementCard key={achievement.id} achievement={achievement} />)}</div></>
        )}
      </div>
    );
  };
  
  const SelectAvatarPanel = ({ user, onBack, onPhotoUpdated }) => {
    const defaultAvatars = [ 'https://placehold.co/150/E74C3C/FFFFFF?text=A', 'https://placehold.co/150/3498DB/FFFFFF?text=B', 'https://placehold.co/150/2ECC71/FFFFFF?text=C', 'https://placehold.co/150/F1C40F/FFFFFF?text=D', 'https://placehold.co/150/9B59B6/FFFFFF?text=E', 'https://placehold.co/150/E67E22/FFFFFF?text=F', 'https://placehold.co/150/1ABC9C/FFFFFF?text=G', 'https://placehold.co/150/34495E/FFFFFF?text=H', 'https://placehold.co/150/D35400/FFFFFF?text=I', 'https://placehold.co/150/C0392B/FFFFFF?text=J', 'https://placehold.co/150/8E44AD/FFFFFF?text=K', 'https://placehold.co/150/2980B9/FFFFFF?text=L', ];
    const [selectedAvatar, setSelectedAvatar] = useState(user?.profileImage || '');
    const [isSaving, setIsSaving] = useState(false);
  
    const handleSave = async () => {
      if (!selectedAvatar) return;
      setIsSaving(true);
      try {
        await api.updateProfilePhoto(selectedAvatar); // Using mock API
        onPhotoUpdated(selectedAvatar);
      } catch (error) {
        console.error("Avatar update failed:", error);
      } finally {
        setIsSaving(false);
      }
    };
  
    return (
      <div className="max-w-4xl mx-auto">
        <h3 className="text-2xl font-bold text-red-400 mb-8 text-center">Choose Your Avatar</h3>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4 mb-8">
            {defaultAvatars.map((avatarUrl) => (
                <button key={avatarUrl} onClick={() => setSelectedAvatar(avatarUrl)} className="aspect-square rounded-full overflow-hidden focus:outline-none focus:ring-4 focus:ring-red-500 transition-all duration-200 hover:scale-110">
                    <Image 
                        src={avatarUrl} 
                        alt="Avatar option" 
                        width={150}
                        height={150}
                        className={`w-full h-full object-cover border-4 transition-all duration-200 ${selectedAvatar === avatarUrl ? 'border-red-500 scale-110' : 'border-transparent hover:border-red-500/50'}`} 
                    />
                </button>
            ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto"><button onClick={onBack} className="flex-1 px-6 py-3 bg-gray-800/50 border border-gray-700 text-white rounded-lg hover:bg-gray-700/50 transition-colors">Cancel</button><button onClick={handleSave} disabled={!selectedAvatar || isSaving} className="flex-1 px-6 py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center justify-center gap-2">{isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{isSaving ? 'Saving...' : 'Save Avatar'}</button></div>
      </div>
    );
  };
  
  const EditProfilePanel = ({ user, onBack, onProfileUpdated }) => {
    const [formData, setFormData] = useState({ username: user?.username || '', bio: user?.bio || '', location: user?.location || '' });
    const [isSaving, setIsSaving] = useState(false);
  
    const handleSave = async () => {
      setIsSaving(true);
      try {
        await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API call
        onProfileUpdated(formData);
      } catch (error) {
        console.error("Profile update failed:", error);
      } finally {
        setIsSaving(false);
      }
    };
  
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <h3 className="text-2xl font-bold text-red-400 mb-8">Edit Profile</h3>
        <div className="space-y-4">
          <div><label className="block text-sm font-medium text-gray-300 mb-2">Username</label><input type="text" value={formData.username} onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))} className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500/50" placeholder="Enter username" /></div>
          <div><label className="block text-sm font-medium text-gray-300 mb-2">Bio</label><textarea value={formData.bio} onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))} rows={4} className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500/50" placeholder="Tell us about yourself..." /></div>
          <div><label className="block text-sm font-medium text-gray-300 mb-2">Location</label><input type="text" value={formData.location} onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))} className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500/50" placeholder="Where are you from?" /></div>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 pt-6"><button onClick={onBack} className="flex-1 px-6 py-3 bg-gray-800/50 border border-gray-700 text-white rounded-lg hover:bg-gray-700/50 transition-colors">Cancel</button><button onClick={handleSave} disabled={isSaving} className="flex-1 px-6 py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center justify-center gap-2">{isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{isSaving ? 'Saving...' : 'Save Changes'}</button></div>
      </div>
    );
  };
  
  const SettingsContent = ({ onNavigate, user }) => (
    <div className="space-y-8 max-w-3xl mx-auto">
      <div>
        <h3 className="text-xl font-bold text-red-400 border-b border-red-900/50 pb-3 mb-6">Profile Settings</h3>
        <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-center p-4 lg:p-6 bg-gray-900/50 rounded-lg gap-4">
                <div className="flex items-center gap-4">
                    <Image 
                        src={user?.profileImage || 'https://placehold.co/150/E74C3C/FFFFFF?text=AF'} 
                        alt="Profile" 
                        width={64}
                        height={64}
                        className="h-16 w-16 rounded-full border-2 border-red-500/50" 
                    />
                    <div>
                        <div className="text-lg font-semibold text-white">Profile Photo</div>
                        <div className="text-sm text-gray-400">Change your avatar</div>
                    </div>
                </div>
                <button onClick={() => onNavigate('select-avatar')} className="px-4 py-2 bg-gray-800/50 border border-gray-700 text-white rounded-lg hover:bg-gray-700/50 transition-colors">Change Avatar</button>
            </div>
            <div className="flex flex-col sm:flex-row justify-between items-center p-4 lg:p-6 bg-gray-900/50 rounded-lg gap-4">
                <div>
                    <div className="text-lg font-semibold text-white">Profile Information</div>
                    <div className="text-sm text-gray-400">Update your personal details</div>
                </div>
                <button onClick={() => onNavigate('edit-profile')} className="px-4 py-2 bg-gray-800/50 border border-gray-700 text-white rounded-lg hover:bg-gray-700/50 transition-colors">Edit Profile</button>
            </div>
        </div>
      </div>
      <div><h3 className="text-xl font-bold text-red-400 border-b border-red-900/50 pb-3 mb-6">Account Information</h3><div className="space-y-4"><div className="flex flex-col sm:flex-row justify-between items-start p-4 lg:p-6 bg-gray-900/50 rounded-lg gap-4"><div><div className="text-lg font-semibold text-white">Username</div><div className="text-gray-400">{user?.username || 'AnimeFan123'}</div></div></div><div className="flex flex-col sm:flex-row justify-between items-start p-4 lg:p-6 bg-gray-900/50 rounded-lg gap-4"><div><div className="text-lg font-semibold text-white">Email</div><div className="text-gray-400 break-all">{user?.email || 'user@animestream.com'}</div></div></div>{user?.joinDate && (<div className="flex flex-col sm:flex-row justify-between items-start p-4 lg:p-6 bg-gray-900/50 rounded-lg gap-4"><div><div className="text-lg font-semibold text-white">Member Since</div><div className="text-gray-400">{new Date(user.joinDate).toLocaleDateString()}</div></div></div>)}</div></div>
      <div><h3 className="text-xl font-bold text-red-400 border-b border-red-900/50 pb-3 mb-6">Preferences</h3><div className="space-y-4"><div className="flex flex-col sm:flex-row justify-between items-center p-4 lg:p-6 bg-gray-900/50 rounded-lg gap-4"><div><div className="text-lg font-semibold text-white">Notifications</div><div className="text-sm text-gray-400">Manage your notification preferences</div></div><button className="px-4 py-2 bg-gray-800/50 border border-gray-700 text-white rounded-lg hover:bg-gray-700/50 transition-colors">Configure</button></div><div className="flex flex-col sm:flex-row justify-between items-center p-4 lg:p-6 bg-gray-900/50 rounded-lg gap-4"><div><div className="text-lg font-semibold text-white">Privacy</div><div className="text-sm text-gray-400">Control your privacy settings</div></div><button className="px-4 py-2 bg-gray-800/50 border border-gray-700 text-white rounded-lg hover:bg-gray-700/50 transition-colors">Manage</button></div></div></div>
    </div>
  );

// --- Main Page Component ---
export default function UserProfilePage() {
    const [mounted, setMounted] = useState(false);
    const [activeView, setActiveView] = useState('dashboard');
    const [activeSettingsView, setActiveSettingsView] = useState('main');
    const [profileStats, setProfileStats] = useState(null);
    const [statsLoading, setStatsLoading] = useState(true);
    const [statsError, setStatsError] = useState(null);
    const router = useRouter();
    
    // Using the real Zustand store now.
    const { isLoggedIn, user, logout, updateUser, watchlist, favorites } = useProfileStore();
  
    useEffect(() => {
      setMounted(true);
      if (isLoggedIn) {
        setStatsLoading(true);
        setStatsError(null);
        api.getProfileStats()
          .then(data => setProfileStats({ ...data, watchlist: watchlist.length, favorites: favorites.length }))
          .catch(err => setStatsError(err.message))
          .finally(() => setStatsLoading(false));
      }
    }, [isLoggedIn, watchlist.length, favorites.length]);
  
    // ---- MOCK LOGIN ----
    // On first load, if not logged in, simulate a login to show the component's full functionality.
    // In a real app, the user would be redirected to a login page.
    const { login } = useProfileStore.getState();
    useEffect(() => {
        if (mounted && !isLoggedIn) {
            console.log("Simulating user login for demonstration...");
            login('animefan@example.com', 'password123').catch(() => {
                console.log("Demonstration login failed. The profile page will show the 'Access Denied' state. This is expected if the mock API is not running.");
            });
        }
    }, [mounted, isLoggedIn, login]);
    // ---- END MOCK LOGIN ----
  
    const handleLogout = () => { logout(); setActiveView('dashboard'); };
    const handlePhotoUpdated = (newImageUrl) => { updateUser({ profileImage: newImageUrl }); setActiveSettingsView('main'); };
    const handleProfileUpdated = (updates) => { updateUser(updates); setActiveSettingsView('main'); };
  
    const menuItems = [
      { id: 'watchlist', label: 'My Watchlist', icon: Heart, description: `${watchlist.length} anime saved`, color: 'red' },
      { id: 'favorites', label: 'Favorites', icon: Star, description: `${favorites.length} top picks`, color: 'yellow' },
      { id: 'history', label: 'Recently Watched', icon: History, description: 'View watch history', color: 'blue' },
      { id: 'achievements', label: 'Achievements', icon: Trophy, description: 'Your accomplishments', color: 'purple' },
      { id: 'community', label: 'Community Zone', icon: Users, description: 'Your rank and badges', color: 'green' },
      { id: 'reward-history', label: 'Reward History', icon: Gift, description: 'View your XP earnings', color: 'orange' },
    ];

    if (user?.role === 'admin') {
        menuItems.push({ id: 'manage-comments', label: 'Manage Comments', icon: Shield, description: 'Admin: Moderate comments', color: 'gray' });
    }
    
    const viewComponents = {
      'dashboard': null,
      'settings': { title: "Settings", icon: Settings },
      'watchlist': { title: "My Watchlist", icon: Heart, content: <WatchlistContent /> },
      'history': { title: "Recently Watched", icon: History, content: <HistoryContent /> },
      'favorites': { title: "Favorites", icon: Star, content: <FavoritesContent /> },
      'achievements': { title: "Achievements", icon: Trophy, content: <AchievementsContent /> },
      'reward-history': { title: "Reward History", icon: Gift, content: <RewardHistoryContent /> },
      'downloads': { title: "Downloads", icon: Download, content: <div className="text-center text-gray-500 py-16"><Download className="mx-auto h-12 w-12 mb-4 opacity-50" /><p className="text-lg">Downloads feature coming soon!</p></div> },
      'analytics': { title: "Watch Analytics", icon: BarChart3, content: <div className="text-center text-gray-500 py-16"><BarChart3 className="mx-auto h-12 w-12 mb-4 opacity-50" /><p className="text-lg">Analytics dashboard coming soon!</p></div> },
    };
  
    if (!mounted) return <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-black via-gray-950 to-black"><Loader2 className="h-12 w-12 text-red-500 animate-spin" /></div>;
  
    if (!isLoggedIn) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-black via-gray-950 to-black text-white p-4">
          <div className="text-center max-w-md">
            <div className="mb-8"><User className="mx-auto h-24 w-24 text-red-500/50 mb-4" /><h1 className="text-4xl font-bold text-red-500 mb-4">Access Denied</h1><p className="text-lg text-gray-400 mb-8">Please sign in to view your profile and access all features.</p></div>
            <button className="bg-gradient-to-r from-red-600 to-red-700 text-white font-semibold px-8 py-4 rounded-xl hover:from-red-700 hover:to-red-800 transition-all duration-300 transform hover:scale-105 flex items-center justify-center gap-3 w-full"><LogIn className="h-5 w-5" />Sign In to Continue</button>
          </div>
        </div>
      );
    }
  
    const CurrentView = viewComponents[activeView];
    const handleSettingsBack = () => { if (activeSettingsView !== 'main') setActiveSettingsView('main'); else setActiveView('dashboard'); };
  
    const handleViewChange = (viewId) => {
        if (viewId === 'manage-comments') {
            router.push('/manage-comments');
        } else if (viewId === 'community') {
            router.push('/community');
        } else {
            setActiveView(viewId);
        }
    }

    return (
      <div className="min-h-screen w-full bg-gradient-to-br from-black via-gray-950 to-black text-white">
        <div className="max-w-7xl mx-auto flex flex-col min-h-screen p-4 lg:p-8">
          <header className="relative z-10 mb-8">
            <div className="bg-gradient-to-r from-red-900/20 via-red-800/10 to-transparent border border-red-900/30 rounded-2xl p-6 lg:p-8 backdrop-blur-sm">
              <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
                <div className="flex flex-col sm:flex-row items-center gap-6 flex-1">
                  <div className="relative">
                    <Image 
                        src={user?.profileImage || 'https://placehold.co/150/E74C3C/FFFFFF?text=AF'} 
                        alt="Profile"
                        width={128}
                        height={128} 
                        className="h-24 w-24 lg:h-32 lg:w-32 rounded-full border-4 border-red-500/50 object-cover" 
                    />
                    <div className="absolute -bottom-2 -right-2 bg-green-500 w-6 h-6 lg:w-8 lg:h-8 rounded-full border-4 border-black"></div>
                  </div>
                  <div className="text-center sm:text-left flex-1">
                    <div className="flex items-center justify-center sm:justify-start gap-2 mb-2">
                        <h1 className="font-bold text-2xl lg:text-4xl">{user?.username || 'Anime Fan'}</h1>
                        {user?.role === 'admin' && (
                            <span className="bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                                <Shield size={12} /> ADMIN
                            </span>
                        )}
                    </div>
                    <p className="text-gray-400 mb-2 break-all">{user?.email || ''}</p>
                    {user?.bio && <p className="text-gray-300 text-sm lg:text-base max-w-lg">{user.bio}</p>}
                    {user?.location && <div className="flex items-center justify-center sm:justify-start gap-1 mt-2 text-gray-400 text-sm"><MapPin className="h-4 w-4" />{user.location}</div>}
                  </div>
                </div>
                <div className="flex flex-wrap justify-center gap-3">
                    <Link href="/"><button className="px-4 py-2 bg-blue-600/20 border border-blue-500/50 text-blue-300 rounded-lg hover:bg-blue-600/30 transition-colors text-sm lg:text-base"><Home className="mr-2 h-4 w-4 inline" /> Home</button></Link>
                    <button onClick={() => { setActiveView('settings'); setActiveSettingsView('main'); }} className="px-4 py-2 bg-gray-800/50 border border-gray-700 text-white rounded-lg hover:bg-gray-700/50 transition-colors text-sm lg:text-base"><Settings className="mr-2 h-4 w-4 inline" /> Settings</button>
                    <button className="px-4 py-2 bg-green-600/20 border border-green-500/50 text-green-300 rounded-lg hover:bg-green-600/30 transition-colors text-sm lg:text-base"><Share2 className="mr-2 h-4 w-4 inline" /> Share</button>
                    <button onClick={handleLogout} className="px-4 py-2 bg-red-600/20 border border-red-500/50 text-red-300 rounded-lg hover:bg-red-600/30 transition-colors text-sm lg:text-base"><LogOut className="mr-2 h-4 w-4 inline" /> Sign Out</button>
                </div>
              </div>
            </div>
          </header>
          <main className="flex-grow">
            {activeView === 'dashboard' ? (
              <div className="space-y-8">
                <section className="bg-gradient-to-r from-red-900/10 via-red-800/5 to-transparent border border-red-900/20 rounded-2xl p-6 lg:p-8">
                  {statsLoading ? <div className="flex justify-center items-center p-12"><Loader2 className="h-12 w-12 text-red-500 animate-spin" /></div> : statsError ? <div className="text-center text-red-400 p-12"><ServerCrash className="mx-auto h-12 w-12 mb-4" /><p className="text-lg">{statsError}</p></div> : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4 lg:gap-6">
                      <StatsCard icon={Eye} title="Watched" value={profileStats.watched} color="red" trend={12} />
                      <StatsCard icon={Heart} title="Watchlist" value={profileStats.watchlist} color="red" />
                      <StatsCard icon={Star} title="Favorites" value={profileStats.favorites} color="yellow" />
                      <StatsCard icon={Clock} title="Total Hours" value={profileStats.totalHours} color="blue" />
                      <StatsCard icon={Award} title="Avg Rating" value={profileStats.avgRating} color="green" />
                      <StatsCard icon={Fire} title="Streak" value={profileStats.streak} subtitle="days" color="orange" />
                      <StatsCard icon={Target} title="Completion" value={`${profileStats.completionRate}%`} color="purple" />
                    </div>
                  )}
                </section>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {menuItems.map((item) => <button key={item.id} onClick={() => handleViewChange(item.id)} className="group text-left p-6 lg:p-8 rounded-2xl bg-gradient-to-br from-gray-900/50 to-gray-950/50 hover:from-red-900/20 hover:to-red-950/20 border border-gray-800/50 hover:border-red-500/30 transition-all duration-300 transform hover:scale-105 hover:shadow-2xl hover:shadow-red-900/20"><div className="flex items-center justify-between mb-4"><div className={`p-4 bg-${item.color}-500/20 rounded-xl group-hover:bg-${item.color}-500/30 transition-colors`}><item.icon className={`h-8 w-8 text-${item.color}-400`} /></div><ChevronRight className="h-6 w-6 text-gray-600 group-hover:text-red-400 transition-colors transform group-hover:translate-x-1" /></div><div><div className="font-semibold text-lg lg:text-xl mb-2 text-white group-hover:text-red-100 transition-colors">{item.label}</div><div className="text-sm lg:text-base text-gray-500 group-hover:text-gray-400 transition-colors">{item.description}</div></div></button>)}
                </div>
              </div>
            ) : activeView === 'settings' ? (
              <ProfileSection title={CurrentView.title} icon={CurrentView.icon} onBack={handleSettingsBack}>
                {activeSettingsView === 'main' && <SettingsContent onNavigate={setActiveSettingsView} user={user} />}
                {activeSettingsView === 'select-avatar' && <SelectAvatarPanel user={user} onBack={() => setActiveSettingsView('main')} onPhotoUpdated={handlePhotoUpdated} />}
                {activeSettingsView === 'edit-profile' && <EditProfilePanel user={user} onBack={() => setActiveSettingsView('main')} onProfileUpdated={handleProfileUpdated} />}
              </ProfileSection>
            ) : (
              <ProfileSection title={CurrentView.title} icon={CurrentView.icon} onBack={() => setActiveView('dashboard')} actions={activeView === 'watchlist' ? <button className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors flex items-center gap-2"><Plus className="h-4 w-4" />Add Anime</button> : null}>
                {CurrentView.content}
              </ProfileSection>
            )}
          </main>
        </div>
      </div>
    );
}
