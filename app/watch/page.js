'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo, Suspense } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Play, Maximize, ChevronLeft, ChevronRight, Users, Search, Lightbulb, Star, Bookmark, Heart, RefreshCw, ThumbsUp, MessageSquare, Send, MoreHorizontal, X } from 'lucide-react';
import Header from '@/components/Header';
import { useProfileStore, getAuthToken } from '@/lib/profileStore';

// --- Unified API Service ---
// NOTE: This service is well-structured with retry logic. No changes were needed.
class ApiService {
  static baseUrl = process.env.NEXT_PUBLIC_API_URL || 'https://sakuratv-backend.onrender.com//api';

  static async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const token = getAuthToken();
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };

    const maxRetries = 3;
    let retries = 0;

    while (retries < maxRetries) {
      try {
        const response = await fetch(url, config);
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

// --- NEW: Skeleton Loaders for better UX ---
const SkeletonLoader = ({ className }) => <div className={`bg-gray-800/50 animate-pulse rounded-lg ${className}`}></div>;

const PageSkeletonLoader = () => (
  <div className="container mx-auto px-4 py-4">
    <div className="flex flex-col md:flex-row gap-6 md:gap-8 mb-6">
        <SkeletonLoader className="mx-auto md:mx-0 w-48 md:w-52 lg:w-60 h-72 md:h-80 lg:h-96 flex-shrink-0 rounded-xl" />
        <div className="flex-1">
            <SkeletonLoader className="h-5 w-48 mb-3" />
            <SkeletonLoader className="h-10 w-3/4 mb-4" />
            <div className="flex flex-wrap gap-2 mb-6">
                <SkeletonLoader className="h-6 w-20 rounded-full" /><SkeletonLoader className="h-6 w-16 rounded-full" /><SkeletonLoader className="h-6 w-24 rounded-full" />
            </div>
            <SkeletonLoader className="h-24 w-full mb-6" />
            <div className="flex gap-3">
                <SkeletonLoader className="h-12 flex-1 sm:w-40" /><SkeletonLoader className="h-12 w-12" />
            </div>
        </div>
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 xl:col-span-9">
            <SkeletonLoader className="aspect-video w-full mb-6" />
            <SkeletonLoader className="h-60 w-full" />
        </div>
        <div className="lg:col-span-4 xl:col-span-3 space-y-6">
            <SkeletonLoader className="h-36 w-full" />
            <SkeletonLoader className="h-96 w-full" />
        </div>
    </div>
  </div>
);

const ErrorComponent = React.memo(({ message, onRetry }) => (
  <div className="text-center py-10 bg-[#18181B] rounded-lg border border-gray-800">
    <p className="text-red-400 mb-4">{message}</p>
    {onRetry && (
        <button onClick={onRetry} className="bg-[#E50914] hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg flex items-center gap-2 mx-auto">
            <RefreshCw className="w-4 h-4" /> Try Again
        </button>
    )}
  </div>
));
ErrorComponent.displayName = 'ErrorComponent';

const StarIcon = ({ className }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 20 20">
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
  </svg>
);

const MobileAnimePopup = ({ anime, onClose, onWatchNow, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
    const popupRef = useRef(null);
    useClickOutside(popupRef, onClose);

    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, []);

    if (!anime) return null;

    const synopsis = anime.background || anime.synopsis || 'No synopsis available.';

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
            <div
                ref={popupRef}
                className="w-full max-w-full sm:max-w-md bg-gradient-to-br from-[#1c1c1f] to-[#121212] border-t-2 sm:border-2 border-[#E50914]/50 rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col animate-slide-up-fade"
            >
                <div className="relative h-48 sm:h-64 rounded-t-2xl overflow-hidden flex-shrink-0">
                     <Image
                        src={anime.image_url || 'https://placehold.co/400x256/1a1a1a/666666?text=Anime'}
                        alt={anime.title_english || anime.title}
                        fill
                        className="w-full h-full object-cover"
                        onError={(e) => { e.currentTarget.src = 'https://placehold.co/400x256/1a1a1a/666666?text=Anime'; }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#18181B] via-[#18181B]/70 to-transparent" />
                    <button onClick={onClose} className="absolute top-4 right-4 bg-black/60 p-2 rounded-full text-white hover:bg-black/80 transition-colors z-10" aria-label="Close popup">
                        <X className="w-5 h-5" />
                    </button>
                    <div className="absolute bottom-0 left-0 p-4 w-full">
                         <h3 className="font-bold text-xl sm:text-2xl text-white line-clamp-2">{anime.title_english || anime.title}</h3>
                    </div>
                </div>
                <div className="p-4 flex-1 overflow-y-auto no-scrollbar">
                    <div className="flex items-center gap-2 text-sm text-gray-400 mb-4 flex-wrap">
                        {anime.score && (<div className="flex items-center gap-1 text-yellow-400 font-semibold"><Star className="w-4 h-4 fill-current" /><span>{anime.score}</span></div>)}
                        {anime.score && <span className="text-gray-600">•</span>}
                        <span className="bg-gray-700/50 px-2 py-0.5 rounded text-gray-300">{anime.type}</span>
                        <span className="text-gray-600">•</span>
                        <span>{anime.episodes || '?'} Ep</span>
                        {anime.status && <><span className="text-gray-600">•</span><span className="capitalize">{anime.status.replace(/_/g, ' ')}</span></>}
                    </div>

                    {Array.isArray(anime.genre) && anime.genre.length > 0 && (
                         <div className="flex flex-wrap gap-2 mb-4">
                            {anime.genre.map(g => (<span key={g} className="text-xs bg-gray-700/50 px-2.5 py-1 rounded-full">{g}</span>))}
                        </div>
                    )}
                    <p className="text-sm sm:text-base text-gray-300">{synopsis}</p>
                </div>
                <div className="flex items-center gap-3 p-4 border-t border-gray-700/50 flex-shrink-0 bg-[#1c1c1f]/50">
                    <button onClick={onWatchNow} className="flex-1 bg-[#E50914] hover:bg-red-700 text-white px-4 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-transform duration-200 transform hover:scale-105"><Play className="w-5 h-5" />Watch Now</button>
                    <button onClick={() => onToggleWatchlist(anime._id)} className={`p-3 rounded-lg transition-colors ${isWatchlisted ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`} title={isWatchlisted ? "In Watchlist" : "Add to Watchlist"} aria-pressed={isWatchlisted}><Bookmark className={`w-5 h-5 ${isWatchlisted ? 'fill-current' : ''}`} /></button>
                    <button onClick={() => onToggleFavorite(anime._id)} className={`p-3 rounded-lg transition-colors ${isFavorited ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`} title={isFavorited ? "Favorited" : "Add to Favorites"} aria-pressed={isFavorited}><Heart className={`w-5 h-5 ${isFavorited ? 'fill-current' : ''}`} /></button>
                </div>
            </div>
        </div>
    );
};

const LoginPopup = ({ onClose, onLogin }) => {
    const popupRef = useRef(null);
    useClickOutside(popupRef, onClose);

    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, []);

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fade-in">
            <div ref={popupRef} className="w-full max-w-sm bg-gradient-to-br from-[#1c1c1f] to-[#121212] border-2 border-[#E50914]/50 rounded-2xl shadow-2xl p-8 text-center animate-slide-up-fade">
                <h3 className="font-bold text-2xl text-white mb-4">Login Required</h3>
                <p className="text-gray-300 mb-6">You need to be logged in to perform this action.</p>
                <div className="flex flex-col gap-4">
                    <button onClick={onLogin} className="w-full bg-[#E50914] hover:bg-red-700 text-white px-4 py-3 rounded-lg font-semibold transition-transform duration-200 transform hover:scale-105">
                        Go to Login
                    </button>
                    <button onClick={onClose} className="w-full bg-gray-800/80 hover:bg-gray-700/80 text-white px-4 py-3 rounded-lg font-semibold transition-colors">
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
};


const AnimeHoverPopup = ({ anime, onAnimeClick, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
    if (!anime) return null;
    const synopsis = anime.background || anime.synopsis || 'No synopsis available.';
    return (
        <div className="w-full min-h-60 rounded-xl bg-[#1c1c1f] border border-gray-700 shadow-2xl p-4 text-white flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div>
                <h3 className="font-bold text-lg line-clamp-2 mb-2">{anime.title_english || anime.title}</h3>
                <div className="flex items-center gap-2 text-xs text-gray-400 mb-3 flex-wrap">
                    {anime.score && <div className="flex items-center gap-1 text-yellow-400 font-semibold"><Star className="w-3.5 h-3.5 fill-current" /><span>{anime.score}</span></div>}
                    {anime.score && <span className="text-gray-600">•</span>}
                    <span>{anime.type}</span><span className="text-gray-600">•</span><span>{anime.episodes || '?'} Ep</span>
                    {anime.status && <><span className="text-gray-600">•</span><span className="capitalize">{anime.status.replace(/_/g, ' ')}</span></>}
                </div>
                <p className="text-sm text-gray-300 line-clamp-4 mb-4">{synopsis}</p>
                {Array.isArray(anime.genre) && anime.genre.length > 0 && (<div className="flex flex-wrap gap-1.5 mb-4">{anime.genre.slice(0, 3).map(g => (<span key={g} className="text-xs bg-gray-700/50 px-2 py-1 rounded-full">{g}</span>))}</div>)}
            </div>
            <div className="flex items-center gap-2 mt-auto">
                <button onClick={() => onAnimeClick(anime)} className="flex-1 bg-[#E50914] hover:bg-red-700 text-white px-4 py-2 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors text-sm"><Play className="w-4 h-4" />Watch Now</button>
                <button onClick={(e) => { e.stopPropagation(); onToggleWatchlist(anime._id); }} className={`p-2 rounded-lg transition-colors ${isWatchlisted ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`} title={isWatchlisted ? "In Watchlist" : "Add to Watchlist"} aria-pressed={isWatchlisted}><Bookmark className={`w-5 h-5 ${isWatchlisted ? 'fill-current' : ''}`} /></button>
                <button onClick={(e) => { e.stopPropagation(); onToggleFavorite(anime._id); }} className={`p-2 rounded-lg transition-colors ${isFavorited ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`} title={isFavorited ? "Favorited" : "Add to Favorites"} aria-pressed={isFavorited}><Heart className={`w-5 h-5 ${isFavorited ? 'fill-current' : ''}`} /></button>
            </div>
        </div>
    );
};

const AnimeCard = ({ anime, onAnimeClick, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [popupStyle, setPopupStyle] = useState({});
  const showTimeoutRef = useRef(null);
  const hideTimeoutRef = useRef(null);
  const cardRef = useRef(null);
  const { image_url, title, title_english, type, episodes, score, aired_from_year, genre, status } = anime;

  const handleMouseEnter = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) return;
    clearTimeout(hideTimeoutRef.current);
    showTimeoutRef.current = setTimeout(() => {
        if (cardRef.current) {
            const rect = cardRef.current.getBoundingClientRect();
            const popupWidth = 288, popupMargin = 16, spaceRight = window.innerWidth - rect.right;
            const style = { top: '-2rem', transformOrigin: 'left center' };
            if (spaceRight > popupWidth + popupMargin) {
              style.left = `calc(100% + ${popupMargin}px)`;
            } else { 
              style.right = `calc(100% + ${popupMargin}px)`; 
              style.transformOrigin = 'right center'; 
            }
            setPopupStyle(style);
        }
        setIsHovered(true);
    }, 300);
  };
  const handleMouseLeave = () => {
    clearTimeout(showTimeoutRef.current);
    hideTimeoutRef.current = setTimeout(() => setIsHovered(false), 200);
  };

  return (
    <div className="relative" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      <div ref={cardRef} className="group bg-[#18181B] rounded-xl overflow-hidden border border-gray-700/30 hover:border-gray-600/50 transition-all duration-300 hover:shadow-xl hover:shadow-black/20 transform hover:-translate-y-1 h-full flex flex-col">
        <div className="aspect-[2/3] relative overflow-hidden">
          <Image src={image_url} alt={title_english || title || 'Anime cover image'} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw" className="object-cover transition-transform duration-500 group-hover:scale-110" onError={(e) => { e.currentTarget.src = 'https://placehold.co/400x600/1a1a1a/666666?text=No+Image'; }} unoptimized={image_url?.includes('placehold.co')} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
            <button onClick={(e) => { e.stopPropagation(); onAnimeClick(anime); }} className="bg-[#E50914]/90 backdrop-blur-sm hover:bg-[#E50914] text-white p-4 rounded-full transition-all duration-300 transform scale-0 group-hover:scale-100" aria-label={`Watch ${title_english || title}`}><Play className="w-6 h-6" /></button>
          </div>
          {status && (<div className="absolute top-3 left-3"><span className={`px-2 py-1 text-xs font-medium rounded-full backdrop-blur-sm ${status.toLowerCase().includes('airing') ? 'bg-green-600/90 text-white' : status.toLowerCase().includes('finished') ? 'bg-blue-600/90 text-white' : 'bg-gray-600/90 text-white'}`}>{status}</span></div>)}
          <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300"><span className="bg-black/80 backdrop-blur-sm text-white px-2 py-1 rounded-full text-xs font-medium">{episodes || '?'} EP</span></div>
        </div>
        <div className="p-4 flex flex-col flex-1">
          <div className='flex-grow'>
            <h3 className="font-bold text-white text-base leading-tight mb-2 line-clamp-2 group-hover:text-[#E50914] transition-colors">{title_english || title || 'Unknown Title'}</h3>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-sm text-gray-400"><span className="px-2 py-1 bg-gray-700/50 rounded text-xs">{type || 'Unknown'}</span><span>{aired_from_year || 'N/A'}</span></div>
              {score && (<div className="flex items-center gap-1"><StarIcon className="w-4 h-4 text-yellow-500" /><span className="text-yellow-500 font-semibold text-sm">{score}</span></div>)}
            </div>
          </div>
          {Array.isArray(genre) && genre.length > 0 && (<div className="flex flex-wrap gap-1 mb-2">{genre.slice(0, 3).map((g, idx) => (<span key={idx} className="px-2 py-1 bg-gray-700/30 text-gray-300 text-xs rounded truncate">{g}</span>))}{genre.length > 3 && (<span className="px-2 py-1 bg-gray-700/30 text-gray-400 text-xs rounded">+{genre.length - 3}</span>)}</div>)}
        </div>
        <div className="absolute inset-0 cursor-pointer" onClick={() => onAnimeClick(anime)} role="button" tabIndex={0} onKeyDown={(e) => {if (e.key === 'Enter' || e.key === ' ') {onAnimeClick(anime);}}} aria-label={`View details for ${title_english || title}`} />
      </div>
      <div className={`absolute w-72 z-50 transition-all duration-200 ease-out hidden lg:block ${isHovered ? 'scale-105 opacity-100' : 'scale-100 opacity-0 pointer-events-none'}`} style={popupStyle}>
        {isHovered && <AnimeHoverPopup anime={anime} onAnimeClick={onAnimeClick} isWatchlisted={isWatchlisted} isFavorited={isFavorited} onToggleWatchlist={onToggleWatchlist} onToggleFavorite={onToggleFavorite} />}
      </div>
    </div>
  );
};

const ToggleSwitch = ({ id, checked, onChange, label }) => (
    <label htmlFor={id} className="flex items-center gap-2 cursor-pointer select-none text-sm text-gray-300">
        <div className="relative">
            <input type="checkbox" id={id} className="sr-only" checked={checked} onChange={onChange} />
            <div className={`block w-10 h-5 rounded-full transition-colors ${checked ? 'bg-[#E50914]' : 'bg-gray-700'}`}></div>
            <div className={`dot absolute left-0.5 top-0.5 bg-white w-4 h-4 rounded-full transition-transform ${checked ? 'translate-x-5' : ''}`}></div>
        </div>
        <span>{label}</span>
    </label>
);

const Breadcrumbs = React.memo(({ animeDetails }) => (
    <nav className="container mx-auto px-4 py-2 text-sm text-gray-400" aria-label="Breadcrumb">
      <ol className="list-none p-0 inline-flex">
        <li className="flex items-center">
          <Link href="/" className="hover:text-[#E50914]">Home</Link>
          <span className="mx-2">/</span>
        </li>
        <li className="flex items-center">
          <Link href="/Search" className="hover:text-[#E50914] capitalize">{animeDetails.type || 'Anime'}</Link>
           <span className="mx-2">/</span>
        </li>
        <li className="flex items-center">
          <span className="text-gray-200 line-clamp-1">{animeDetails.title_english || animeDetails.title}</span>
        </li>
      </ol>
    </nav>
));
Breadcrumbs.displayName = 'Breadcrumbs';

// --- Page Specific Components ---

const EpisodeList = React.memo(({ episodes, selectedEpisode, onEpisodeSelect }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const filteredEpisodes = useMemo(() => {
        if (!searchTerm) return episodes;
        return episodes.filter(ep => ep.episode_number.toString().includes(searchTerm) || (ep.title && ep.title.toLowerCase().includes(searchTerm.toLowerCase())));
    }, [episodes, searchTerm]);

    return (
        <div className="p-4 border-t border-gray-700">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-lg font-semibold text-white">Episodes</h3>
            <div className="relative">
              <input id="search-ep" aria-label="Search episodes" className="bg-gray-900/50 border border-gray-700 text-sm rounded-md pl-8 pr-2 py-1.5 w-36 focus:ring-2 focus:ring-[#E50914] focus:outline-none" type="text" placeholder="Search Ep." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            </div>
          </div>
          <div className="space-y-1.5 max-h-[400px] overflow-y-auto pr-2">
            {filteredEpisodes.length > 0 ? filteredEpisodes.map((episode) => (
              <button key={episode.episode_number} onClick={() => onEpisodeSelect(episode.episode_number)} className={`w-full text-left p-2.5 rounded-lg cursor-pointer text-sm transition-colors ${selectedEpisode === episode.episode_number ? 'bg-[#E50914] text-white font-semibold' : 'hover:bg-gray-700/50'}`}>
                <span className="font-medium mr-2">Ep {episode.episode_number}:</span> {episode.title || `Episode ${episode.episode_number}`}
              </button>
            )) : <p className="text-gray-400 p-2.5">No episodes found.</p>}
          </div>
        </div>
    );
});
EpisodeList.displayName = 'EpisodeList';

const VideoPlayerSection = React.memo(({ animeDetails, selectedEpisode, onEpisodeSelect, onPrev, onNext, autoPlay, onToggleAutoPlay, autoNext, onToggleAutoNext, onToggleLight, isLightOff }) => {
    const [currentServer, setCurrentServer] = useState('HD-1');
    const [showRealPlayer, setShowRealPlayer] = useState(false);
    const [isPlayerLoading, setIsPlayerLoading] = useState(false);
    const currentEpisodeData = animeDetails.episodes_list?.find(e => e.episode_number === selectedEpisode);
    const videoUrl = currentEpisodeData?.video_url;

    const handlePlayClick = () => {
        if (videoUrl) {
            setIsPlayerLoading(true);
            setShowRealPlayer(true);
        }
    };

    const handlePlayerLoad = () => {
        setIsPlayerLoading(false);
    };

    useEffect(() => {
        setShowRealPlayer(false);
        setIsPlayerLoading(false);
    }, [selectedEpisode, animeDetails]);

    return (
        <div className={`bg-[#18181B] border border-gray-800 rounded-lg overflow-hidden transition-all duration-300 ${isLightOff ? 'shadow-2xl shadow-red-500/20' : ''}`}>
          <div className={`aspect-video relative bg-black ${isLightOff ? 'relative z-50' : ''}`}>
            {isPlayerLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black z-20">
                    <div className="w-12 h-12 animate-spin rounded-full border-4 border-gray-700 border-t-[#E50914]"></div>
                </div>
            )}
            {showRealPlayer && videoUrl ? (
                <iframe
                    className={`w-full h-full transition-opacity duration-300 ${isPlayerLoading ? 'opacity-0' : 'opacity-100'}`}
                    src={videoUrl}
                    title="Video player"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    onLoad={handlePlayerLoad}>
                </iframe>
            ) : (
                <div
                    className="w-full h-full flex items-center justify-center cursor-pointer bg-cover bg-center"
                    style={{ backgroundImage: `url(${animeDetails.image_url || 'https://placehold.co/1280x720/1a1a1a/666666?text=No+Preview'})` }}
                    onClick={handlePlayClick}
                >
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm"></div>
                    <div className="relative z-10 flex flex-col items-center text-white p-4">
                        {!videoUrl ? (
                             <div className="bg-black/70 p-4 rounded-lg text-center">
                                <h3 className="text-xl font-bold mb-2">Video Not Available</h3>
                                <p className="text-gray-300">We couldn&apos;t find a video source for this episode. Please try another server or check back later.</p>
                            </div>
                        ) : (
                             <button
                                className="bg-[#E50914]/80 hover:bg-[#E50914] text-white p-5 rounded-full transition-all duration-300 transform hover:scale-110 shadow-lg shadow-black/50"
                                aria-label="Play video"
                            >
                                <Play className="w-10 h-10 ml-1" />
                            </button>
                        )}
                    </div>
                </div>
            )}
          </div>
           <div>
              <div className="p-4 space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-y-3 gap-x-4 text-sm">
                  <div className="flex items-center gap-4 flex-wrap">
                    <button onClick={onToggleLight} className="flex items-center gap-1.5 hover:text-[#E50914] transition-colors"><Lightbulb size={16} /> Light</button>
                    <ToggleSwitch id="auto-play" checked={autoPlay} onChange={onToggleAutoPlay} label="Auto Play" />
                    <ToggleSwitch id="auto-next" checked={autoNext} onChange={onToggleAutoNext} label="Auto Next" />
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button onClick={onPrev} className="bg-gray-800/80 hover:bg-gray-700/80 border border-gray-600 px-3 py-1.5 rounded-md flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed" aria-label="Previous Episode" disabled={!onPrev}><ChevronLeft size={16}/> Prev</button>
                    <button onClick={onNext} className="bg-gray-800/80 hover:bg-gray-700/80 border border-gray-600 px-3 py-1.5 rounded-md flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed" aria-label="Next Episode" disabled={!onNext}>Next <ChevronRight size={16}/></button>
                  </div>
                </div>
                <div className="flex items-center gap-4 flex-wrap">
                  <p className="text-white">You are watching: <span className="font-semibold">Episode {selectedEpisode}</span></p>
                  <div className="flex gap-2 items-center flex-wrap">
                    <span className="font-semibold">Servers:</span>
                    {['HD-1', 'HD-2', 'HD-3'].map(server => (<button key={server} onClick={() => setCurrentServer(server)} className={`px-3 py-1 rounded-md text-sm transition-colors ${currentServer === server ? 'bg-[#E50914]' : 'bg-gray-800/80 hover:bg-gray-700/80'}`}>{server}</button>))}
                  </div>
                </div>
                <div className="bg-red-900/30 text-red-300 border border-red-500/30 p-3 rounded-lg"><p className="text-sm">If the current server doesn&apos;t work, please try other servers.</p></div>
              </div>
              <EpisodeList episodes={animeDetails.episodes_list || []} selectedEpisode={selectedEpisode} onEpisodeSelect={onEpisodeSelect} />
          </div>
        </div>
    );
});
VideoPlayerSection.displayName = 'VideoPlayerSection';

