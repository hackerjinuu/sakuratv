'use client';
// Helpers used by app/voice-artist/page.js and its components (moved from the page file).
import { API_URL } from '@/lib/config';

// API Service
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

    try {
      const response = await fetch(url, config);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error(`API request failed:`, error);
      throw error;
    }
  }

  static async getVoiceArtist(artistName) {
    return this.request(`/voice-artists/${encodeURIComponent(artistName)}`);
  }
}

export { ApiService };
