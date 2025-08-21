'use client';
import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  Play, Star, Bookmark, Heart, Share2, AlertCircle, ArrowLeft, Users, Trophy, Film, Calendar, Clock, Tag, Tv, Search,
} from 'lucide-react';

// Import the profile store and getAuthToken
import { useProfileStore, getAuthToken } from '@/lib/profileStore';
import Login from "../login/page";

// Centralized error handling and API service with better security practices.
class AnimeDetailsApiService {
  // Fix: Use the correct API URL from profileStore.js
  static baseUrl = process.env.NEXT_PUBLIC_API_URL || 'https://sakuratv-backend.onrender.com/api';

  static async request(endpoint) {
    const url = `${this.baseUrl}${endpoint}`;
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status} - ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw new Error(`Failed to fetch data from ${url}.`);
    }
  }

  static async getAnimeDetails(id) {
    if (!id) {
      throw new Error('Anime ID is required to fetch details.');
    }
    return this.request(`/anime/${id}`);
  }
}

const Skeleton = ({ className }) => (
  <div className={`animate-pulse rounded-md bg-gray-700/50 ${className}`} />
);


// Enhanced Header Component to show user status
const Header = () => {
    // Get the user's login status from the store
    const { isLoggedIn, user } = useProfileStore();

    return (
        <header className="bg-black/50 backdrop-blur-sm sticky top-0 z-50 border-b border-gray-800">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
                <div className="flex items-center gap-8">
                    <Link href="/" className="text-2xl font-bold text-[#E50914] hover:text-red-400 transition-colors">
                        sakuraTV
                    </Link>
                    <nav className="hidden md:flex items-center gap-6">
                        <Link href="/" className="text-gray-300 hover:text-white transition-colors">Home</Link>
                        <Link href="/anime-list" className="text-gray-300 hover:text-white transition-colors">Browse</Link>
                        <Link href="/my-profile" className="text-gray-300 hover:text-white transition-colors">Profile</Link>
                    </nav>
                </div>
                
                <div className="flex items-center gap-4">
                    <Link href="/community" className="text-gray-400 hover:text-white p-2 rounded-md hover:bg-gray-700/50 transition-colors">
                        community
                    </Link>
                    <Link href="/anime-list" className="text-gray-400 hover:text-white p-2 rounded-md hover:bg-gray-700/50 transition-colors">
                        <Search className="w-5 h-5" />
                    </Link>
                    {/* Conditional rendering for Login/User Status */}
                    {isLoggedIn && user ? (
                        <span className="text-white font-medium">{user.username}</span>
                    ) : (
                        <Login />
                    )}
                </div>
            </div>
        </header>
    );
};

// Loading skeleton for the entire page, used as Suspense fallback
const PageSkeleton = () => (
  <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
    <Header />
    <section className="relative min-h-[50vh] md:min-h-[400px] flex items-end">
      <Skeleton className="absolute inset-0" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 w-full pb-8 pt-24">
        <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-center md:items-end">
          <Skeleton className="w-40 sm:w-48 h-64 sm:h-72 rounded-lg flex-shrink-0" />
          <div className="flex-1 text-center md:text-left space-y-4">
            <Skeleton className="h-12 w-3/4 mx-auto md:mx-0" />
            <Skeleton className="h-6 w-2/3 mx-auto md:mx-0" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <div className="flex gap-3 justify-center md:justify-start">
              <Skeleton className="h-12 w-32" />
              <Skeleton className="h-12 w-12" />
              <Skeleton className="h-12 w-12" />
            </div>
          </div>
        </div>
      </div>
    </section>

    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </div>
    </main>
  </div>
);