const VotingSection = ({ animeDetails, onAuthRequired }) => {
    const [voteData, setVoteData] = useState({ bad: 0, good: 0, excellent: 0, total: 0 });
    const [userVote, setUserVote] = useState(null);
    const [loading, setLoading] = useState(true);
    const { isLoggedIn } = useProfileStore();

    const fetchVotes = useCallback(async () => {
        if (!animeDetails?._id) return;
        setLoading(true);
        try {
            const data = await ApiService.getVotes(animeDetails._id);
            setVoteData(data.voteCounts);
            setUserVote(data.userVote);
        } catch (error) { console.error("Failed to fetch votes:", error); } 
        finally { setLoading(false); }
    }, [animeDetails?._id]);

    useEffect(() => { fetchVotes(); }, [fetchVotes]);

    const handleVote = async (voteType) => {
        if (!isLoggedIn) {
            if (onAuthRequired) onAuthRequired();
            return;
        }
        const oldUserVote = userVote;
        const oldVoteData = { ...voteData };
        try {
            setUserVote(voteType);
            const newVoteData = { ...oldVoteData };
            if (oldUserVote && oldUserVote !== voteType) newVoteData[oldUserVote]--;
            if (oldUserVote !== voteType) newVoteData[voteType]++;
            if (!oldUserVote) newVoteData.total++;
            setVoteData(newVoteData);
            await ApiService.postVote(animeDetails._id, voteType);
        } catch (error) {
            console.error("Failed to cast vote:", error);
            setUserVote(oldUserVote);
            setVoteData(oldVoteData);
        }
    };

    if (loading) return <SkeletonLoader className="h-36 w-full" />;
    
    const voteOptions = [ { type: 'bad', label: 'Boring', emoji: '😩' }, { type: 'good', label: 'Great', emoji: '😃' }, { type: 'excellent', label: 'Amazing', emoji: '🤩' }];

    return (
        <div className="bg-[#18181B] border border-gray-800 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
                <span className="text-xl font-bold text-yellow-400 flex items-center gap-1"><Star className="w-6 h-6 fill-current" />{animeDetails.score || 'N/A'}</span>
                <span className="text-sm text-gray-400">{voteData.total} votes</span>
            </div>
            <p className="text-sm text-gray-400 mb-3">What do you think about this anime?</p>
            <div className="flex justify-between gap-2">
                {voteOptions.map(({ type, label, emoji }) => (
                    <button key={type} onClick={() => handleVote(type)} className={`text-center p-2 rounded-md transition-all duration-200 flex-1 ${userVote === type ? 'bg-[#E50914] scale-105 shadow-lg shadow-red-500/20' : 'bg-gray-800/80 hover:bg-gray-700/80'}`}>
                        <div className="text-2xl mb-1">{emoji}</div>
                        <div className="text-xs font-semibold">{label}</div>
                        <div className="text-xs text-gray-400 mt-1">({voteData[type] || 0})</div>
                    </button>
                ))}
            </div>
        </div>
    );
};

