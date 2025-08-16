// Create this as /lib/api.js or /utils/api.js in your frontend

class APIService {
  constructor() {
    this.baseURL = process.env.NEXT_PUBLIC_API_URL || '';
  }

  // Helper method to get auth headers
  getAuthHeaders() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
  }

  // Generic fetch wrapper with error handling
  async fetchAPI(endpoint, options = {}) {
    const url = `${this.baseURL}/api${endpoint}`;
    const config = {
      headers: this.getAuthHeaders(),
      ...options
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error(`API Error [${endpoint}]:`, error);
      throw error;
    }
  }

  // User Profile and Community APIs
  async getUserProfile() {
    return this.fetchAPI('/user/profile/community');
  }

  async getMilestoneProgress(userId) {
    return this.fetchAPI(`/user/${userId}/milestone-progress`);
  }

  async getAvailableBadges() {
    return this.fetchAPI('/milestones/badges');
  }

  async checkMilestones() {
    return this.fetchAPI('/user/check-milestones', { method: 'POST' });
  }

  // Activity and Social APIs
  async getUserActivity() {
    return this.fetchAPI('/user/activity');
  }

  async getUserFavorites() {
    return this.fetchAPI('/user/favorites');
  }

  async getUserWatchlist() {
    return this.fetchAPI('/user/watchlist');
  }

  async getCommunityLeaderboard(limit = 10) {
    return this.fetchAPI(`/community/leaderboard?limit=${limit}`);
  }

  async getGlobalActivity() {
    return this.fetchAPI('/community/activity');
  }

  // Comment APIs
  async getEpisodeComments(animeId, episodeNumber) {
    return this.fetchAPI(`/anime/${animeId}/episode/${episodeNumber}/comments`);
  }

  async postComment(animeId, episodeNumber, content, isSpoiler = false) {
    return this.fetchAPI(`/anime/${animeId}/episode/${episodeNumber}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content, isSpoiler })
    });
  }

  async postReply(commentId, content, isSpoiler = false) {
    return this.fetchAPI(`/comments/${commentId}/replies`, {
      method: 'POST',
      body: JSON.stringify({ content, isSpoiler })
    });
  }

  async likeComment(commentId) {
    return this.fetchAPI(`/comments/${commentId}/like`, { method: 'POST' });
  }

  async likeReply(commentId, replyId) {
    return this.fetchAPI(`/comments/${commentId}/replies/${replyId}/like`, { method: 'POST' });
  }

  // Watchlist and Favorites APIs
  async addToWatchlist(animeId) {
    return this.fetchAPI('/user/watchlist', {
      method: 'POST',
      body: JSON.stringify({ animeId })
    });
  }

  async removeFromWatchlist(animeId) {
    return this.fetchAPI(`/user/watchlist/${animeId}`, { method: 'DELETE' });
  }

  async addToFavorites(animeId) {
    return this.fetchAPI('/user/favorites', {
      method: 'POST',
      body: JSON.stringify({ animeId })
    });
  }

  async removeFromFavorites(animeId) {
    return this.fetchAPI(`/user/favorites/${animeId}`, { method: 'DELETE' });
  }

  // Watch Progress APIs
  async getWatchProgress(animeId, episodeNumber) {
    return this.fetchAPI(`/user/progress/anime/${animeId}/episode/${episodeNumber}`);
  }

  async updateWatchProgress(animeId, episodeNumber, currentTime, duration) {
    return this.fetchAPI(`/user/progress/anime/${animeId}/episode/${episodeNumber}`, {
      method: 'POST',
      body: JSON.stringify({ currentTime, duration })
    });
  }

  // Admin APIs (for admin users)
  async getUsersWithBadges(page = 1, limit = 20) {
    return this.fetchAPI(`/admin/users-with-badges?page=${page}&limit=${limit}`);
  }

  async awardBadge(userId, badgeName, reason) {
    return this.fetchAPI(`/admin/users/${userId}/award-badge`, {
      method: 'POST',
      body: JSON.stringify({ badgeName, reason })
    });
  }

  async removeBadge(userId, badgeName) {
    return this.fetchAPI(`/admin/users/${userId}/badges/${badgeName}`, { method: 'DELETE' });
  }

  async getCommentsForModeration() {
    return this.fetchAPI('/comments/manage');
  }

  async deleteComment(commentId) {
    return this.fetchAPI(`/comments/${commentId}`, { method: 'DELETE' });
  }

  async deleteReply(commentId, replyId) {
    return this.fetchAPI(`/comments/${commentId}/replies/${replyId}`, { method: 'DELETE' });
  }
}

// Create a singleton instance
const apiService = new APIService();

// Export both the class and the instance
export { APIService };
export default apiService;

// Helper hook for React components
import { useState, useEffect } from 'react';

export const useAPI = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const callAPI = async (apiCall, ...args) => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiCall(...args);
      setLoading(false);
      return result;
    } catch (err) {
      setError(err.message);
      setLoading(false);
      throw err;
    }
  };

  const clearError = () => setError(null);

  return { loading, error, callAPI, clearError };
};

// Helper hook for milestone notifications
export const useMilestoneNotification = () => {
  const [notifications, setNotifications] = useState([]);

  const addNotification = (badges, bonusXP) => {
    const notification = {
      id: Date.now(),
      badges,
      bonusXP,
      timestamp: new Date()
    };
    setNotifications(prev => [...prev, notification]);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== notification.id));
    }, 5000);
  };

  const removeNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  return { notifications, addNotification, removeNotification };
};