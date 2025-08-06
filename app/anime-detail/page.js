'use client';
import React, { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Play, Star, Calendar, Clock, Eye, ChevronRight, Search, Filter,
  TrendingUp, Bookmark, Share2, Download, Settings, User, Bell,
  Grid3X3, List, ChevronLeft, Volume2, VolumeX, Maximize,
  Heart, MessageCircle, ThumbsUp, MoreHorizontal, X, Plus,
  CheckCircle, AlertCircle, Info, Zap, Crown, Award, Target,
  Menu, Moon, Sun, Globe, ChevronDown, Shuffle, History,
  ArrowLeft, ExternalLink, Users, Trophy, Film
} from 'lucide-react';

// API Service for anime details (using your data structure)
class AnimeDetailsApiService {
  static baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/anime';

  static async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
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
      console.error('API request failed:', error);
      throw error;
    }
  }

  static async getAnimeDetails(id) {
    try {
      const data = await this.request(`/${id}`);
      return this.normalizeAnimeData(data);
    } catch (error) {
      console.error('Failed to load anime details:', error);
      // Return mock data for demonstration
      return {
        id: id,
        title: "Attack on Titan",
        description: "Centuries ago, mankind was slaughtered to near extinction by monstrous humanoid creatures called Titans, forcing humans to hide in fear behind enormous concentric walls. What makes these giants truly terrifying is that their taste for human flesh is not born out of hunger but what appears to be out of pleasure.",
        poster_url: "https://via.placeholder.com/400x600/18181B/ffffff?text=Attack+on+Titan",
        banner_url: "https://via.placeholder.com/1200x400/18181B/ffffff?text=Attack+on+Titan+Banner",
        rating: 9.2,
        year: 2013,
        type: "TV",
        status: "completed",
        genres: ["Action", "Drama", "Fantasy", "Military"],
        episodes: [
          { number: 1, title: "To You, in 2000 Years", video_url: "https://example.com/video1", duration: 1440 },
          { number: 2, title: "That Day", video_url: "https://example.com/video2", duration: 1440 },
          { number: 3, title: "A Dim Light Amid Despair", video_url: "https://example.com/video3", duration: 1440 }
        ],
        views: 15000000,
        favorites: 892456,
        studios: ["WIT Studio", "MAPPA"],
        source: "Manga",
        duration: 24,
        aired: "Apr 7, 2013 to Nov 5, 2023"
      };
    }
  }

  static async getSimilarAnime(id) {
    try {
      return await this.request(`/${id}/similar`);
    } catch (error) {
      console.error('Failed to load similar anime:', error);
      // Return mock similar anime
      return [
        { _id: '2', title: 'Demon Slayer', poster_url: 'https://via.placeholder.com/300x400/18181B/ffffff?text=Demon+Slayer', rating: 8.5 },
        { _id: '3', title: 'Jujutsu Kaisen', poster_url: 'https://via.placeholder.com/300x400/18181B/ffffff?text=Jujutsu+Kaisen', rating: 8.7 },
        { _id: '4', title: 'My Hero Academia', poster_url: 'https://via.placeholder.com/300x400/18181B/ffffff?text=My+Hero+Academia', rating: 7.9 },
        { _id: '5', title: 'One Piece', poster_url: 'https://via.placeholder.com/300x400/18181B/ffffff?text=One+Piece', rating: 9.1 }
      ];
    }
  }

  static async getReviews(id, page = 1, limit = 5) {
    try {
      return await this.request(`/${id}/reviews?page=${page}&limit=${limit}`);
    } catch (error) {
      console.error('Failed to load reviews:', error);
      // Return mock reviews
      return [
        {
          id: 1,
          user: { name: "AnimeWatcher123", avatar: "https://via.placeholder.com/40x40/E50914/ffffff?text=AW" },
          rating: 10,
          comment: "Absolutely incredible series! The character development is phenomenal and the plot twists keep you on the edge of your seat.",
          date: "2024-01-15",
          helpful: 245,
          spoiler: false
        },
        {
          id: 2,
          user: { name: "TitanSlayer", avatar: "https://via.placeholder.com/40x40/E50914/ffffff?text=TS" },
          rating: 9,
          comment: "Amazing animation quality, especially in the later seasons. The soundtrack is breathtaking!",
          date: "2024-01-10",
          helpful: 189,
          spoiler: false
        }
      ];
    }
  }

  // Data normalization for your structure
  static normalizeAnimeData(data) {
    return {
      id: data._id || data.id,
      title: data.title,
      description: data.description,
      poster_url: data.poster_url,
      banner_url: data.banner_url,
      rating: data.rating,
      year: data.year,
      type: data.type,
      status: data.status,
      genres: data.genres || [],
      episodes: data.episodes || [],
      views: data.views || 0,
      favorites: data.favorites || 0,
      studios: data.studios || [],
      source: data.source,
      duration: data.duration,
      aired: data.aired
    };
  }
}

