/**
 * This is the frontend store file that manages user state.
 * It's been updated to properly handle API responses from the new
 * backend endpoints. It uses Zustand for state management and
 * local storage for persistence.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// API base URL - default to your Render backend URL
// NOTE: set NEXT_PUBLIC_API_URL in your environment for production (e.g. https://sakuratv-backend.onrender.com/api)
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://sakuratv-backend.onrender.com/api';

// A helper function for authenticated API requests with timeout and retry logic
export const apiRequest = async (endpoint, options = {}) => {
  const token = useProfileStore.getState().token;
  
  const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
  };
  if (token) {
      headers['Authorization'] = `Bearer ${token}`;
  }

  // Add timeout to requests (10 seconds)
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: `HTTP error! status: ${response.status}` }));
      throw new Error(errorData.message);
    }

    const text = await response.text();
    return text ? JSON.parse(text) : { success: true };
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('Request timeout - please try again');
    }
    throw error;
  }
};

export const useProfileStore = create(
  persist(
    (set, get) => ({
      // State properties
      isLoggedIn: false,
      user: null,
      token: null,
      watchlist: [],
      favorites: [],

      // Fetch comprehensive user data
      fetchUserData: async () => {
        if (!get().isLoggedIn) return;
        try {
          // Use the new consolidated endpoint
          const fullProfileData = await apiRequest(`/user/full-profile`);
          if (fullProfileData.success) {
              set({ 
                user: fullProfileData.profile, // The user object is nested under 'profile'
                watchlist: fullProfileData.watchlist || [],
                favorites: fullProfileData.favorites || []
              });
          } else {
              throw new Error(fullProfileData.message || "Failed to get full profile data.");
          }
        } catch (error) {
          console.error("Failed to fetch user data:", error);
          // If the token is invalid or expired, log the user out
          if (error.message.includes('auth') || error.message.includes('401') || error.message.includes('Invalid')) {
            get().logout();
          }
        }
      },

      // Handle user login
      login: async (email, password) => {
        const response = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message || 'Login failed.');
        }
        const { user, token } = data;
        set({ isLoggedIn: true, user, token });
        
        // Fetch user data in background without blocking login response
        get().fetchUserData().catch(err => {
          console.error('Failed to fetch user data:', err);
          // Don't fail login if user data fetch fails
        });
        
        return user;
      },

      // Handle user registration
      register: async (username, email, password, confirmPassword) => {
        const response = await fetch(`${API_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, email, password, confirmPassword }),
        });
        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message || 'Registration failed.');
        }
        const { user, token } = data;
        set({ isLoggedIn: true, user, token, watchlist: [], favorites: [] });
        return user;
      },

      // Handle user logout
      logout: () => {
        set({ isLoggedIn: false, user: null, token: null, watchlist: [], favorites: [] });
      },
      
      // Update specific user data fields
      updateUser: (updatedData) => {
        set((state) => ({
          user: state.user ? { ...state.user, ...updatedData } : null,
        }));
      },

      // Toggle anime in watchlist
      toggleWatchlist: async (animeId) => {
        const { watchlist, isLoggedIn, fetchUserData } = get();
        if (!isLoggedIn) return;

        const isInWatchlist = watchlist.some(anime => anime._id === animeId);
        try {
          if (isInWatchlist) {
            await apiRequest(`/user/watchlist/${animeId}`, { method: 'DELETE' });
          } else {
            await apiRequest('/user/watchlist', { 
              method: 'POST', body: JSON.stringify({ animeId })
            });
          }
        } finally {
            await fetchUserData(); // Re-fetch to ensure data is consistent
        }
      },

      // Toggle anime in favorites
      toggleFavorites: async (animeId) => {
        const { favorites, isLoggedIn, fetchUserData } = get();
        if (!isLoggedIn) return;
        
        const isInFavorites = favorites.some(anime => anime._id === animeId);
        try {
          if (isInFavorites) {
            await apiRequest(`/user/favorites/${animeId}`, { method: 'DELETE' });
          } else {
            await apiRequest('/user/favorites', {
              method: 'POST', body: JSON.stringify({ animeId })
            });
          }
        } finally {
            await fetchUserData(); // Re-fetch to ensure data is consistent
        }
      },
    }),
    {
      name: 'profile-storage',
      partialize: (state) => ({
        isLoggedIn: state.isLoggedIn,
        user: state.user,
        token: state.token,
      }),
    }
  )
);

export const getAuthToken = () => useProfileStore.getState().token;
