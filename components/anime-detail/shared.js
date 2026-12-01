'use client';
// Helpers used by app/anime-detail/page.js and its components (moved from the page file).
import { useEffect } from 'react';
import { API_URL } from '@/lib/config';

// --- API Service ---
class AnimeDetailsApiService {
static baseUrl = API_URL;

static async request(endpoint, { timeoutMs = 10000 } = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(new Error('Request timed out')), timeoutMs);
    try {
    const response = await fetch(url, { signal: controller.signal, headers: { 'Accept': 'application/json' } });
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return await response.json();
    } catch (error) {
    console.error('API request failed:', error);
    throw new Error(`Failed to fetch data from ${url}.`);
    } finally {
    clearTimeout(timeoutId);
    }
}

static getAnimeDetails(id) {
    if (!id) throw new Error('Anime ID is required.');
    const safeId = encodeURIComponent(String(id));
    return this.request(`/anime/${safeId}`);
}

static async searchAnime(query, filters = {}) {
    const params = new URLSearchParams({
        q: query || '',
        page: String(filters.page || 1),
        limit: String(filters.limit || 20)
    });
    if (filters.genres && Array.isArray(filters.genres)) {
        filters.genres.forEach(genre => {
            if (genre) params.append('genre', genre);
        });
    }
    const data = await this.request(`/anime/search?${params.toString()}`);
    return data.results || data || [];
}
}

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

export { AnimeDetailsApiService, useClickOutside };
