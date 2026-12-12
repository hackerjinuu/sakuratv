'use client';
// Helpers used by app/page.js and its components (moved from the page file).
import { useState, useEffect } from 'react';
import { authFetch } from '@/lib/api';
import { API_URL } from '@/lib/config';

// --- IMPROVEMENT: Unified API Service ---
// All API calls are now consolidated into this single class for consistency and maintainability.
class ApiService {
  static baseUrl = API_URL;

  static async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    const maxRetries = 3;
    let retries = 0;

    while (retries < maxRetries) {
      try {
        const response = await authFetch(url, config); // cookies, CSRF and refresh
        if (!response.ok) {
          if (response.status === 204 && options.method === 'DELETE') {
            return {};
          }
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        if (response.status === 204) {
            return {};
        }
        const data = await response.json();
        
        // --- MODIFICATION START ---
        // Handle specific encoded dashboard responses
        if (endpoint.includes('/dashboard')) {
            if (data.status === true && typeof data.data === 'string') {
                try {
                    // Decode Base64 string to JSON string using browser's atob
                    const decodedString = atob(data.data);
                    // Parse the JSON string to get the original data object
                    const decodedData = JSON.parse(decodedString);
                    // Return the decoded data which includes the 'success' flag and payload
                    return decodedData; 
                } catch (e) {
                    console.error('Failed to decode or parse dashboard data:', e);
                    throw new Error('Received malformed data from the server.');
                }
            } else if (data.status === false && typeof data.data === 'string') {
                try {
                    // Decode the Base64 encoded error message
                    const errorMessage = atob(data.data);
                    throw new Error(errorMessage);
                } catch (e) {
                    throw new Error('Received malformed error message from the server.');
                }
            } else if (data.hasOwnProperty('status') && data.hasOwnProperty('data')) {
                // It looks like an encoded response but is not in the expected format
                 throw new Error('Unexpected dashboard response format from the server.');
            }
        }
        // --- MODIFICATION END ---

        return data.results || data;
      } catch (error) {
        console.error(`API request failed on attempt ${retries + 1}:`, error);
        retries++;
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, retries) * 100));
      }
    }

    throw new Error('Max retries exceeded. Failed to fetch data.');
  }

  static async getHomeDashboard() {
      return this.request('/home/dashboard');
  }

  static async searchAnime(query, filters = {}) {
    const params = new URLSearchParams({
      q: query || '',
      genre: filters.genre || '',
      year: filters.year || '',
      type: filters.type || '',
      status: filters.status || '',
      page: filters.page || 1,
      limit: filters.limit || 20
    });
    return this.request(`/anime/search?${params.toString()}`);
  }

  static async getList(type = 'trending', page = 1, limit = 18) {
      const route = type === 'topRated' ? 'top-rated' : type;
      return this.request(`/anime/${route}?page=${page}&limit=${limit}`);
  }

  static async getAnimeDetails(id) {
    return this.request(`/anime/${id}`);
  }

  static async addToWatchlist(animeId) {
    return this.request('/user/watchlist', {
      method: 'POST',
      body: JSON.stringify({ animeId }),
    });
  }

  static async removeFromWatchlist(animeId) {
    return this.request(`/user/watchlist/${animeId}`, {
      method: 'DELETE',
    });
  }

  static async addToFavorites(animeId) {
    return this.request('/user/favorites', {
      method: 'POST',
      body: JSON.stringify({ animeId }),
    });
  }

  static async removeFromFavorites(animeId) {
    return this.request(`/user/favorites/${animeId}`, {
      method: 'DELETE',
    });
  }

  static async getHistory() {
    return this.request('/user/history');
  }

  static async updateHistory(animeId, episode) {
    return this.request('/user/history', {
      method: 'POST',
      body: JSON.stringify({ animeId, episode }),
    });
  }
}

// Custom Hooks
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

export { ApiService, useDebounce, useClickOutside };
