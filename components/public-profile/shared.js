'use client';
// Helpers used by app/public-profile/page.js and its components (moved from the page file).
import { useEffect } from 'react';
import { authFetch } from '@/lib/api';
import { API_URL } from '@/lib/config';

// --- API Service (adapted from home page) ---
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
        const response = await authFetch(url, config); // cookies, CSRF and refresh
        if (!response.ok) {
            if (response.status === 204 && options.method === 'DELETE') return {};
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        if (response.status === 204) return {};
        const data = await response.json();
        return data.results || data;
    }

    static async getPublicProfile(username) {
        return this.request(`/users/profile/${username}`);
    }
    static async getViewerProfileData() {
        return this.request('/user/full-profile');
    }
    static async getAnimeDetails(id) {
        return this.request(`/anime/${id}`);
    }
    static async addToWatchlist(animeId) { return this.request('/user/watchlist', { method: 'POST', body: JSON.stringify({ animeId }) }); }
    static async removeFromWatchlist(animeId) { return this.request(`/user/watchlist/${animeId}`, { method: 'DELETE' }); }
    static async addToFavorites(animeId) { return this.request('/user/favorites', { method: 'POST', body: JSON.stringify({ animeId }) }); }
    static async removeFromFavorites(animeId) { return this.request(`/user/favorites/${animeId}`, { method: 'DELETE' }); }
}

// --- Custom Hooks (adapted from home page) ---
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

export { ApiService, useClickOutside };