// Main Page Component
const AnimeDetailsPage = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const animeId = searchParams.get('id'); // Get ID from URL query parameters

    const [anime, setAnime] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showFullDescription, setShowFullDescription] = useState(false);

    // Use zustand store for watchlist and favorites
    const { watchlist, favorites, toggleWatchlist, toggleFavorites } = useProfileStore();
    const isInWatchlist = watchlist.includes(animeId);
    const isInFavorites = favorites.includes(animeId);

    useEffect(() => {
        const loadAnimeDetails = async () => {
            if (!animeId) {
                setError("No Anime ID provided.");
                setLoading(false);
                return;
            }
            setLoading(true);
            try {
                const animeData = await AnimeDetailsApiService.getAnimeDetails(animeId);
                if (typeof animeData.genre === 'string') {
                    animeData.genre = animeData.genre.split(',').map(g => g.trim());
                } else if (!Array.isArray(animeData.genre)) {
                    animeData.genre = [];
                }
                setAnime(animeData);
            } catch (err) {
                setError('Failed to load anime details. Please try again.');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        loadAnimeDetails();
    }, [animeId]);

    const handleWatchNow = () => {
        if (anime.episodes_list && anime.episodes_list.length > 0) {
            router.push(`/watch?id=${animeId}&episode=${anime.episodes_list[0].episode_number}`);
        } else {
            router.push(`/watch?id=${animeId}&episode=1`);
        }
    };

    if (loading) {
        return <PageSkeleton />;
    }

    if (error || !anime) {
        return (
            <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center p-4">
                <div className="text-center">
                    <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                    <h2 className="text-xl font-bold text-white mb-2">Something went wrong</h2>
                    <p className="text-gray-400 mb-4">{error}</p>
                    <button
                        onClick={() => window.history.back()}
                        className="bg-[#E50914] hover:bg-red-700 text-white px-6 py-2 rounded-lg transition-colors"
                    >
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
            <style jsx global>{`
                .line-clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
            `}</style>

            <Header />

            <section className="relative min-h-[60vh] md:min-h-[500px] flex items-end">
                <div className="absolute inset-0">
                    <Image
                        src={anime.image_url}
                        alt={anime.title}
                        fill
                        style={{objectFit:"cover"}}
                        className="opacity-30"
                        priority
                        onError={(e) => { e.target.src = 'https://placehold.co/1200x500/1a1a1a/666666?text=Featured+Anime'; }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/80 to-transparent" />
                </div>
                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 w-full pb-8 pt-24">
                    <div className="flex flex-col lg:flex-row gap-8 items-center lg:items-end">
                        <div className="w-48 sm:w-56 flex-shrink-0">
                            <Image
                                src={anime.image_url}
                                alt={anime.title}
                                width={224}
                                height={336}
                                className="w-full h-auto object-cover rounded-xl shadow-2xl border border-gray-700"
                                onError={(e) => { e.target.src = 'https://placehold.co/400x600/1a1a1a/666666?text=No+Image'; }}
                            />
                        </div>
                        <div className="flex-1 text-center lg:text-left">
                            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-4 text-white">
                                {anime.title_english || anime.title}
                            </h1>
                            <div className="flex flex-wrap justify-center lg:justify-start items-center gap-x-4 gap-y-2 mb-6 text-gray-300">
                                <div className="flex items-center gap-2">
                                    <Star className="w-5 h-5 text-yellow-400 fill-current" />
                                    <span className="font-semibold">{anime.score || 'N/A'}</span>
                                </div>
                                <span className="text-gray-500">•</span>
                                <span>{anime.aired_from_year || 'N/A'}</span>
                                <span className="text-gray-500">•</span>
                                <span className="capitalize">{anime.type || 'Unknown'}</span>
                                <span className="text-gray-500">•</span>
                                <span>{anime.episodes || '?'} Episodes</span>
                                <span className="text-gray-500">•</span>
                                <span className="capitalize">{anime.status || 'Unknown'}</span>
                            </div>

                            <div className="flex flex-wrap justify-center lg:justify-start gap-2 mb-6">
                                {anime.genre.slice(0, 6).map(g => g && (
                                    <span key={g} className="bg-gray-800/80 backdrop-blur-sm px-3 py-1 rounded-full text-sm border border-gray-700">
                                        {g}
                                    </span>
                                ))}
                            </div>

                            <p className={`text-gray-400 leading-relaxed mb-6 max-w-3xl mx-auto lg:mx-0 ${!showFullDescription ? 'line-clamp-3' : ''}`}>
                                {anime.background || 'No background information available for this anime series.'}
                            </p>

                            {anime.background && anime.background.length > 200 && (
                                <button
                                    onClick={() => setShowFullDescription(!showFullDescription)}
                                    className="text-[#E50914] hover:text-red-400 text-sm mb-6 transition-colors"
                                >
                                    {showFullDescription ? 'Show Less' : 'Read More'}
                                </button>
                            )}

                            <div className="flex flex-wrap justify-center lg:justify-start items-center gap-4">
                                <button
                                    onClick={handleWatchNow}
                                    className="bg-[#E50914] hover:bg-red-700 text-white px-8 py-3 rounded-xl font-semibold flex items-center gap-3 transition-colors text-lg"
                                >
                                    <Play className="w-6 h-6" />
                                    Watch Now
                                </button>
                                <button
                                    onClick={() => toggleWatchlist(animeId)}
                                    className={`p-3 rounded-xl transition-colors border ${
                                        isInWatchlist
                                            ? 'bg-blue-600 hover:bg-blue-700 text-white border-blue-500'
                                            : 'bg-gray-800/80 hover:bg-gray-700 text-white border-gray-600'
                                    }`}
                                    title={isInWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
                                >
                                    <Bookmark className="w-6 h-6" />
                                </button>
                                <button
                                    onClick={() => toggleFavorites(animeId)}
                                    className={`p-3 rounded-xl transition-colors border ${
                                        isInFavorites
                                            ? 'bg-red-600 hover:bg-red-700 text-white border-red-500'
                                            : 'bg-gray-800/80 hover:bg-gray-700 text-white border-gray-600'
                                    }`}
                                    title={isInFavorites ? 'Remove from Favorites' : 'Add to Favorites'}
                                >
                                    <Heart className="w-6 h-6" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-8">
                        {/* Synopsis Section */}
                        <div className="bg-[#18181B] rounded-xl p-6 border border-gray-700/50">
                            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                                <Film className="w-6 h-6 text-[#E50914]" />
                                Synopsis
                            </h2>
                            <p className="text-gray-300 leading-relaxed">
                                {anime.background || 'No detailed synopsis is available for this anime series at the moment.'}
                            </p>
                        </div>

                        {/* Additional Information */}
                        <div className="bg-[#18181B] rounded-xl p-6 border border-gray-700/50">
                            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                                <Tv className="w-6 h-6 text-[#E50914]" />
                                Details
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-4">
                                    <div className="flex justify-between items-center py-2 border-b border-gray-700/30">
                                        <span className="text-gray-400">Japanese Title:</span>
                                        <span className="text-white font-medium text-right">{anime.title_japanese || 'N/A'}</span>
                                    </div>
                                    <div className="flex justify-between items-center py-2 border-b border-gray-700/30">
                                        <span className="text-gray-400">Type:</span>
                                        <span className="text-white font-medium capitalize">{anime.type || 'N/A'}</span>
                                    </div>
                                    <div className="flex justify-between items-center py-2 border-b border-gray-700/30">
                                        <span className="text-gray-400">Episodes:</span>
                                        <span className="text-white font-medium">{anime.episodes || 'Unknown'}</span>
                                    </div>
                                    <div className="flex justify-between items-center py-2 border-b border-gray-700/30">
                                        <span className="text-gray-400">Duration:</span>
                                        <span className="text-white font-medium">{anime.duration || 'N/A'}</span>
                                    </div>
                                    <div className="flex justify-between items-center py-2 border-b border-gray-700/30">
                                        <span className="text-gray-400">Status:</span>
                                        <span className="text-white font-medium capitalize">{anime.status || 'N/A'}</span>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <div className="flex justify-between items-center py-2 border-b border-gray-700/30">
                                        <span className="text-gray-400">Aired:</span>
                                        <span className="text-white font-medium text-right">{anime.aired_string || 'N/A'}</span>
                                    </div>
                                    <div className="flex justify-between items-center py-2 border-b border-gray-700/30">
                                        <span className="text-gray-400">Premiered:</span>
                                        <span className="text-white font-medium">{anime.premiered || 'N/A'}</span>
                                    </div>
                                    <div className="flex justify-between items-center py-2 border-b border-gray-700/30">
                                        <span className="text-gray-400">Source:</span>
                                        <span className="text-white font-medium">{anime.source || 'N/A'}</span>
                                    </div>
                                    <div className="flex justify-between items-center py-2 border-b border-gray-700/30">
                                        <span className="text-gray-400">Studios:</span>
                                        <span className="text-white font-medium text-right">{anime.studio || 'N/A'}</span>
                                    </div>
                                    <div className="flex justify-between items-center py-2 border-b border-gray-700/30">
                                        <span className="text-gray-400">Rating:</span>
                                        <span className="text-white font-medium">{anime.rating || 'N/A'}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Genres Section */}
                        {anime.genre && anime.genre.length > 0 && (
                            <div className="bg-[#18181B] rounded-xl p-6 border border-gray-700/50">
                                <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                                    <Tag className="w-6 h-6 text-[#E50914]" />
                                    Genres
                                </h2>
                                <div className="flex flex-wrap gap-3">
                                    {anime.genre.map(g => g && (
                                        <span key={g} className="bg-gray-800/50 hover:bg-gray-700/50 px-4 py-2 rounded-lg text-sm border border-gray-600 transition-colors cursor-pointer">
                                            {g}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-6">
                        {/* Stats Card */}
                        <div className="bg-[#18181B] rounded-xl p-6 border border-gray-700/50">
                            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                                <Trophy className="w-5 h-5 text-[#E50914]" />
                                Statistics
                            </h3>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div className="bg-gray-900/50 p-4 rounded-lg text-center border border-gray-700/30">
                                    <div className="flex items-center justify-center gap-2 font-bold text-xl text-yellow-400 mb-1">
                                        <Star className="w-5 h-5 fill-current"/>
                                        {anime.score || 'N/A'}
                                    </div>
                                    <div className="text-gray-400 text-xs">Score</div>
                                </div>
                                <div className="bg-gray-900/50 p-4 rounded-lg text-center border border-gray-700/30">
                                    <div className="font-bold text-xl text-white mb-1">#{anime.rank || 'N/A'}</div>
                                    <div className="text-gray-400 text-xs">Rank</div>
                                </div>
                                <div className="bg-gray-900/50 p-4 rounded-lg text-center border border-gray-700/30">
                                    <div className="font-bold text-xl text-white mb-1">#{anime.popularity || 'N/A'}</div>
                                    <div className="text-gray-400 text-xs">Popularity</div>
                                </div>
                                <div className="bg-gray-900/50 p-4 rounded-lg text-center border border-gray-700/30">
                                    <div className="font-bold text-xl text-white mb-1">
                                        {anime.members ? `${Math.floor(anime.members / 1000)}K` : 'N/A'}
                                    </div>
                                    <div className="text-gray-400 text-xs">Members</div>
                                </div>
                            </div>
                        </div>

                        {/* Alternative Titles */}
                        {(anime.title_synonyms || anime.title_japanese) && (
                            <div className="bg-[#18181B] rounded-xl p-6 border border-gray-700/50">
                                <h3 className="text-xl font-bold text-white mb-4">Alternative Titles</h3>
                                <div className="space-y-3 text-sm">
                                    {anime.title_synonyms && (
                                        <div>
                                            <span className="text-gray-400 block mb-1">Synonyms:</span>
                                            <span className="text-white">{anime.title_synonyms}</span>
                                        </div>
                                    )}
                                    {anime.title_japanese && (
                                        <div>
                                            <span className="text-gray-400 block mb-1">Japanese:</span>
                                            <span className="text-white">{anime.title_japanese}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Quick Actions */}
                        <div className="bg-[#18181B] rounded-xl p-6 border border-gray-700/50">
                            <h3 className="text-xl font-bold text-white mb-4">Quick Actions</h3>
                            <div className="space-y-3">
                                <button
                                    onClick={handleWatchNow}
                                    className="w-full bg-[#E50914] hover:bg-red-700 text-white px-4 py-3 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
                                >
                                    <Play className="w-5 h-5" />
                                    Start Watching
                                </button>
                                <button
                                    onClick={() => toggleWatchlist(animeId)}
                                    className={`w-full px-4 py-3 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors border ${
                                        isInWatchlist
                                            ? 'bg-blue-600 hover:bg-blue-700 text-white border-blue-500'
                                            : 'bg-gray-800/80 hover:bg-gray-700 text-white border-gray-600'
                                    }`}
                                >
                                    <Bookmark className="w-5 h-5" />
                                    {isInWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
                                </button>
                                <button
                                    onClick={() => toggleFavorites(animeId)}
                                    className={`w-full px-4 py-3 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors border ${
                                        isInFavorites
                                            ? 'bg-red-600 hover:bg-red-700 text-white border-red-500'
                                            : 'bg-gray-800/80 hover:bg-gray-700 text-white border-gray-600'
                                    }`}
                                >
                                    <Heart className="w-5 h-5" />
                                    {isInFavorites ? 'Remove from Favorites' : 'Add to Favorites'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

const AnimeDetailsPageWithSuspense = () => {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AnimeDetailsPage />
    </Suspense>
  );
};

export default AnimeDetailsPageWithSuspense;
