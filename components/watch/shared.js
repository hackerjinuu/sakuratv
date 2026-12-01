'use client';
// Helpers used by app/watch/page.js and its components (moved from the page file).
import { useEffect } from 'react';
import { isLoggedIn } from '@/lib/profileStore';
import { authFetch } from '@/lib/api';
import { API_URL } from '@/lib/config';

// --- Unified API Service ---
// NOTE: This service is well-structured with retry logic. No changes were needed.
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
          const errorBody = await response.text();
          console.error(`API Error Response: ${errorBody}`);
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        if (response.status === 204) return {};
        const data = await response.json();
        return data.results || data;
      } catch (error) {
        console.error(`API request failed on attempt ${retries + 1}:`, error);
        retries++;
        if (retries >= maxRetries) {
           throw new Error(`Max retries exceeded. Failed to fetch data from ${endpoint}.`);
        }
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, retries) * 100));
      }
    }
    throw new Error('API request failed after multiple retries.');
  }
  
  static async getAnimeDetails(id) { return this.request(`/anime/${id}`); }
  static async getList(type = 'trending', page = 1, limit = 18) { return this.request(`/anime/${type}?page=${page}&limit=${limit}`); }
  static async getFullUserProfile() { return this.request('/user/full-profile'); }
  static async addToWatchlist(animeId) { return this.request('/user/watchlist', { method: 'POST', body: JSON.stringify({ animeId }) }); }
  static async removeFromWatchlist(animeId) { return this.request(`/user/watchlist/${animeId}`, { method: 'DELETE' }); }
  static async addToFavorites(animeId) { return this.request('/user/favorites', { method: 'POST', body: JSON.stringify({ animeId }) }); }
  static async removeFromFavorites(animeId) { return this.request(`/user/favorites/${animeId}`, { method: 'DELETE' }); }
  static async getComments(animeId, episodeNumber) { return this.request(`/anime/${animeId}/episode/${episodeNumber}/comments`); }
  static async postComment(animeId, episodeNumber, content, isSpoiler) { return this.request(`/anime/${animeId}/episode/${episodeNumber}/comments`, { method: 'POST', body: JSON.stringify({ content, isSpoiler }) }); }
  static async postReply(commentId, content, isSpoiler) { return this.request(`/comments/${commentId}/replies`, { method: 'POST', body: JSON.stringify({ content, isSpoiler }) }); }
  static async likeComment(commentId) { return this.request(`/comments/${commentId}/like`, { method: 'POST' }); }
  static async likeReply(commentId, replyId) { return this.request(`/comments/${commentId}/replies/${replyId}/like`, { method: 'POST' }); }
  static async postVote(animeId, voteType) { return this.request(`/votes/anime/${animeId}`, { method: 'POST', body: JSON.stringify({ voteType }) }); }
  static async getVotes(animeId) { return this.request(`/votes/anime/${animeId}`); }
  static async getCharacters(animeId) { return this.request(`/anime/${animeId}/characters`); }

  // Background watch tracking. Quiet on purpose: no retries and no console.error,
  // so a brief network hiccup never shows a Next.js error overlay. keepalive lets
  // the final save finish while the user is leaving the page.
  static async track(endpoint, method, body) {
    if (!isLoggedIn()) return null;
    try {
      const res = await authFetch(`${this.baseUrl}${endpoint}`, {
        method,
        keepalive: method !== 'GET',
        headers: { 'Content-Type': 'application/json' },
        ...(body && { body: JSON.stringify(body) }),
      });
      return res.ok ? res.json() : null;
    } catch {
      return null;
    }
  }
  static recordHistory(animeId, episode) { return this.track('/user/history', 'POST', { animeId, episode }); }
  static getProgress(animeId, episode) { return this.track(`/user/progress/anime/${animeId}/episode/${episode}`, 'GET'); }
  static saveProgress(animeId, episode, currentTime, duration) {
    return this.track(`/user/progress/anime/${animeId}/episode/${episode}`, 'POST', { currentTime, duration });
  }
}

// Custom Hooks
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

// --- Helper & UI Components ---
const timeAgo = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const seconds = Math.floor((new Date() - date) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    return Math.floor(seconds) + " seconds ago";
};

export { ApiService, useClickOutside, timeAgo };
