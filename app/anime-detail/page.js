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
        'Authorization': `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('token') : ''}`,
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
      // Return mock data for demonstration if API fails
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
        episodes: Array.from({ length: 25 }, (_, i) => ({ number: i + 1, title: `Episode ${i+1}`, video_url: "https://example.com/video1", duration: 1440, thumbnail: null, description: `This is a short summary for episode ${i+1}.` })),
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
        { _id: '5', title: 'One Piece', poster_url: 'https://via.placeholder.com/300x400/18181B/ffffff?text=One+Piece', rating: 9.1 },
        { _id: '6', title: 'Vinland Saga', poster_url: 'https://via.placeholder.com/300x400/18181B/ffffff?text=Vinland+Saga', rating: 8.8 },
        { _id: '7', title: 'Fullmetal Alchemist', poster_url: 'https://via.placeholder.com/300x400/18181B/ffffff?text=Fullmetal+Alchemist', rating: 9.1 }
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
        { id: 1, user: { name: "AnimeWatcher123", avatar: "https://via.placeholder.com/40x40/E50914/ffffff?text=AW" }, rating: 10, comment: "Absolutely incredible series! The character development is phenomenal and the plot twists keep you on the edge of your seat.", date: "2024-01-15", helpful: 245, spoiler: false },
        { id: 2, user: { name: "TitanSlayer", avatar: "https://via.placeholder.com/40x40/E50914/ffffff?text=TS" }, rating: 9, comment: "Amazing animation quality, especially in the later seasons. The soundtrack is breathtaking!", date: "2024-01-10", helpful: 189, spoiler: false }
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
        onError={(e) => { e.target.src = `https://via.placeholder.com/300x169/18181B/ffffff?text=Episode+${episode.number}`; }}
      />
      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
        <button onClick={() => onPlay(episode)} className="bg-[#E50914] hover:bg-red-700 text-white p-3 rounded-full transition-colors">
          <Play className="w-6 h-6" />
        </button>
      </div>
      <div className="absolute top-2 left-2">
        <span className="bg-black/80 text-white px-2 py-1 rounded text-xs font-medium">{Math.floor(episode.duration / 60)}m</span>
      </div>
      {isWatched && <div className="absolute top-2 right-2"><CheckCircle className="w-5 h-5 text-green-500" /></div>}
    </div>
    <div className="p-4">
      <h4 className="font-medium text-white group-hover:text-[#E50914] transition-colors line-clamp-2 mb-2">
        {episode.number}. {episode.title}
      </h4>
      {episode.description && <p className="text-sm text-gray-400 line-clamp-2">{episode.description}</p>}
    </div>
  </div>
);

const SimilarAnimeCard = ({ anime, onClick }) => (
  <div className="cursor-pointer group" onClick={() => onClick(anime)}>
    <div className="relative overflow-hidden rounded-lg mb-3">
      <img
        src={anime.poster_url || 'https://via.placeholder.com/300x400/18181B/ffffff?text=No+Image'}
        alt={anime.title}
        className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
        onError={(e) => { e.target.src = 'https://via.placeholder.com/300x400/18181B/ffffff?text=No+Image'; }}
      />
      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
        <button className="bg-[#E50914] hover:bg-red-700 text-white p-2 rounded-full"><Play className="w-4 h-4" /></button>
      </div>
    </div>
    <h3 className="text-white font-medium text-sm group-hover:text-[#E50914] transition-colors line-clamp-2">{anime.title}</h3>
    <div className="flex items-center gap-1 mt-1">
      <Star className="w-3 h-3 text-yellow-400 fill-current" />
      <span className="text-xs text-gray-400">{anime.rating}</span>
    </div>
  </div>
);