// Custom hooks
const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    if (typeof window === 'undefined') {
      return initialValue;
    }
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      return initialValue;
    }
  });

  const setValue = (value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      }
    } catch (error) {
      console.error(error);
    }
  };

  return [storedValue, setValue];
};

// Components
const LoadingSpinner = () => (
  <div className="flex items-center justify-center p-8">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#E50914]"></div>
  </div>
);

const EpisodeCard = ({ episode, anime, isWatched, onPlay }) => (
  <div className="bg-[#18181B] rounded-lg overflow-hidden hover:bg-[#1F1F23] transition-colors group">
    <div className="relative">
      <img 
        src={episode.thumbnail || `https://via.placeholder.com/300x169/18181B/ffffff?text=Episode+${episode.number}`}
        alt={`Episode ${episode.number}`}
        className="w-full h-24 object-cover"
        onError={(e) => {
          e.target.src = `https://via.placeholder.com/300x169/18181B/ffffff?text=Episode+${episode.number}`;
        }}
      />
      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
        <button
          onClick={() => onPlay(episode)}
          className="bg-[#E50914] hover:bg-red-700 text-white p-3 rounded-full transition-colors"
        >
          <Play className="w-6 h-6" />
        </button>
      </div>
      <div className="absolute top-2 left-2">
        <span className="bg-black/80 text-white px-2 py-1 rounded text-xs font-medium">
          {Math.floor(episode.duration / 60)}m
        </span>
      </div>
      {isWatched && (
        <div className="absolute top-2 right-2">
          <CheckCircle className="w-5 h-5 text-green-500" />
        </div>
      )}
    </div>
    <div className="p-4">
      <div className="flex items-start justify-between mb-2">
        <h4 className="font-medium text-white group-hover:text-[#E50914] transition-colors line-clamp-2">
          {episode.number}. {episode.title}
        </h4>
      </div>
      {episode.description && (
        <p className="text-sm text-gray-400 line-clamp-2">
          {episode.description}
        </p>
      )}
    </div>
  </div>
);

const SimilarAnimeCard = ({ anime, onClick }) => (
  <div
    className="cursor-pointer group"
    onClick={() => onClick(anime)}
  >
    <div className="relative overflow-hidden rounded-lg mb-3">
      <img
        src={anime.poster_url || 'https://via.placeholder.com/300x400/18181B/ffffff?text=No+Image'}
        alt={anime.title}
        className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
        onError={(e) => {
          e.target.src = 'https://via.placeholder.com/300x400/18181B/ffffff?text=No+Image';
        }}
      />
      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
        <button className="bg-[#E50914] hover:bg-red-700 text-white p-2 rounded-full">
          <Play className="w-4 h-4" />
        </button>
      </div>
    </div>
    <h3 className="text-white font-medium text-sm group-hover:text-[#E50914] transition-colors line-clamp-2">
      {anime.title}
    </h3>
    <div className="flex items-center gap-1 mt-1">
      <Star className="w-3 h-3 text-yellow-400 fill-current" />
      <span className="text-xs text-gray-400">{anime.rating}</span>
    </div>
  </div>
);

