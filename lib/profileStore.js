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

// An account change invalidates outstanding list writes and profile reads.
// Keep these bookkeeping values out of persistent browser storage.
let session = 0;
let profileRead;
const pending = new Map();
function changeSession() {
  session++;
  pending.clear();
  profileRead = undefined;
}

function toggleList(set, get, key, endpoint, animeId) {
  if (!get().isLoggedIn || !animeId) return Promise.resolve();
  const id = String(animeId);
  const operation = key + ':' + id;
  if (pending.has(operation)) return pending.get(operation);

  profileRead?.add(operation);
  const account = session;
  const matches = anime => String(anime._id) === id;
  const list = get()[key];
  const index = list.findIndex(matches);
  const previous = list[index];
  set({ [key]: previous ? list.filter(item => !matches(item)) : [{ _id: id }, ...list] });

  const request = previous
    ? apiRequest(endpoint + '/' + encodeURIComponent(id), { method: 'DELETE' })
    : apiRequest(endpoint, { method: 'POST', body: JSON.stringify({ animeId: id }) });

  const task = request.then(data => {
    if (account === session && !previous && data?.anime) {
      set({ [key]: get()[key].map(item => matches(item) ? data.anime : item) });
    }
  }).catch(error => {
    if (account === session) {
      // Restore just this item. Other requests may already have succeeded.
      const current = get()[key].filter(item => !matches(item));
      if (previous) current.splice(index, 0, previous);
      set({ [key]: current });
    }
    throw error;
  }).finally(() => {
    if (account === session) pending.delete(operation);
  });
  pending.set(operation, task);
  return task;
}

const LOGGED_OUT = { isLoggedIn: false, user: null, watchlist: [], favorites: [] };

export const useProfileStore = create(
  persist(
    (set, get) => ({
      ...LOGGED_OUT,

      // Load the profile; also confirms the session is still valid.
      fetchUserData: async () => {
        if (!get().isLoggedIn) return;
        const account = session;
        // Merge untouched server titles even when a user saves another title
        // before the initial profile request finishes.
        const touched = new Set(pending.keys());
        profileRead = touched;
        const merge = (key, incoming = []) => {
          const changed = item => touched.has(key + ':' + item._id);
          return [...get()[key].filter(changed), ...incoming.filter(item => !changed(item))];
        };
        try {
          const data = await apiRequest('/user/full-profile');
          if (account !== session || profileRead !== touched) return;
          set({
            user: data.profile,
            watchlist: merge('watchlist', data.watchlist),
            favorites: merge('favorites', data.favorites),
          });
        } catch (error) {
          if (account !== session || profileRead !== touched) return;
          if (error.status === 401) get().sessionEnded();
          else console.warn('Could not load profile.');
        } finally {
          if (profileRead === touched) profileRead = undefined;
        }
      },

      login: async (email, password) => {
        const data = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
        changeSession();
        set({ ...LOGGED_OUT, isLoggedIn: true, user: data.user });
        get().fetchUserData().catch(() => {});
        return data.user;
      },

      register: async (username, email, password, confirmPassword) => {
        const data = await apiRequest('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ username, email, password, confirmPassword }),
        });
        changeSession();
        set({ ...LOGGED_OUT, isLoggedIn: true, user: data.user });
        return data;
      },

      // Ends the session on the server (clears the cookies), then locally.
      logout: async () => {
        try {
          await apiRequest('/auth/logout', { method: 'POST' });
        } catch {
          // already logged out on the server; clear locally anyway
        }
        get().sessionEnded();
      },

      // Log out on every device (also used after a suspicious-activity warning).
      logoutEverywhere: async () => {
        await apiRequest('/auth/logout-all', { method: 'POST' });
        get().sessionEnded();
      },

      // Called by lib/api when the server says the session is over.
      sessionEnded: () => { changeSession(); set(LOGGED_OUT); },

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
