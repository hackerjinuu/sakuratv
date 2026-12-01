'use client';
// Helpers used by app/my-profile/page.js and its components (moved from the page file).
import { useState, useEffect } from 'react';
import { API_URL } from '@/lib/config';
import { authFetch } from '@/lib/api';
import { useProfileStore as useSharedProfileStore } from '@/lib/profileStore';

// --- Custom Hooks ---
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

// --- In-memory Store (Replaces '@/lib/profileStore') ---
// The real shared store (was a placeholder whose logout only cleared local
// storage and never ended the session on the server).
const useProfileStore = useSharedProfileStore;

// --- API CONFIGURATION ---
const API_BASE_URL = API_URL;

// --- AUTH HOOK ---
// Sessions are httpOnly cookies the page can't read. `token` is just a marker
// that is set while logged in, so existing `if (!token)` checks keep working.
const useAuth = () => {
  const loggedIn = useSharedProfileStore(state => state.isLoggedIn);
  return { token: loggedIn ? 'cookie-session' : null };
};

// --- API SERVICE ---
// The argument is ignored (kept for existing callers): authFetch sends the
// session cookie, adds the CSRF header and refreshes expired sessions.
const apiService = (_token) => {
    const request = async (endpoint, options = {}) => {
        const response = await authFetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'An unknown error occurred' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return data.results || data;
    };

    return {
        fetchFullProfile: () => request('/user/full-profile'),
        claimReward: (badgeName) => request('/user/rewards/claim', {
            method: 'POST',
            body: JSON.stringify({ badgeName }),
        }),
        applyTag: (newTag) => request('/user/profile/tag', {
            method: 'PUT',
            body: JSON.stringify({ newTag })
        }),
        removeFromWatchlist: (animeId) => request(`/user/watchlist/${animeId}`, { method: 'DELETE' }),
        removeFromFavorites: (animeId) => request(`/user/favorites/${animeId}`, { method: 'DELETE' }),
        logout: () => request('/auth/logout', { method: 'POST' }),
        logoutEverywhere: () => request('/auth/logout-all', { method: 'POST' }),
        changePassword: (body) => request('/auth/change-password', { method: 'PUT', body: JSON.stringify(body) }),
        resendVerification: () => request('/auth/resend-verification', { method: 'POST' }),
        fetchMe: () => request('/auth/me'),
        fetchDefaultImages: () => request('/user/profile-images'),
        updateProfile: (profileData) => request('/user/profile', {
            method: 'PUT',
            body: JSON.stringify(profileData)
        }),
        searchAnime: (query, filters = {}) => {
            const params = new URLSearchParams({
              q: query || '',
              ...filters
            });
            return request(`/anime/search?${params.toString()}`);
        }
    };
};

export { useDebounce, useClickOutside, useProfileStore, API_BASE_URL, useAuth, apiService };
