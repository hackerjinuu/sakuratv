import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// API base URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

// Authenticated API requests ke liye ek helper function
const apiRequest = async (endpoint, options = {}) => {
  // Store se auth token get karein
  const token = useProfileStore.getState().token;
  if (!token) {
    // Agar token nahi hai to request na bhejein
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
      watchlist: [], // Sirf anime IDs store karega
      favorites: [], // Sirf anime IDs store karega

      // User ka data (watchlist, favorites) fetch karne ke liye function
      fetchUserData: async () => {
        if (!get().isLoggedIn) return;
        try {
          console.log("Fetching user data from API...");
          // API se watchlist aur favorites ek saath fetch karein
          const [watchlistData, favoritesData] = await Promise.all([
            apiRequest('/user/watchlist'),
            apiRequest('/user/favorites')
          ]);

          // State ko update karein (sirf IDs store karein)
          set({ 
            watchlist: watchlistData.watchlist.map(item => item.animeId),
            favorites: favoritesData.favorites.map(item => item.animeId)
          });
          console.log("User data fetched successfully:", { watchlist: get().watchlist, favorites: get().favorites });
        } catch (error) {
          console.error("User data fetch nahi kar paaye:", error);
          // Token invalid hone par logout handle kar sakte hain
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

          // State update karein
          set({ isLoggedIn: true, user, token });
          
          // Login ke baad user ka data fetch karein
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

          // State update karein (naye user ke liye lists khali hongi)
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
        // Logout par sab kuch reset karein
        set({ isLoggedIn: false, user: null, token: null, watchlist: [], favorites: [] });
      },

      // User data update karne ke liye action
      updateUser: (updatedData) => {
        set((state) => ({
          user: { ...state.user, ...updatedData },
        }));
      },

      // Watchlist mein anime add/remove karne ke liye action
      toggleWatchlist: async (animeId) => {
        const { watchlist, isLoggedIn } = get();
        if (!isLoggedIn) {
          console.log("User logged in nahi hai. Watchlist update nahi hogi.");
          return;
        }

        const isInWatchlist = watchlist.includes(animeId);
        
        // UI ko turant update karein (Optimistic Update)
        const newWatchlist = isInWatchlist
          ? watchlist.filter((id) => id !== animeId)
          : [...watchlist, animeId];
        set({ watchlist: newWatchlist });

        try {
          // Backend API call karein
          if (isInWatchlist) {
            await apiRequest(`/user/watchlist/${animeId}`, { method: 'DELETE' });
          } else {
            await apiRequest('/user/watchlist', { 
              method: 'POST',
              body: JSON.stringify({ animeId })
            });
          }
          console.log("Watchlist backend par update ho gayi hai.");
        } catch (error) {
          console.error("Watchlist update fail ho gayi:", error);
          // Agar fail ho jaaye to purana state wapas set karein
          set({ watchlist }); 
        }
      },

      // Favorites mein anime add/remove karne ke liye action
      toggleFavorites: async (animeId) => {
        const { favorites, isLoggedIn } = get();
        if (!isLoggedIn) {
          console.log("User logged in nahi hai. Favorites update nahi honge.");
          return;
        }

        const isInFavorites = favorites.includes(animeId);

        // Optimistic Update
        const newFavorites = isInFavorites
          ? favorites.filter((id) => id !== animeId)
          : [...favorites, animeId];
        set({ favorites: newFavorites });

        try {
          // Backend API call karein
          if (isInFavorites) {
            await apiRequest(`/user/favorites/${animeId}`, { method: 'DELETE' });
          } else {
            await apiRequest('/user/favorites', {
              method: 'POST',
              body: JSON.stringify({ animeId })
            });
          }
          console.log("Favorites backend par update ho gaye hain.");
        } catch (error) {
          console.error("Favorites update fail ho gaye:", error);
          // Agar fail ho jaaye to purana state wapas set karein
          set({ favorites });
        }
      },
    }),
    {
      name: 'profile-storage', // localStorage key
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
