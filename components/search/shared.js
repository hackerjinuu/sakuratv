'use client';
// Helpers used by app/Search/page.js and its components (moved from the page file).
import { useState, useEffect, useMemo } from 'react';
import { useProfileStore as useSharedProfileStore } from '@/lib/profileStore';
import { authFetch } from '@/lib/api';
import { API_URL } from '@/lib/config';

// --- API Service for backend communication ---
const API_BASE_URL = API_URL;

const apiService = {
  request: async (endpoint, options = {}) => {
    // Session cookies, CSRF header and silent refresh are handled by authFetch.
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    const response = await authFetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });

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
/**
 * Login state for the Search page, built on the shared store (lib/profileStore).
 * Exposes watchlist/favorites as id arrays plus a small toast for feedback.
 */
const useProfileStore = () => {
  const store = useSharedProfileStore();
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
      setToast({ message, type, id: Date.now() });
      setTimeout(() => setToast(null), 3000);
  };

  // Load the user's lists once logged in (also confirms the session).
  useEffect(() => {
    if (store.isLoggedIn) store.fetchUserData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.isLoggedIn]);

  const watchlist = useMemo(() => store.watchlist.map(a => String(a._id)), [store.watchlist]);
  const favorites = useMemo(() => store.favorites.map(a => String(a._id)), [store.favorites]);

  const toggle = async (kind, animeId) => {
    if (!store.isLoggedIn) {
      showToast(`Please log in to manage your ${kind}.`, 'error');
      return;
    }
    const wasIn = (kind === 'watchlist' ? watchlist : favorites).includes(String(animeId));
    try {
      await (kind === 'watchlist' ? store.toggleWatchlist : store.toggleFavorites)(animeId);
      showToast(`${wasIn ? 'Removed from' : 'Added to'} ${kind}`, 'success');
    } catch (error) {
      showToast(`Error: ${error.message}`, 'error');
    }
  };

  return {
    isLoggedIn: store.isLoggedIn,
    user: store.user,
    favorites,
    watchlist,
    toast,
    logout: store.logout,
    toggleFavorites: (id) => toggle('favorites', id),
    toggleWatchlist: (id) => toggle('watchlist', id),
  };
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

export { API_BASE_URL, apiService, useProfileStore, filterReducer, useDebounce, useClickOutside };