const Sidebar = React.memo(({ animeDetails, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite, onAnimeClick, onAuthRequired }) => {
    const [isExpanded, setIsExpanded] = useState(false);
  
    return (
      <aside className="flex flex-col gap-y-6">
          <div className="order-1 lg:order-2">
            <VotingSection animeDetails={animeDetails} onAuthRequired={onAuthRequired} />
          </div>
          
          <div className="bg-[#18181B] border border-gray-800 rounded-lg p-4 order-2 lg:order-1">
              <h3 className="text-lg font-semibold mb-4 text-white">Related Anime</h3>
              <div className="space-y-2">
                  {animeDetails.relatedByGenre?.length > 0 ? (
                    animeDetails.relatedByGenre.slice(0, 7).map((anime) => (
                      <div key={anime._id} onClick={() => onAnimeClick(anime)} className="flex items-center gap-3 group hover:bg-gray-700/50 p-1.5 rounded-lg transition-colors cursor-pointer">
                        <div className="w-12 h-16 bg-gray-700 rounded flex-shrink-0 relative overflow-hidden">
                          <Image src={anime.image_url} alt={anime.title_english || anime.title} fill style={{objectFit: 'cover'}} sizes="48px" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-medium text-white line-clamp-2 group-hover:text-[#E50914] transition-colors">{anime.title_english || anime.title}</h4>
                          <div className="flex items-center gap-2 text-xs text-gray-400 mt-1">{anime.type && <span>{anime.type}</span>}{anime.episodes && <><span>•</span><span>{anime.episodes} EP</span></>}</div>
                        </div>
                      </div>
                    ))
                  ) : <p className="text-gray-400 text-sm p-2">No related anime found.</p>}
              </div>
          </div>
  
          {/* --- Anime Details Section --- */}
          <div className="bg-[#18181B] border border-gray-800 rounded-lg p-4 text-white order-3">
              <div className="mx-auto h-[463px] w-full flex-shrink-0">
                  <div className="aspect-[2/3] relative rounded-xl overflow-hidden shadow-lg shadow-black/30">
                      <Image src={animeDetails.image_url} alt="Anime Poster" className="object-cover" fill sizes="(max-width: 1024px) 100vw, 240px" priority />
                  </div>
              </div>
              <div className="flex-1 mt-4">
                  <p className="text-sm translate-y-3 text-red-400 font-semibold mb-1 capitalize">{animeDetails.type} • {animeDetails.aired_from_year}</p>
                  <h1 className="text-2xl font-bold mb-3">{animeDetails.title_english || animeDetails.title}</h1>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-4 text-sm text-gray-300">
                      {animeDetails.score && (
                          <div className="flex items-center gap-1.5 font-semibold text-yellow-400">
                          <Star className="w-5 h-5 fill-current" /><span>{animeDetails.score}</span>
                          </div>
                      )}
                      {animeDetails.rating && <span className="bg-gray-700/80 px-2.5 py-1 rounded-full">{animeDetails.rating}</span>}
                      <span className="bg-gray-700/80 px-2.5 py-1 rounded-full">{animeDetails.episodes_list?.length || '?'} EP</span>
                      <span className="bg-gray-700/80 px-2.5 py-1 rounded-full">{animeDetails.duration || '24m'}</span>
                  </div>
                  <p className={`text-sm text-gray-300 transition-all duration-300 ${!isExpanded ? 'line-clamp-3' : ''}`}>
                  {animeDetails.background || animeDetails.synopsis || 'No synopsis available.'}
                  </p>
                  <button onClick={() => setIsExpanded(!isExpanded)} className="text-sm text-blue-400 hover:underline mt-1">{isExpanded ? 'Show less' : 'Show more'}</button>
                  
                  <div className="flex items-center flex-wrap gap-3 mt-6">
                      <button onClick={onToggleWatchlist} className={`flex-1 sm:flex-none px-4 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors border text-sm ${isWatchlisted ? 'bg-red-600/30 text-red-400 border-red-500/50' : 'bg-gray-800/80 hover:bg-gray-700/80 text-white border-gray-600'}`}>
                          <Bookmark className={`w-5 h-5 transition-all ${isWatchlisted ? 'fill-current' : ''}`} /><span>{isWatchlisted ? 'In Watchlist' : 'Add to Watchlist'}</span>
                      </button>
                      <button onClick={onToggleFavorite} className={`p-2.5 rounded-lg font-medium flex items-center gap-2 transition-colors border ${isFavorited ? 'bg-red-600/30 text-red-400 border-red-500/50' : 'bg-gray-800/80 hover:bg-gray-700/80 text-white border-gray-600'}`} aria-label={isFavorited ? "Remove from favorites" : "Add to favorites"}>
                          <Heart className={`w-5 h-5 transition-all ${isFavorited ? 'fill-current' : ''}`} />
                      </button>
                      <button className="bg-gray-800/80 hover:bg-gray-700/80 text-white p-2.5 rounded-lg border border-gray-600"><MoreHorizontal size={20}/></button>
                  </div>
              </div>
          </div>
  
      </aside>
    );
  });
Sidebar.displayName = 'Sidebar';

const CommentInput = ({ onSubmit, placeholder, userProfileImage }) => {
    const [content, setContent] = useState('');
    const [isSpoiler, setIsSpoiler] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (content.trim()) {
            onSubmit(content, isSpoiler);
            setContent('');
            setIsSpoiler(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex items-start gap-3">
            {userProfileImage && <div className="w-10 h-10 rounded-full relative flex-shrink-0 overflow-hidden"><Image src={userProfileImage} alt="Your profile" fill className="object-cover" /></div>}
            <div className="flex-1">
                <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder={placeholder} className="w-full bg-gray-900/50 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#E50914] focus:outline-none transition-colors" rows="2" />
                <div className="flex items-center justify-between mt-2">
                    <ToggleSwitch id={`spoiler-toggle-${Math.random()}`} checked={isSpoiler} onChange={() => setIsSpoiler(!isSpoiler)} label="Spoiler?" />
                    <button type="submit" className="bg-[#E50914] hover:bg-red-700 text-white px-4 py-1.5 rounded-lg text-sm font-semibold flex items-center gap-2 disabled:opacity-50" disabled={!content.trim()}><Send size={14} /> Post</button>
                </div>
            </div>
        </form>
    );
};

const CommentItem = ({ comment, onCommentUpdate, currentUserId, onAuthRequired }) => {
    const [showReply, setShowReply] = useState(false);
    const [isContentSpoiler, setIsContentSpoiler] = useState(comment.isSpoiler);

    const handleLike = async (type, commentId, replyId = null) => {
        if (!currentUserId) {
            if (onAuthRequired) onAuthRequired();
            return;
        }
        try {
            if (type === 'comment') {
                await ApiService.likeComment(commentId);
                const updatedLikes = comment.likes.includes(currentUserId) ? comment.likes.filter(id => id !== currentUserId) : [...comment.likes, currentUserId];
                onCommentUpdate({ ...comment, likes: updatedLikes });
            } else {
                await ApiService.likeReply(commentId, replyId);
                const reply = comment.replies.find(r => r._id === replyId);
                const updatedLikes = reply.likes.includes(currentUserId) ? reply.likes.filter(id => id !== currentUserId) : [...reply.likes, currentUserId];
                const updatedReplies = comment.replies.map(r => r._id === replyId ? { ...r, likes: updatedLikes } : r);
                onCommentUpdate({ ...comment, replies: updatedReplies });
            }
        } catch (error) { console.error('Failed to like:', error); }
    };
    
    const handleReplySubmit = async (content, isSpoiler) => {
        if (!currentUserId) {
            if (onAuthRequired) onAuthRequired();
            return;
        }
        try {
            const data = await ApiService.postReply(comment._id, content, isSpoiler);
            onCommentUpdate(data.comment);
            setShowReply(false);
        } catch (error) { console.error('Failed to post reply:', error); }
    };

    const userTag = comment.userId?.displayTag;

    return (
      <div className="flex items-start space-x-3">
          {comment.userId && comment.userId.username ? (
              <Link href={`/public-profile?username=${comment.userId.username}`}>
                  <div className="w-10 h-10 rounded-full relative flex-shrink-0 overflow-hidden bg-gray-700 cursor-pointer">
                      <Image src={comment.userId.profileImage || `https://placehold.co/100x100/18181B/FFFFFF?text=${comment.userId.username[0].toUpperCase()}`} alt="User profile" fill className="object-cover" />
                  </div>
              </Link>
          ) : (
              <div className="w-10 h-10 rounded-full relative flex-shrink-0 overflow-hidden bg-gray-700">
                  <Image src={comment.userId?.profileImage || `https://placehold.co/100x100/18181B/FFFFFF?text=${comment.userId?.username?.[0]?.toUpperCase() || 'U'}`} alt="User profile" fill className="object-cover" />
              </div>
          )}
          <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1 flex-wrap">
                  {comment.userId && comment.userId.username ? (
                      <Link href={`/public-profile?username=${comment.userId.username}`}>
                          <span className="font-semibold text-sm text-white hover:text-[#E50914] transition-colors cursor-pointer">{comment.userId.username}</span>
                      </Link>
                  ) : (
                      <span className="font-semibold text-sm text-white">{comment.userId?.username || 'Deleted User'}</span>
                  )}
                  {userTag && <span className={`text-xs font-bold px-2 py-0.5 rounded-full text-white ${userTag.color}`}>{userTag.text}</span>}
                  <span className="text-gray-400 text-xs">{timeAgo(comment.createdAt)}</span>
              </div>
              <p className={`text-sm text-gray-300 transition-colors duration-300 ${isContentSpoiler ? 'bg-gray-700 text-transparent hover:bg-transparent hover:text-gray-300 rounded px-1 cursor-pointer' : ''}`} onClick={() => isContentSpoiler && setIsContentSpoiler(false)}>{comment.content}</p>
              <div className="flex items-center space-x-4 mt-2 text-xs text-gray-400"><button onClick={() => setShowReply(!showReply)} className="hover:text-white flex items-center gap-1"><MessageSquare size={14} /> Reply</button><button onClick={() => handleLike('comment', comment._id)} className={`hover:text-white flex items-center gap-1 ${comment.likes.includes(currentUserId) ? 'text-red-500' : ''}`}><ThumbsUp size={14} /> {comment.likes.length}</button></div>
              {showReply && <div className="mt-3"><CommentInput onSubmit={handleReplySubmit} placeholder={`Replying to ${comment.userId?.username}...`} userProfileImage={comment.userId?.profileImage} /></div>}
              {comment.replies?.length > 0 && (
                  <div className="mt-4 space-y-4 pl-4 border-l-2 border-gray-800">
                      {comment.replies.map(reply => {
                          const replyUserTag = reply.userId?.displayTag;
                          return (
                              <div key={reply._id} className="flex items-start space-x-3">
                                  {reply.userId && reply.userId.username ? (
                                      <Link href={`/public-profile?username=${reply.userId.username}`}>
                                          <div className="w-8 h-8 rounded-full relative flex-shrink-0 overflow-hidden bg-gray-700 cursor-pointer">
                                              <Image src={reply.userId.profileImage || `https://placehold.co/100x100/18181B/FFFFFF?text=${reply.userId.username[0].toUpperCase()}`} alt="User profile" fill className="object-cover" />
                                          </div>
                                      </Link>
                                  ) : (
                                      <div className="w-8 h-8 rounded-full relative flex-shrink-0 overflow-hidden bg-gray-700">
                                          <Image src={reply.userId?.profileImage || `https://placehold.co/100x100/18181B/FFFFFF?text=${reply.userId?.username?.[0]?.toUpperCase() || 'U'}`} alt="User profile" fill className="object-cover" />
                                      </div>
                                  )}
                                  <div className="flex-1">
                                      <div className="flex items-center space-x-2 mb-1 flex-wrap">
                                          {reply.userId && reply.userId.username ? (
                                              <Link href={`/public-profile?username=${reply.userId.username}`}>
                                                  <span className="font-semibold text-sm text-white hover:text-[#E50914] transition-colors cursor-pointer">{reply.userId.username}</span>
                                              </Link>
                                          ) : (
                                              <span className="font-semibold text-sm text-white">{reply.userId?.username || 'Deleted User'}</span>
                                          )}
                                          {replyUserTag && <span className={`text-xs font-bold px-2 py-0.5 rounded-full text-white ${replyUserTag.color}`}>{replyUserTag.text}</span>}
                                          <span className="text-gray-400 text-xs">{timeAgo(reply.createdAt)}</span>
                                      </div>
                                      <p className="text-sm text-gray-300">{reply.content}</p>
                                      <div className="flex items-center space-x-4 mt-2 text-xs text-gray-400"><button onClick={() => handleLike('reply', comment._id, reply._id)} className={`hover:text-white flex items-center gap-1 ${reply.likes.includes(currentUserId) ? 'text-red-500' : ''}`}><ThumbsUp size={14} /> {reply.likes.length}</button></div>
                                  </div>
                              </div>
                          );
                      })}
                  </div>
              )}
          </div>
      </div>
    );
};

const CommentsSection = React.memo(({ animeId, episodeNumber, onAuthRequired }) => {
    const [comments, setComments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [sortBy, setSortBy] = useState('newest');
    const [showAllComments, setShowAllComments] = useState(false);
    const { isLoggedIn, user } = useProfileStore();

    const fetchComments = useCallback(async () => {
        if (!animeId || !episodeNumber) return;
        setLoading(true); setError(null);
        try {
            const data = await ApiService.getComments(animeId, episodeNumber);
            setComments(data.comments || []);
        } catch (err) { setError('Failed to load comments.'); console.error(err); } 
        finally { setLoading(false); }
    }, [animeId, episodeNumber]);

    useEffect(() => { fetchComments(); }, [fetchComments]);
    
    const handlePostComment = async (content, isSpoiler) => {
        try {
            const data = await ApiService.postComment(animeId, episodeNumber, content, isSpoiler);
            setComments(prev => [data.comment, ...prev]);
        } catch (err) { console.error("Failed to post comment:", err); }
    };
    
    const handleCommentUpdate = useCallback((updatedComment) => {
        setComments(prevComments => prevComments.map(c => c._id === updatedComment._id ? updatedComment : c));
    }, []);

    const sortedComments = useMemo(() => {
        return [...comments].sort((a, b) => {
            if (sortBy === 'popular') return (b.likes.length + (b.replies?.length || 0)) - (a.likes.length + (a.replies?.length || 0));
            return new Date(b.createdAt) - new Date(a.createdAt);
        });
    }, [comments, sortBy]);

    const visibleComments = useMemo(() => {
        if (showAllComments) {
            return sortedComments;
        }
        return sortedComments.slice(0, 5);
    }, [sortedComments, showAllComments]);

    return (
        <div className="mt-8 bg-[#18181B] border border-gray-800 rounded-lg p-4 md:p-6">
            <div className="flex flex-wrap items-center gap-4 mb-6">
                <h2 className="text-xl font-bold text-white">Comments ({comments.length})</h2>
                <div className="ml-auto flex items-center space-x-2"><select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="bg-gray-800/80 border border-gray-600 rounded-md px-3 py-1.5 text-sm focus:ring-2 focus:ring-[#E50914] focus:outline-none"><option value="newest">Newest</option><option value="popular">Popular</option></select></div>
            </div>
            <div className="mb-8">{isLoggedIn ? <CommentInput onSubmit={handlePostComment} placeholder="Join the discussion..." userProfileImage={user?.profileImage} /> : <div className="text-center p-4 border border-dashed border-gray-700 rounded-lg"><p className="text-gray-400">You must be logged in to comment.</p><button onClick={onAuthRequired} className="mt-2 bg-[#E50914] hover:bg-red-700 text-white px-4 py-1.5 rounded-lg text-sm font-semibold">Login</button></div>}</div>
            {loading && <div className="flex justify-center py-8"><div className="w-8 h-8 animate-spin rounded-full border-2 border-gray-300 border-t-[#E50914]"></div></div>}
            {error && <p className="text-center text-red-400">{error}</p>}
            {!loading && !error && (
              <div className="space-y-6">
                {visibleComments.length > 0 
                    ? visibleComments.map((comment) => (<CommentItem key={comment._id} comment={comment} onCommentUpdate={handleCommentUpdate} currentUserId={user?._id} onAuthRequired={onAuthRequired} />)) 
                    : <p className="text-center text-gray-500 py-8">Be the first to comment!</p>}
              </div>
            )}
            {!loading && !error && sortedComments.length > 5 && !showAllComments && (
                <div className="text-center mt-6">
                    <button 
                        onClick={() => setShowAllComments(true)}
                        className="bg-gray-800/80 hover:bg-gray-700/80 text-white font-medium py-2 px-6 rounded-lg transition-colors"
                    >
                        See More Comments
                    </button>
                </div>
            )}
            {!loading && !error && sortedComments.length > 5 && showAllComments && (
                <div className="text-center mt-6">
                    <button 
                        onClick={() => setShowAllComments(false)}
                        className="bg-gray-800/80 hover:bg-gray-700/80 text-white font-medium py-2 px-6 rounded-lg transition-colors"
                    >
                        Show Less
                    </button>
                </div>
            )}
        </div>
    );
});
CommentsSection.displayName = 'CommentsSection';

const RecommendedSection = React.memo(({ recommendedAnime, watchlist, favorites, onToggleWatchlist, onToggleFavorite, onAnimeClick }) => {
    return (
        <div className="mt-8">
          <h2 className="text-2xl font-bold mb-4 text-white">Recommended for you</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {recommendedAnime.map((anime) => (<AnimeCard key={anime._id} anime={anime} onAnimeClick={onAnimeClick} isWatchlisted={watchlist.has(anime._id)} isFavorited={favorites.has(anime._id)} onToggleWatchlist={onToggleWatchlist} onToggleFavorite={onToggleFavorite} />))}
          </div>
        </div>
    );
});
RecommendedSection.displayName = 'RecommendedSection';

const CharactersSection = React.memo(({ animeId, animeTitle }) => {
    const [characters, setCharacters] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showAllCharacters, setShowAllCharacters] = useState(false);
    const router = useRouter();

    const fetchCharacters = useCallback(async () => {
        if (!animeId) return;
        setLoading(true);
        setError(null);
        try {
            const data = await ApiService.getCharacters(animeId);
            setCharacters(data.characters || []);
        } catch (err) {
            setError('Failed to load characters.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [animeId]);

    useEffect(() => {
        fetchCharacters();
    }, [fetchCharacters]);

    const visibleCharacters = useMemo(() => {
        if (showAllCharacters) {
            return characters;
        }
        return characters.slice(0, 8);
    }, [characters, showAllCharacters]);

    const getRoleColor = (role) => {
        switch (role?.toLowerCase()) {
            case 'main': return 'bg-gradient-to-r from-blue-500/20 to-blue-600/20 border-blue-500/30 text-blue-300';
            case 'supporting': return 'bg-gradient-to-r from-green-500/20 to-green-600/20 border-green-500/30 text-green-300';
            case 'antagonist': return 'bg-gradient-to-r from-red-500/20 to-red-600/20 border-red-500/30 text-red-300';
            case 'protagonist': return 'bg-gradient-to-r from-purple-500/20 to-purple-600/20 border-purple-500/30 text-purple-300';
            default: return 'bg-gradient-to-r from-gray-500/20 to-gray-600/20 border-gray-500/30 text-gray-300';
        }
    };

    if (loading) {
        return (
            <div className="mt-8 bg-gradient-to-br from-[#18181B] to-[#0f0f0f] border border-gray-800/50 rounded-xl p-4 md:p-6 shadow-xl">
                <h2 className="text-xl font-bold text-white mb-4 bg-gradient-to-r from-[#E50914] to-red-600 bg-clip-text text-transparent">Characters</h2>
                <div className="flex justify-center py-8">
                    <div className="w-8 h-8 animate-spin rounded-full border-2 border-gray-300 border-t-[#E50914]"></div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="mt-8 bg-gradient-to-br from-[#18181B] to-[#0f0f0f] border border-gray-800/50 rounded-xl p-4 md:p-6 shadow-xl">
                <h2 className="text-xl font-bold text-white mb-4 bg-gradient-to-r from-[#E50914] to-red-600 bg-clip-text text-transparent">Characters</h2>
                <p className="text-center text-red-400">{error}</p>
            </div>
        );
    }

    if (!characters || characters.length === 0) {
        return (
            <div className="mt-8 bg-gradient-to-br from-[#18181B] to-[#0f0f0f] border border-gray-800/50 rounded-xl p-4 md:p-6 shadow-xl">
                <h2 className="text-xl font-bold text-white mb-4 bg-gradient-to-r from-[#E50914] to-red-600 bg-clip-text text-transparent">Characters</h2>
                <p className="text-center text-gray-400">No character information available for this anime.</p>
            </div>
        );
    }

    const handleCharacterClick = (character) => {
        if (character.voice_actor) {
            router.push(`/voice-artist?name=${encodeURIComponent(character.voice_actor)}&character=${encodeURIComponent(character.name)}&anime=${encodeURIComponent(animeTitle)}`);
        }
    };

    return (
        <div className="mt-8 bg-gradient-to-br from-[#18181B] to-[#0f0f0f] border border-gray-800/50 rounded-xl p-4 md:p-6 shadow-xl">
            <div className="flex flex-wrap items-center gap-4 mb-6">
                <h2 className="text-xl font-bold text-white bg-gradient-to-r from-[#E50914] to-red-600 bg-clip-text text-transparent">Characters ({characters.length})</h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {visibleCharacters.map((character, index) => (
                    <div
                        key={character.name}
                        onClick={() => handleCharacterClick(character)}
                        className="group bg-gradient-to-br from-gray-800/40 to-gray-900/40 backdrop-blur-sm border border-gray-700/30 rounded-2xl p-4 hover:border-[#E50914]/60 transition-all duration-300 hover:shadow-2xl hover:shadow-red-500/20 hover:-translate-y-2 transform cursor-pointer"
                        style={{ animationDelay: `${index * 50}ms` }}
                    >
                        <div className="flex flex-col items-center text-center gap-3">
                            <div className="relative">
                                {character.image_url ? (
                                    <div className="w-24 h-24 rounded-full overflow-hidden border-3 border-gray-600 group-hover:border-[#E50914] transition-all duration-300 shadow-xl group-hover:shadow-red-500/30 ring-2 ring-gray-800 group-hover:ring-[#E50914]/30">
                                        <Image
                                            src={character.image_url}
                                            alt={character.name}
                                            fill
                                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                            onError={(e) => { e.currentTarget.src = 'https://placehold.co/96x96/1a1a1a/666666?text=No+Image'; }}
                                        />
                                    </div>
                                ) : (
                                    <div className="w-24 h-24 bg-gradient-to-br from-gray-700 to-gray-800 rounded-full border-3 border-gray-600 flex items-center justify-center shadow-xl ring-2 ring-gray-800">
                                        <span className="text-gray-400 text-xs font-medium">No Image</span>
                                    </div>
                                )}
                            </div>
                            <div className="w-full space-y-2">
                                <h3 className="font-bold text-white text-sm leading-tight line-clamp-2 group-hover:text-[#E50914] transition-colors duration-300 tracking-wide">{character.name}</h3>
                                {character.role && (
                                    <span className={`inline-block text-xs px-3 py-1.5 rounded-full border font-semibold ${getRoleColor(character.role)} transition-all duration-300 group-hover:scale-105 uppercase tracking-wider`}>
                                        {character.role}
                                    </span>
                                )}
                                {character.voice_actor && (
                                    <div className="text-xs text-gray-400 group-hover:text-[#EP50914] transition-colors duration-300 flex items-center gap-1">
                                        <Users className="w-3 h-3" />
                                        <span className="line-clamp-1">{character.voice_actor}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {characters.length > 8 && !showAllCharacters && (
                <div className="text-center mt-8">
                    <button
                        onClick={() => setShowAllCharacters(true)}
                        className="bg-gradient-to-r from-[#E50914] to-red-600 hover:from-red-600 hover:to-red-700 text-white font-semibold py-3 px-8 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-red-500/30"
                    >
                        Show All Characters ({characters.length})
                    </button>
                </div>
            )}

            {characters.length > 8 && showAllCharacters && (
                <div className="text-center mt-8">
                    <button
                        onClick={() => setShowAllCharacters(false)}
                        className="bg-gradient-to-r from-gray-700 to-gray-800 hover:from-gray-600 hover:to-gray-900 text-white font-semibold py-3 px-8 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg"
                    >
                        Show Less
                    </button>
                </div>
            )}

        </div>
    );
});
CharactersSection.displayName = 'CharactersSection';


// --- Main Page Component ---
const WatchContent = () => {
  const [animeDetails, setAnimeDetails] = useState(null);
  const [recommendedAnime, setRecommendedAnime] = useState([]);
  const [selectedEpisode, setSelectedEpisode] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [autoPlay, setAutoPlay] = useState(false);
  const [autoNext, setAutoNext] = useState(true);
  const [isLightOff, setIsLightOff] = useState(false);
  const [selectedAnimeForMobile, setSelectedAnimeForMobile] = useState(null);
  const [showLoginPopup, setShowLoginPopup] = useState(false);
  
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const animeId = searchParams.get('id');
  
  const { isLoggedIn, watchlist: storeWatchlist, favorites: storeFavorites, toggleWatchlist, toggleFavorites, fetchUserData } = useProfileStore();
  const watchlist = useMemo(() => new Set(storeWatchlist.map(item => item._id)), [storeWatchlist]);
  const favorites = useMemo(() => new Set(storeFavorites.map(item => item._id)), [storeFavorites]);

  useEffect(() => {
    const token = getAuthToken();
    if (token) fetchUserData();
  }, [fetchUserData]);

  const fetchData = useCallback(async () => {
    if (!animeId) {
      setError("No anime ID provided."); setLoading(false); return;
    }
    setLoading(true); setError(null);
    try {
      const [details, recommended] = await Promise.all([
        ApiService.getAnimeDetails(animeId),
        ApiService.getList('popular', 1, 18)
      ]);
      setAnimeDetails(details);
      setRecommendedAnime(recommended);
      const epParam = searchParams.get('ep');
      const initialEpisode = (epParam && details.episodes_list?.find(e => e.episode_number == epParam)) ? parseInt(epParam, 10) : details.episodes_list?.[0]?.episode_number || 1;
      setSelectedEpisode(initialEpisode);
    } catch (err) {
      console.error("Failed to fetch anime data:", err);
      setError("Could not load anime details. Please try again later.");
    } finally {
      setLoading(false);
    }
  }, [animeId, searchParams]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleToggleWatchlist = useCallback(async (animeIdToToggle) => {
    if (!isLoggedIn) {
        setShowLoginPopup(true);
        return;
    }
    await toggleWatchlist(animeIdToToggle);
  }, [isLoggedIn, toggleWatchlist]);

  const handleToggleFavorite = useCallback(async (animeIdToToggle) => {
    if (!isLoggedIn) {
        setShowLoginPopup(true);
        return;
    }
    await toggleFavorites(animeIdToToggle);
  }, [isLoggedIn, toggleFavorites]);

  const handleEpisodeSelect = useCallback((epNumber) => {
    setSelectedEpisode(epNumber);
    const params = new URLSearchParams(searchParams);
    params.set('ep', epNumber);
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }, [router, pathname, searchParams]);
  
  const handleAnimeClick = useCallback((anime) => {
    if (typeof window !== 'undefined') {
        const isMobile = window.innerWidth < 1024;
        if (isMobile && anime?._id) {
          setSelectedAnimeForMobile(anime);
        } else if (anime?._id) {
          router.push(`/watch?id=${anime._id}`);
        }
    }
  }, [router]);

  const handleToggleAutoPlay = useCallback(() => setAutoPlay(prev => !prev), []);
  const handleToggleAutoNext = useCallback(() => setAutoNext(prev => !prev), []);
  const handleToggleLight = useCallback(() => setIsLightOff(prev => !prev), []);

  const { handlePrevEpisode, handleNextEpisode } = useMemo(() => {
    if (!animeDetails?.episodes_list) return { handlePrevEpisode: null, handleNextEpisode: null };
    const episodes = animeDetails.episodes_list;
    const currentIndex = episodes.findIndex(e => e.episode_number === selectedEpisode);
    const prev = currentIndex > 0 ? () => handleEpisodeSelect(episodes[currentIndex - 1].episode_number) : null;
    const next = currentIndex < episodes.length - 1 ? () => handleEpisodeSelect(episodes[currentIndex + 1].episode_number) : null;
    return { handlePrevEpisode: prev, handleNextEpisode: next };
  }, [animeDetails, selectedEpisode, handleEpisodeSelect]);

  useEffect(() => {
    let nextEpisodeTimeout;
    if (autoNext && handleNextEpisode && animeDetails?.duration) {
      const durationMinutes = parseInt(animeDetails.duration, 10);
      if (!isNaN(durationMinutes)) {
        // Trigger next episode slightly before the current one ends
        const durationMilliseconds = (durationMinutes * 60 - 10) * 1000;
        nextEpisodeTimeout = setTimeout(() => handleNextEpisode(), durationMilliseconds);
      }
    }
    return () => { if (nextEpisodeTimeout) clearTimeout(nextEpisodeTimeout); };
  }, [autoNext, handleNextEpisode, animeDetails?.duration, selectedEpisode]);

  if (loading) return (<div className="min-h-screen bg-[#0B0B0B] text-gray-300"><Header /><PageSkeletonLoader /></div>);
  if (error) return (<div className="min-h-screen bg-[#0B0B0B] text-gray-300"><Header /><div className="container mx-auto px-4 py-8"><ErrorComponent message={error} onRetry={fetchData} /></div></div>);
  if (!animeDetails) return (<div className="min-h-screen bg-[#0B0B0B] text-gray-300"><Header /><div className="container mx-auto px-4 py-8"><ErrorComponent message="Anime not found." onRetry={() => router.push('/')} /></div></div>);

  return (
    <>
      <style jsx global>{`
        .line-clamp-1, .line-clamp-2, .line-clamp-3, .line-clamp-4 { display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; }
        .line-clamp-1 { -webkit-line-clamp: 1; } .line-clamp-2 { -webkit-line-clamp: 2; } .line-clamp-3 { -webkit-line-clamp: 3; } .line-clamp-4 { -webkit-line-clamp: 4; }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
        .animate-fade-in { animation: fade-in 0.3s ease-out forwards; }
        @keyframes slide-up-fade { from { opacity: 0; transform: translateY(40px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @media (max-width: 640px) { @keyframes slide-up-fade { from { opacity: 0; transform: translateY(100%); } to { opacity: 1; transform: translateY(0); } } }
        .animate-slide-up-fade { animation: slide-up-fade 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
      {isLightOff && <div className="fixed inset-0 bg-black/80 z-40" onClick={handleToggleLight}></div>}
      <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
        <Header />
        <Breadcrumbs animeDetails={animeDetails} />

        <main className="container mx-auto px-4 py-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-6 gap-y-8">
            <div className="lg:col-span-8 xl:col-span-9">
              <VideoPlayerSection animeDetails={animeDetails} selectedEpisode={selectedEpisode} onEpisodeSelect={handleEpisodeSelect} onPrev={handlePrevEpisode} onNext={handleNextEpisode} autoPlay={autoPlay} onToggleAutoPlay={handleToggleAutoPlay} autoNext={autoNext} onToggleAutoNext={handleToggleAutoNext} onToggleLight={handleToggleLight} isLightOff={isLightOff} />
              <CommentsSection animeId={animeDetails?._id} episodeNumber={selectedEpisode} onAuthRequired={() => setShowLoginPopup(true)} />
              <CharactersSection animeId={animeDetails?._id} animeTitle={animeDetails?.title_english || animeDetails?.title} />
            </div>
            <div className="lg:col-span-4 xl:col-span-3">
               <Sidebar 
                 animeDetails={animeDetails}
                 isWatchlisted={watchlist.has(animeDetails?._id)}
                 isFavorited={favorites.has(animeDetails?._id)}
                 onToggleWatchlist={() => animeDetails?._id && handleToggleWatchlist(animeDetails._id)}
                 onToggleFavorite={() => animeDetails?._id && handleToggleFavorite(animeDetails._id)}
                 onAnimeClick={handleAnimeClick}
                 onAuthRequired={() => setShowLoginPopup(true)}
               />
            </div>
          </div>
          <RecommendedSection 
            recommendedAnime={recommendedAnime} 
            watchlist={watchlist} 
            favorites={favorites} 
            onToggleWatchlist={handleToggleWatchlist} 
            onToggleFavorite={handleToggleFavorite}
            onAnimeClick={handleAnimeClick}
          />
        </main>
      </div>

      {selectedAnimeForMobile && (
        <MobileAnimePopup
            anime={selectedAnimeForMobile}
            onClose={() => setSelectedAnimeForMobile(null)}
            onWatchNow={() => {
                if (selectedAnimeForMobile?._id) { 
                    router.push(`/watch?id=${selectedAnimeForMobile._id}`); 
                }
                setSelectedAnimeForMobile(null);
            }}
            isWatchlisted={watchlist.has(selectedAnimeForMobile._id)}
            isFavorited={favorites.has(selectedAnimeForMobile._id)}
            onToggleWatchlist={handleToggleWatchlist}
            onToggleFavorite={handleToggleFavorite}
        />
      )}

    {showLoginPopup && (
        <LoginPopup
            onClose={() => setShowLoginPopup(false)}
            onLogin={() => {
                router.push('/');
                setShowLoginPopup(false);
            }}
        />
      )}
    </>
  );
};

const AnimeStreamingPage = () => {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
                <Header />
                <PageSkeletonLoader />
            </div>
        }>
            <WatchContent />
        </Suspense>
    );
};

export default AnimeStreamingPage;