const ReviewCard = ({ review }) => (
  <div className="bg-[#18181B] rounded-lg p-6">
    <div className="flex items-start gap-4">
      <img
        src={review.user.avatar}
        alt={review.user.name}
        className="w-10 h-10 rounded-full"
        onError={(e) => {
          e.target.src = 'https://via.placeholder.com/40x40/E50914/ffffff?text=' + review.user.name.charAt(0);
        }}
      />
      <div className="flex-1">
        <div className="flex items-center gap-3 mb-2">
          <h4 className="font-medium text-white">{review.user.name}</h4>
          <div className="flex items-center gap-1">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`w-3 h-3 ${i < review.rating / 2 ? 'text-yellow-400 fill-current' : 'text-gray-600'}`}
              />
            ))}
          </div>
          <span className="text-sm text-gray-400">{new Date(review.date).toLocaleDateString()}</span>
        </div>
        <p className="text-gray-300 mb-3 leading-relaxed">{review.comment}</p>
        <div className="flex items-center gap-4 text-sm">
          <button className="flex items-center gap-1 text-gray-400 hover:text-white transition-colors">
            <ThumbsUp className="w-4 h-4" />
            <span>Helpful ({review.helpful})</span>
          </button>
          <button className="text-gray-400 hover:text-white transition-colors">Reply</button>
        </div>
      </div>
    </div>
  </div>
);

