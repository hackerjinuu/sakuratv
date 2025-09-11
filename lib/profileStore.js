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
// FIX: Changed protocol from https to http to match the backend server.
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://sakuratv-backend.onrender.com/api';

// A helper function for authenticated API requests with exponential backoff
export const apiRequest = async (endpoint, options = {}, retries = 3, backoff = 1000) => {
  const token = useProfileStore.getState().token;
  if (!token) {
    // For public endpoints, we might not have a token.
    // The server will handle authorization. We'll proceed without the header.
  }

  try {
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      // If it's a 429 status and we have retries left, retry with backoff
      if (response.status === 429 && retries > 0) {
        console.warn(`Too many requests. Retrying in ${backoff / 1000}s...`);
        await new Promise(resolve => setTimeout(resolve, backoff));
        return apiRequest(endpoint, options, retries - 1, backoff * 2);
      }
      
      const text = await response.text();
      // Try to parse error message from JSON, otherwise use the raw text
      try {
          const errorData = JSON.parse(text);
          throw new Error(errorData.message || text || `HTTP error! status: ${response.status}`);
      } catch {
          throw new Error(text || `HTTP error! status: ${response.status}`);
      }
    }

    // Handle cases with no response body (e.g., a 204 No Content response)
    const text = await response.text();
    if (!text) {
      return { success: true, data: null }; // Return a standard success object for empty responses
    }
    
    try {
      const data = JSON.parse(text);
      // The backend success property is not always present, check for data instead
      if (data.error) {
          throw new Error(data.message || 'API request failed');
      }
      return data;
    } catch (error) {
      console.error("Failed to parse JSON response:", text);
      throw new Error(`Invalid JSON response from API.`);
    }
  } catch (error) {
    console.error(`API Request Error to ${endpoint}:`, error);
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
      watchlist: [], // Now stores full anime objects
      favorites: [], // Now stores full anime objects

      // Function to fetch user data from the API and update the store
      fetchUserData: async () => {
        if (!get().isLoggedIn) return;
        try {
          console.log("Fetching user data from API...");
          // FIX: Corrected endpoint to /user/profile as defined in server.js
          const profileData = await apiRequest(`/user/profile`);

          if (profileData.success) {
              // FIX: Correctly destructure watchlist and favorites from the top-level response
              set({ 
                user: profileData.user,
                watchlist: profileData.watchlist || [],
                favorites: profileData.favorites || []
              });
              console.log("User data fetched successfully.");
          } else {
              throw new Error(profileData.message || "Failed to get profile data.");
          }
        } catch (error) {
          console.error("Failed to fetch user data:", error);
          // If token is invalid or expired, log the user out
          if (error.message.includes('token') || error.message.includes('auth') || error.message.includes('401') || error.message.includes('403')) {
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
        // Call fetchUserData to get comprehensive data after login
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
        return user;
      },

      // Function to handle user logout
      logout: () => {
        set({ isLoggedIn: false, user: null, token: null, watchlist: [], favorites: [] });
      },
      
      // Function to set the user object directly in the state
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
        const { watchlist, isLoggedIn } = get();
        if (!isLoggedIn) return;

        // Optimistic update: find the anime object's ID
        const isInWatchlist = watchlist.some(anime => anime._id === animeId);
        
        const currentWatchlist = get().watchlist;
        const optimisticWatchlist = isInWatchlist
          ? currentWatchlist.filter((anime) => anime._id !== animeId)
          : [...currentWatchlist, { _id: animeId }]; // Placeholder
        set({ watchlist: optimisticWatchlist });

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
          set({ watchlist: currentWatchlist }); // Revert on failure
        } finally {
            // Re-fetch profile to ensure data is consistent
            await get().fetchUserData();
        }
      },

      // Function to toggle anime in favorites
      toggleFavorites: async (animeId) => {
        const { favorites, isLoggedIn } = get();
        if (!isLoggedIn) return;
        
        const isInFavorites = favorites.some(anime => anime._id === animeId);

        const currentFavorites = get().favorites;
        const optimisticFavorites = isInFavorites
          ? currentFavorites.filter((anime) => anime._id !== animeId)
          : [...currentFavorites, { _id: animeId }]; // Placeholder
        set({ favorites: optimisticFavorites });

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
          set({ favorites: currentFavorites }); // Revert
        } finally {
            // Re-fetch profile to ensure data is consistent
            await get().fetchUserData();
        }
      },
    }),
    {
      name: 'profile-storage',
      // We only persist token and login state. The rest is fetched on load.
      partialize: (state) => ({
        isLoggedIn: state.isLoggedIn,
        user: state.user, // Persisting user object for faster initial load
        token: state.token,
      }),
    }
  )
);

export const getAuthToken = () => useProfileStore.getState().token;