const ReviewCard = ({ review }) => (
  <div className="bg-[#18181B] rounded-lg p-4 sm:p-6">
    <div className="flex items-start gap-4">
      <img
        src={review.user.avatar}
        alt={review.user.name}
        className="w-10 h-10 rounded-full"
        onError={(e) => { e.target.src = 'https://via.placeholder.com/40x40/E50914/ffffff?text=' + review.user.name.charAt(0); }}
      />
      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2">
          <h4 className="font-medium text-white">{review.user.name}</h4>
          <div className="flex items-center gap-1">
            {[...Array(5)].map((_, i) => <Star key={i} className={`w-3 h-3 ${i < review.rating / 2 ? 'text-yellow-400 fill-current' : 'text-gray-600'}`} />)}
          </div>
          <span className="text-sm text-gray-400">{new Date(review.date).toLocaleDateString()}</span>
        </div>
        <p className="text-gray-300 mb-3 leading-relaxed">{review.comment}</p>
        <div className="flex items-center gap-4 text-sm">
          <button className="flex items-center gap-1 text-gray-400 hover:text-white transition-colors"><ThumbsUp className="w-4 h-4" /><span>Helpful ({review.helpful})</span></button>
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
        if (animeData.status === 'fulfilled') setAnime(animeData.value); else throw new Error('Failed to load anime details');
        if (similarData.status === 'fulfilled') setSimilarAnime(Array.isArray(similarData.value) ? similarData.value : []);
        if (reviewsData.status === 'fulfilled') setReviews(Array.isArray(reviewsData.value) ? reviewsData.value : []);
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
  const handlePlayEpisode = (episode) => router.push(`/watch?id=${animeId}&episode=${episode.number}`);
  const handleSimilarAnimeClick = (similar) => router.push(`/anime-detail?id=${similar._id || similar.id}`);
  const toggleWatchlist = () => setWatchlist(prev => prev.includes(animeId) ? prev.filter(id => id !== animeId) : [...prev, animeId]);
  const toggleFavorites = () => setFavorites(prev => prev.includes(animeId) ? prev.filter(id => id !== animeId) : [...prev, animeId]);
  
  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({ title: anime?.title, text: `Check out ${anime?.title} on sakuraTV`, url: window.location.href }).catch(e => console.log('Share failed:', e));
    } else {
      await navigator.clipboard.writeText(window.location.href).catch(e => console.log('Copy failed:', e));
      alert('Link copied to clipboard!'); // Replace with a better notification system
    }
  };

  if (loading) return <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center"><LoadingSpinner /></div>;
  if (error || !anime) return (
    <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center p-4">
      <div className="text-center">
        <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-white mb-2">Something went wrong</h2>
        <p className="text-gray-400 mb-4">{error}</p>
        <button onClick={() => router.back()} className="bg-[#E50914] hover:bg-red-700 text-white px-6 py-2 rounded-lg transition-colors">Go Back</button>
      </div>
    </div>
  );

  const isInWatchlist = watchlist.includes(animeId);
  const isInFavorites = favorites.includes(animeId);

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white">
      <style jsx global>{`
        .line-clamp-2, .line-clamp-3 { display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; }
        .line-clamp-2 { -webkit-line-clamp: 2; }
        .line-clamp-3 { -webkit-line-clamp: 3; }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #2d2d2d; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #555; border-radius: 10px; }
      `}</style>

      {/* Header */}
      <header className="bg-[#18181B]/80 backdrop-blur-md border-b border-gray-800 sticky top-0 z-40">
        <div className="max-w-8xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => router.back()} className="text-gray-400 hover:text-white transition-colors p-2 rounded-full hover:bg-gray-700"><ArrowLeft className="w-5 h-5" /></button>
              <div className="text-[#E50914] font-bold text-xl sm:text-2xl hidden sm:block">sakuraTV</div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <button onClick={handleShare} className="text-gray-400 hover:text-white transition-colors p-2 rounded-full hover:bg-gray-700"><Share2 className="w-5 h-5" /></button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative min-h-[50vh] md:min-h-[400px] flex items-end">
        <div className="absolute inset-0">
            <img src={anime.banner_url || anime.poster_url} alt={anime.title} className="w-full h-full object-cover opacity-30" onError={(e) => { e.target.src = 'https://via.placeholder.com/1200x400/18181B/ffffff?text=Banner'; }}/>
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/80 to-transparent" />
        </div>
        <div className="relative max-w-8xl mx-auto px-4 sm:px-6 w-full pb-8 pt-24">
          <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-center md:items-end">
            <div className="flex-shrink-0 text-center">
              <img src={anime.poster_url} alt={anime.title} className="w-40 sm:w-48 h-auto object-cover rounded-lg shadow-xl mx-auto" onError={(e) => { e.target.src = 'https://via.placeholder.com/300x450/18181B/ffffff?text=' + encodeURIComponent(anime.title); }}/>
            </div>
            <div className="flex-1 text-center md:text-left">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-3">{anime.title}</h1>
              <div className="flex flex-wrap justify-center md:justify-start items-center gap-x-4 gap-y-2 mb-4 text-gray-300">
                <div className="flex items-center gap-1.5"><Star className="w-4 h-4 text-yellow-400 fill-current" /><span className="font-semibold text-white">{anime.rating}</span></div>
                <span className="hidden sm:inline text-gray-500">•</span>
                <span>{anime.year}</span>
                <span className="hidden sm:inline text-gray-500">•</span>
                <span>{anime.type}</span>
                <span className="hidden sm:inline text-gray-500">•</span>
                <span>{anime.episodes.length} Episodes</span>
              </div>
              <div className="flex flex-wrap justify-center md:justify-start gap-2 mb-4">
                {anime.genres.slice(0, 4).map(genre => <span key={genre} className="bg-gray-800/80 px-3 py-1 rounded-full text-xs sm:text-sm">{genre}</span>)}
              </div>
              <p className={`text-gray-400 text-sm sm:text-base leading-relaxed mb-4 max-w-2xl mx-auto md:mx-0 ${!showFullDescription ? 'line-clamp-3' : ''}`}>{anime.description}</p>
              {anime.description && anime.description.length > 200 && (
                <button onClick={() => setShowFullDescription(!showFullDescription)} className="text-[#E50914] hover:text-red-400 text-sm mb-5">{showFullDescription ? 'Show Less' : 'Read More'}</button>
              )}
              <div className="flex flex-wrap justify-center md:justify-start items-center gap-3 sm:gap-4">
                <button onClick={() => handlePlayEpisode(anime.episodes[0])} className="bg-[#E50914] hover:bg-red-700 text-white px-5 sm:px-8 py-2.5 sm:py-3 rounded-lg font-medium flex items-center gap-2 transition-colors text-sm sm:text-base"><Play className="w-5 h-5" />Watch Now</button>
                <button onClick={toggleWatchlist} className={`p-3 rounded-lg transition-colors ${isInWatchlist ? 'bg-blue-600 hover:bg-blue-700 text-white' : 'bg-gray-800/80 hover:bg-gray-700 text-white'}`}><Bookmark className="w-5 h-5" /></button>
                <button onClick={toggleFavorites} className={`p-3 rounded-lg transition-colors ${isInFavorites ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-gray-800/80 hover:bg-gray-700 text-white'}`}><Heart className="w-5 h-5" /></button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <main className="max-w-8xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-3">
            <div className="border-b border-gray-800 mb-6 sm:mb-8 overflow-x-auto custom-scrollbar">
              <div className="flex items-center gap-4 sm:gap-8 whitespace-nowrap">
                <button onClick={() => setActiveTab('episodes')} className={`pb-4 px-1 font-medium transition-colors ${activeTab === 'episodes' ? 'text-[#E50914] border-b-2 border-[#E50914]' : 'text-gray-400 hover:text-white'}`}>Episodes ({anime.episodes.length})</button>
                <button onClick={() => setActiveTab('reviews')} className={`pb-4 px-1 font-medium transition-colors ${activeTab === 'reviews' ? 'text-[#E50914] border-b-2 border-[#E50914]' : 'text-gray-400 hover:text-white'}`}>Reviews ({reviews.length})</button>
                <button onClick={() => setActiveTab('similar')} className={`pb-4 px-1 font-medium transition-colors ${activeTab === 'similar' ? 'text-[#E50914] border-b-2 border-[#E50914]' : 'text-gray-400 hover:text-white'}`}>Similar</button>
              </div>
            </div>
            {activeTab === 'episodes' && <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">{anime.episodes.map(ep => <EpisodeCard key={ep.number} episode={ep} anime={anime} isWatched={watchedEpisodes.includes(ep.number)} onPlay={handlePlayEpisode}/>)}</div>}
            {activeTab === 'reviews' && <div className="space-y-6">{reviews.length > 0 ? reviews.map(r => <ReviewCard key={r.id} review={r} />) : <div className="text-center py-12 text-gray-400"><MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" /><p>No reviews yet.</p></div>}</div>}
            {activeTab === 'similar' && <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">{similarAnime.map(s => <SimilarAnimeCard key={s._id || s.id} anime={s} onClick={handleSimilarAnimeClick}/>)}</div>}
          </div>

          {/* Sidebar Info */}
          <aside className="lg:col-span-1 space-y-6">
            <div className="bg-[#18181B] rounded-lg p-4 sm:p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Information</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-gray-400">Type:</span><span className="text-white font-medium">{anime.type}</span></div>
                <div className="flex justify-between"><span className="text-gray-400">Status:</span><span className="text-white font-medium capitalize">{anime.status}</span></div>
                <div className="flex justify-between"><span className="text-gray-400">Aired:</span><span className="text-white font-medium text-right">{anime.aired}</span></div>
                <div className="flex justify-between"><span className="text-gray-400">Studios:</span><span className="text-white font-medium text-right">{anime.studios.join(', ')}</span></div>
                <div className="flex justify-between"><span className="text-gray-400">Source:</span><span className="text-white font-medium">{anime.source}</span></div>
                <div className="flex justify-between"><span className="text-gray-400">Views:</span><span className="text-white font-medium">{(anime.views / 1000000).toFixed(1)}M</span></div>
                <div className="flex justify-between"><span className="text-gray-400">Favorites:</span><span className="text-white font-medium">{(anime.favorites / 1000).toFixed(0)}K</span></div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default AnimeDetailsPage;
  