/**
 * Logged-in user state (Zustand).
 *
 * The session itself is an httpOnly cookie that JavaScript can't read (see
 * lib/api.js and the backend's services/session.js). This store only remembers
 * *whether* someone is logged in and their public profile, so the UI can render
 * immediately; the server is the source of truth and is checked on load.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { API_URL } from '@/lib/config';
import { apiJson, setSessionHandlers } from '@/lib/api';

// Kept for older callers: JSON request to the API (cookies, CSRF and refresh handled).
export const apiRequest = (endpoint, options = {}) => apiJson(`${API_URL}${endpoint}`, options);

/**
 * Optimistically add/remove an anime from a list in the store, then sync with the API.
 * On failure the list is rolled back to what it was.
 */
const toggleList = async (set, get, key, endpoint, animeId) => {
  if (!get().isLoggedIn || !animeId) return;
  const id = String(animeId);
  const before = get()[key];
  const isIn = before.some(anime => String(anime._id) === id);

  set({ [key]: isIn ? before.filter(anime => String(anime._id) !== id) : [{ _id: id }, ...before] });

  try {
    if (isIn) {
      await apiRequest(`${endpoint}/${id}`, { method: 'DELETE' });
    } else {
      const data = await apiRequest(endpoint, { method: 'POST', body: JSON.stringify({ animeId: id }) });
      // Replace the placeholder with the card data the server returned.
      if (data?.anime) {
        set({ [key]: get()[key].map(anime => (String(anime._id) === id ? data.anime : anime)) });
      }
    }
  } catch (error) {
    set({ [key]: before });
    console.warn(`Failed to update ${key}:`, error.message);
    throw error;
  }
};

const LOGGED_OUT = { isLoggedIn: false, user: null, watchlist: [], favorites: [] };

export const useProfileStore = create(
  persist(
    (set, get) => ({
      ...LOGGED_OUT,

      // Load the profile; also confirms the session is still valid.
      fetchUserData: async () => {
        if (!get().isLoggedIn) return;
        try {
          const data = await apiRequest('/user/full-profile');
          set({
            user: data.profile,
            watchlist: data.watchlist || [],
            favorites: data.favorites || [],
          });
        } catch (error) {
          if (error.status === 401) set(LOGGED_OUT); // session gone (lib/api already tried to refresh)
          else console.warn('Could not load profile:', error.message);
        }
      },

      login: async (email, password) => {
        const data = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
        set({ isLoggedIn: true, user: data.user });
        get().fetchUserData().catch(() => {});
        return data.user;
      },

      register: async (username, email, password, confirmPassword) => {
        const data = await apiRequest('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ username, email, password, confirmPassword }),
        });
        set({ isLoggedIn: true, user: data.user, watchlist: [], favorites: [] });
        return data;
      },

      // Ends the session on the server (clears the cookies), then locally.
      logout: async () => {
        try {
          await apiRequest('/auth/logout', { method: 'POST' });
        } catch {
          // already logged out on the server; clear locally anyway
        }
        set(LOGGED_OUT);
      },

      // Log out on every device (also used after a suspicious-activity warning).
      logoutEverywhere: async () => {
        await apiRequest('/auth/logout-all', { method: 'POST' });
        set(LOGGED_OUT);
      },

      // Called by lib/api when the server says the session is over.
      sessionEnded: () => set(LOGGED_OUT),

      updateUser: (updatedData) => {
        set((state) => ({ user: state.user ? { ...state.user, ...updatedData } : null }));
      },

      toggleWatchlist: (animeId) => toggleList(set, get, 'watchlist', '/user/watchlist', animeId),
      toggleFavorites: (animeId) => toggleList(set, get, 'favorites', '/user/favorites', animeId),
    }),
    {
      name: 'profile-storage',
      // Only non-secret UI hints are remembered; there is no token to store.
      partialize: (state) => ({ isLoggedIn: state.isLoggedIn, user: state.user }),
      // Drop any token saved by the previous version of the site.
      version: 2,
      migrate: (persisted) => ({ isLoggedIn: !!persisted?.isLoggedIn, user: persisted?.user || null }),
    }
  )
);

setSessionHandlers({
  isLoggedIn: () => useProfileStore.getState().isLoggedIn,
  onLoggedOut: () => useProfileStore.getState().sessionEnded(),
});

/** True if the user is logged in (replaces the old token getter). */
export const isLoggedIn = () => useProfileStore.getState().isLoggedIn;

/**
 * @deprecated Sessions are httpOnly cookies now; there is no token in the page.
 * Returns a truthy marker when logged in so old `if (getAuthToken())` checks keep working.
 */
export const getAuthToken = () => (useProfileStore.getState().isLoggedIn ? 'cookie-session' : null);
