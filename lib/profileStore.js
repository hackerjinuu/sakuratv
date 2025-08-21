/**
 * This is the frontend store file that manages user state.
 * It's been updated to properly handle API responses from the new
 * backend endpoints. It uses Zustand for state management and
 * local storage for persistence.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// API base URL
// NOTE: Make sure this matches the backend server URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://sakuratv-backend.onrender.com/api';

// A helper function for authenticated API requests with exponential backoff
export const apiRequest = async (endpoint, options = {}, retries = 3, backoff = 1000) => {
  const token = useProfileStore.getState().token;
  if (!token) {
    throw new Error('Authentication token not found.');
  }

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
    });

    if (!response.ok) {
      // If it's a 429 status and we have retries left, retry with backoff
      if (response.status === 429 && retries > 0) {
        console.warn(`Too many requests. Retrying in ${backoff / 1000}s...`);
        await new Promise(resolve => setTimeout(resolve, backoff));
        return apiRequest(endpoint, options, retries - 1, backoff * 2);
      }
      
      const text = await response.text();
      throw new Error(text || `HTTP error! status: ${response.status}`);
    }

    const text = await response.text();
    if (!text) {
      throw new Error('Empty response from server.');
    }
    
    try {
      const data = JSON.parse(text);
      if (!data.success) {
        throw new Error(data.message || 'API request failed');
      }
      return data;
    } catch (error) {
      console.error("Failed to parse JSON response:", text);
      throw new Error(`Invalid JSON response from API: ${text}`);
    }
  } catch (error) {
    // Re-throw the error if it's not a temporary API issue
    if (!error.message.includes("Too many requests")) {
      throw error;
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
      watchlist: [], // Stores only anime IDs
      favorites: [], // Stores only anime IDs

      // Function to fetch user data from the API and update the store
      fetchUserData: async () => {
        if (!get().isLoggedIn || !get().user?.id) return;
        try {
          console.log("Fetching user data from API...");
          // Corrected endpoint to get all user data at once
          const profileData = await apiRequest(`/user/${get().user.id}/profile`);

          set({ 
            user: profileData.user,
            watchlist: profileData.user.watchlist,
            favorites: profileData.user.favorites
          });
          console.log("User data fetched successfully.");
        } catch (error) {
          console.error("Failed to fetch user data:", error);
          if (error.message.includes('token') || error.message.includes('auth')) {
            get().logout();
          }
        }
      },

      // Function to handle user login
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
        // Call the new fetchUserData to get comprehensive data after login
        await get().fetchUserData();
        return user;
      },

      // Function to handle user registration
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
        // Call the new fetchUserData to get comprehensive data after registration
        await get().fetchUserData();
        return user;
      },

      // Function to handle user logout
      logout: () => {
        set({ isLoggedIn: false, user: null, token: null, watchlist: [], favorites: [] });
      },
      
      // NEW: A new function to set the entire user object in the state
      // This is what the UserProfile component was looking for.
      setUser: (user) => {
        set({ user });
      },

      // Function to update specific user data fields
      updateUser: (updatedData) => {
        set((state) => ({
          user: { ...state.user, ...updatedData },
        }));
      },

      // Function to toggle anime in watchlist
      toggleWatchlist: async (animeId) => {
        const { watchlist, isLoggedIn, user } = get();
        if (!isLoggedIn || !user) return;
        const isInWatchlist = watchlist.includes(animeId);
        const newWatchlist = isInWatchlist
          ? watchlist.filter((id) => id !== animeId)
          : [...watchlist, animeId];
        set({ watchlist: newWatchlist });
        try {
          if (isInWatchlist) {
            await apiRequest(`/user/watchlist/${animeId}`, { method: 'DELETE' });
          } else {
            await apiRequest('/user/watchlist', { 
              method: 'POST', body: JSON.stringify({ animeId })
            });
          }
        } catch (error) {
          console.error("Watchlist update failed:", error);
          set({ watchlist }); 
        } finally {
            // Re-fetch profile to ensure data is consistent
            get().fetchUserData();
        }
      },

      // Function to toggle anime in favorites
      toggleFavorites: async (animeId) => {
        const { favorites, isLoggedIn, user } = get();
        if (!isLoggedIn || !user) return;
        const isInFavorites = favorites.includes(animeId);
        const newFavorites = isInFavorites
          ? favorites.filter((id) => id !== animeId)
          : [...favorites, animeId];
        set({ favorites: newFavorites });
        try {
          if (isInFavorites) {
            await apiRequest(`/user/favorites/${animeId}`, { method: 'DELETE' });
          } else {
            await apiRequest('/user/favorites', {
              method: 'POST', body: JSON.stringify({ animeId })
            });
          }
        } catch (error) {
          console.error("Favorites update failed:", error);
          set({ favorites });
        } finally {
            // Re-fetch profile to ensure data is consistent
            get().fetchUserData();
        }
      },
    }),
    {
      name: 'profile-storage',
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