// Main AnimeDetailsPage component
const AnimeDetailsPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const animeId = searchParams.get('id');

  // State
  const [anime, setAnime] = useState(null);
  const [similarAnime, setSimilarAnime] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('episodes');
  const [watchedEpisodes, setWatchedEpisodes] = useLocalStorage(`watched_${animeId}`, []);
  const [watchlist, setWatchlist] = useLocalStorage('watchlist', []);
  const [favorites, setFavorites] = useLocalStorage('favorites', []);
  const [showFullDescription, setShowFullDescription] = useState(false);

  // Load anime details
  useEffect(() => {
    const loadAnimeDetails = async () => {
      if (!animeId) return;
      
      setLoading(true);
      setError(null);
      
      try {
        const [animeData, similarData, reviewsData] = await Promise.allSettled([
          AnimeDetailsApiService.getAnimeDetails(animeId),
          AnimeDetailsApiService.getSimilarAnime(animeId),
          AnimeDetailsApiService.getReviews(animeId)
        ]);

        if (animeData.status === 'fulfilled') {
          setAnime(animeData.value);
        } else {
          throw new Error('Failed to load anime details');
        }

        if (similarData.status === 'fulfilled') {
          setSimilarAnime(Array.isArray(similarData.value) ? similarData.value : []);
        }

        if (reviewsData.status === 'fulfilled') {
          setReviews(Array.isArray(reviewsData.value) ? reviewsData.value : []);
        }
      } catch (error) {
        console.error('Failed to load anime details:', error);
        setError('Failed to load anime details. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadAnimeDetails();
  }, [animeId]);

  // Event handlers
  const handlePlayEpisode = (episode) => {
    router.push(`/watch?id=${animeId}&episode=${episode.number}`);
  };

  const handleSimilarAnimeClick = (similarAnime) => {
    router.push(`/anime-detail?id=${similarAnime._id || similarAnime.id}`);
  };

  const toggleWatchlist = () => {
    setWatchlist(prev => 
      prev.includes(animeId) 
        ? prev.filter(id => id !== animeId)
        : [...prev, animeId]
    );
  };

  const toggleFavorites = () => {
    setFavorites(prev => 
      prev.includes(animeId) 
        ? prev.filter(id => id !== animeId)
        : [...prev, animeId]
    );
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: anime?.title,
          text: `Check out ${anime?.title} on sakuraTV`,
          url: window.location.href
        });
      } catch (error) {
        console.log('Error sharing:', error);
      }
    } else {
      // Fallback to copying URL
      try {
        await navigator.clipboard.writeText(window.location.href);
        // You could show a toast notification here
      } catch (error) {
        console.log('Failed to copy URL:', error);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (error || !anime) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Something went wrong</h2>
          <p className="text-gray-400 mb-4">{error}</p>
          <button
            onClick={() => router.back()}
            className="bg-[#E50914] hover:bg-red-700 text-white px-6 py-2 rounded-lg transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const isInWatchlist = watchlist.includes(animeId);
  const isInFavorites = favorites.includes(animeId);

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white">
      <style jsx global>{`
        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .line-clamp-3 {
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #2d2d2d;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #555;
          border-radius: 10px;
        }
      `}</style>

      {/* Header */}
      <header className="bg-[#18181B] border-b border-gray-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.back()}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>
              <div className="text-[#E50914] font-bold text-2xl">sakuraTV</div>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={handleShare}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <Share2 className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative h-[400px] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0B0B] via-[#0B0B0B]/80 to-transparent z-10" />
        <img
          src={anime.banner_url || anime.poster_url}
          alt={anime.title}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.target.src = 'https://via.placeholder.com/1200x400/18181B/ffffff?text=' + encodeURIComponent(anime.title);
          }}
        />
        <div className="absolute inset-0 z-20 flex items-end">
          <div className="max-w-7xl mx-auto px-6 w-full pb-8">
            <div className="flex gap-8">
              {/* Poster */}
              <div className="flex-shrink-0">
                <img
                  src={anime.poster_url}
                  alt={anime.title}
                  className="w-48 h-72 object-cover rounded-lg shadow-xl"
                  onError={(e) => {
                    e.target.src = 'https://via.placeholder.com/300x450/18181B/ffffff?text=' + encodeURIComponent(anime.title);
                  }}
                />
              </div>
              
              {/* Info */}
              <div className="flex-1">
                <h1 className="text-4xl lg:text-5xl font-bold mb-4">{anime.title}</h1>
                
                {/* Stats */}
                <div className="flex items-center gap-6 mb-4">
                  <div className="flex items-center gap-1">
                    <Star className="w-5 h-5 text-yellow-400 fill-current" />
                    <span className="font-semibold">{anime.rating}</span>
                  </div>
                  <span className="text-gray-400">•</span>
                  <span>{anime.year}</span>
                  <span className="text-gray-400">•</span>
                  <span>{anime.type}</span>
                  <span className="text-gray-400">•</span>
                  <span>{anime.episodes.length} Episodes</span>
                </div>

                {/* Genres */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {anime.genres.map(genre => (
                    <span key={genre} className="bg-gray-800 px-3 py-1 rounded-full text-sm">
                      {genre}
                    </span>
                  ))}
                </div>

                {/* Description */}
                <p className={`text-gray-300 leading-relaxed mb-6 ${!showFullDescription ? 'line-clamp-3' : ''}`}>
                  {anime.description}
                </p>
                {anime.description && anime.description.length > 200 && (
                  <button
                    onClick={() => setShowFullDescription(!showFullDescription)}
                    className="text-[#E50914] hover:text-red-400 text-sm mb-6"
                  >
                    {showFullDescription ? 'Show Less' : 'Read More'}
                  </button>
                )}

                {/* Action Buttons */}
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => handlePlayEpisode(anime.episodes[0])}
                    className="bg-[#E50914] hover:bg-red-700 text-white px-8 py-3 rounded-lg font-medium flex items-center gap-2 transition-colors"
                  >
                    <Play className="w-5 h-5" />
                    Watch Now
                  </button>
                  <button
                    onClick={toggleWatchlist}
                    className={`px-6 py-3 rounded-lg font-medium flex items-center gap-2 transition-colors ${
                      isInWatchlist 
                        ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                        : 'bg-gray-800 hover:bg-gray-700 text-white'
                    }`}
                  >
                    <Bookmark className="w-5 h-5" />
                    {isInWatchlist ? 'In Watchlist' : 'Add to List'}
                  </button>
                  <button
                    onClick={toggleFavorites}
                    className={`px-6 py-3 rounded-lg font-medium flex items-center gap-2 transition-colors ${
                      isInFavorites 
                        ? 'bg-red-600 hover:bg-red-700 text-white' 
                        : 'bg-gray-800 hover:bg-gray-700 text-white'
                    }`}
                  >
                    <Heart className="w-5 h-5" />
                    {isInFavorites ? 'Favorited' : 'Add to Favorites'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-[#18181B] rounded-lg p-6 text-center">
            <Eye className="w-6 h-6 text-[#E50914] mx-auto mb-2" />
            <div className="text-2xl font-bold">{(anime.views / 1000000).toFixed(1)}M</div>
            <div className="text-gray-400 text-sm">Views</div>
          </div>
          <div className="bg-[#18181B] rounded-lg p-6 text-center">
            <Heart className="w-6 h-6 text-[#E50914] mx-auto mb-2" />
            <div className="text-2xl font-bold">{(anime.favorites / 1000).toFixed(0)}K</div>
            <div className="text-gray-400 text-sm">Favorites</div>
          </div>
          <div className="bg-[#18181B] rounded-lg p-6 text-center">
            <Clock className="w-6 h-6 text-[#E50914] mx-auto mb-2" />
            <div className="text-2xl font-bold">{anime.duration}m</div>
            <div className="text-gray-400 text-sm">Per Episode</div>
          </div>
          <div className="bg-[#18181B] rounded-lg p-6 text-center">
            <Trophy className="w-6 h-6 text-[#E50914] mx-auto mb-2" />
            <div className="text-2xl font-bold">#{Math.floor(Math.random() * 100) + 1}</div>
            <div className="text-gray-400 text-sm">Ranked</div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-8 border-b border-gray-800 mb-8">
          <button
            onClick={() => setActiveTab('episodes')}
            className={`pb-4 px-1 font-medium transition-colors ${
              activeTab === 'episodes' ? 'text-[#E50914] border-b-2 border-[#E50914]' : 'text-gray-400 hover:text-white'
            }`}
          >
            Episodes ({anime.episodes.length})
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`pb-4 px-1 font-medium transition-colors ${
              activeTab === 'reviews' ? 'text-[#E50914] border-b-2 border-[#E50914]' : 'text-gray-400 hover:text-white'
            }`}
          >
            Reviews ({reviews.length})
          </button>
          <button
            onClick={() => setActiveTab('similar')}
            className={`pb-4 px-1 font-medium transition-colors ${
              activeTab === 'similar' ? 'text-[#E50914] border-b-2 border-[#E50914]' : 'text-gray-400 hover:text-white'
            }`}
          >
            Similar
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'episodes' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {anime.episodes.map(episode => (
              <EpisodeCard
                key={episode.number}
                episode={episode}
                anime={anime}
                isWatched={watchedEpisodes.includes(episode.number)}
                onPlay={handlePlayEpisode}
              />
            ))}
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="space-y-6">
            {reviews.length > 0 ? (
              reviews.map(review => (
                <ReviewCard key={review.id} review={review} />
              ))
            ) : (
              <div className="text-center py-12 text-gray-400">
                <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No reviews yet. Be the first to write one!</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'similar' && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
            {similarAnime.map(similar => (
              <SimilarAnimeCard
                key={similar._id || similar.id}
                anime={similar}
                onClick={handleSimilarAnimeClick}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default AnimeDetailsPage;