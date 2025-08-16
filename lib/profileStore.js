import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// API base URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://sakuratv-backend.onrender.com/api';

// A helper function for authenticated API requests - NOW EXPORTED
export const apiRequest = async (endpoint, options = {}) => {
  const token = useProfileStore.getState().token;
  if (!token) {
    throw new Error('Authentication token not found.');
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

      fetchUserData: async () => {
        if (!get().isLoggedIn) return;
        try {
          console.log("Fetching user data from API...");
          const [watchlistData, favoritesData] = await Promise.all([
            apiRequest('/user/watchlist'),
            apiRequest('/user/favorites')
          ]);

          set({ 
            watchlist: watchlistData.watchlist.map(anime => anime._id),
            favorites: favoritesData.favorites.map(anime => anime._id)
          });
          console.log("User data fetched successfully.");
        } catch (error) {
          console.error("Failed to fetch user data:", error);
          if (error.message.includes('token') || error.message.includes('auth')) {
            get().logout();
          }
        }
      },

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
        await get().fetchUserData();
        return user;
      },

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

      logout: () => {
        set({ isLoggedIn: false, user: null, token: null, watchlist: [], favorites: [] });
      },

      updateUser: (updatedData) => {
        set((state) => ({
          user: { ...state.user, ...updatedData },
        }));
      },

      toggleWatchlist: async (animeId) => {
        const { watchlist, isLoggedIn } = get();
        if (!isLoggedIn) return;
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
        }
      },

      toggleFavorites: async (animeId) => {
        const { favorites, isLoggedIn } = get();
        if (!isLoggedIn) return;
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
