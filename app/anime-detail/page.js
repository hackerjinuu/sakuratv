'use client';
import React, { useState, useEffect, Suspense, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
Play, Star, Bookmark, Heart, AlertCircle, Users, Trophy, Film, Tv, Search, Tag, Menu, X
} from 'lucide-react';
import { useProfileStore } from '@/lib/profileStore';
import Login from "../login/page";

// --- API Service ---
class AnimeDetailsApiService {
static baseUrl = process.env.NEXT_PUBLIC_API_URL || 'https://sakuratv-backend.onrender.com/api';

static async request(endpoint) {
    const url = `${this.baseUrl}${endpoint}`;
    try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return await response.json();
    } catch (error) {
    console.error('API request failed:', error);
    throw new Error(`Failed to fetch data from ${url}.`);
    }
}

static getAnimeDetails(id) {
    if (!id) throw new Error('Anime ID is required.');
    return this.request(`/anime/${id}`);
}

static async searchAnime(query, filters = {}) {
    const params = new URLSearchParams({
    q: query || '',
    page: filters.page || 1,
    limit: filters.limit || 20
    });
    const data = await this.request(`/anime/search?${params.toString()}`);
    return data.results || data || [];
}
}

// --- Custom Hooks ---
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


// --- UI Components ---

const Skeleton = ({ className }) => (
<div className={`animate-pulse rounded-md bg-gray-700/50 ${className}`} />
);

const StarIcon = ({ className, filled = true }) => (
    <svg className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 20 20">
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
);

// Enhanced Search Component with dropdown results
const HeaderSearchBar = ({ onResultClick }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const [showResults, setShowResults] = useState(false);
    const searchRef = useRef(null);
    const router = useRouter();
    
    const debouncedSearchTerm = useDebounce(searchTerm, 300);

    useClickOutside(searchRef, () => setShowResults(false));

    const performSearch = useCallback(async (query) => {
    if (!query.trim()) {
        setSearchResults([]);
        setShowResults(false);
        return;
    }

    setIsSearching(true);
    try {
        const results = await AnimeDetailsApiService.searchAnime(query, { limit: 6 });
        setSearchResults(results || []);
        setShowResults(true);
    } catch (error) {
        console.error('Search failed:', error);
        setSearchResults([]);
    } finally {
        setIsSearching(false);
    }
    }, []);

    useEffect(() => {
    performSearch(debouncedSearchTerm);
    }, [debouncedSearchTerm, performSearch]);

    const handleInputChange = (e) => {
    setSearchTerm(e.target.value);
    };

    const handleResultClick = (anime) => {
    setSearchTerm('');
    setShowResults(false);
    onResultClick(anime);
    };

    const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
        setShowResults(false);
        router.push(`/Search?search=${encodeURIComponent(searchTerm.trim())}`);
    }
    };

    const handleViewAllResults = () => {
    if (searchTerm.trim()) {
        setShowResults(false);
        router.push(`/Search?search=${encodeURIComponent(searchTerm.trim())}`);
    }
    };

    return (
    <div className="relative flex-1 max-w-md mx-4" ref={searchRef}>
        <form onSubmit={handleSearchSubmit} className="relative">
        <input
            type="text"
            placeholder="Search anime..."
            value={searchTerm}
            onChange={handleInputChange}
            className="w-full px-4 py-2 pl-10 pr-4 bg-gray-800/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#E50914] focus:border-transparent transition-all"
        />
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
        {isSearching && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <div className="w-4 h-4 animate-spin rounded-full border-2 border-gray-400 border-t-[#E50914]"></div>
            </div>
        )}
        </form>

        {showResults && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#18181B] border border-gray-700 rounded-lg shadow-xl z-50 max-h-96 overflow-hidden">
            {searchResults.length > 0 ? (
            <>
                <div className="max-h-80 overflow-y-auto">
                {searchResults.map((anime) => (
                    <div
                    key={anime._id}
                    onClick={() => handleResultClick(anime)}
                    className="flex items-center gap-3 p-3 hover:bg-gray-700/50 cursor-pointer transition-colors border-b border-gray-700/50 last:border-b-0"
                    >
                    <div className="w-12 h-16 flex-shrink-0 rounded overflow-hidden bg-gray-700">
                        <Image
                        src={anime.image_url || 'https://placehold.co/48x64/1a1a1a/666666?text=?'}
                        alt={anime.title_english || anime.title}
                        width={48}
                        height={64}
                        className="w-full h-full object-cover"
                        onError={(e) => { e.target.src = 'https://placehold.co/48x64/1a1a1a/666666?text=?'; }}
                        />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h4 className="text-white font-medium line-clamp-1 mb-1">
                        {anime.title_english || anime.title}
                        </h4>
                        <div className="flex items-center gap-2 text-xs text-gray-400">
                        <span>{anime.type}</span>
                        <span>•</span>
                        <span>{anime.aired_from_year}</span>
                        {anime.score && (
                            <>
                            <span>•</span>
                            <div className="flex items-center gap-1">
                                <StarIcon className="w-3 h-3 text-yellow-500" />
                                <span className="text-yellow-500">{anime.score}</span>
                            </div>
                            </>
                        )}
                        </div>
                    </div>
                    </div>
                ))}
                </div>
                
                {searchResults.length >= 6 && (
                <button
                    onClick={handleViewAllResults}
                    className="w-full p-3 bg-[#E50914] hover:bg-red-700 text-white font-medium transition-colors"
                >
                    View All Results
                </button>
                )}
            </>
            ) : searchTerm && !isSearching ? (
            <div className="p-4 text-center text-gray-400">
                <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No anime found for &quot;{searchTerm}&quot;</p>
            </div>
            ) : null}
        </div>
        )}
    </div>
    );
};

// Enhanced Header Component with integrated search
const Header = ({ onAnimeClick }) => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    return (
    <header className="bg-black/50 backdrop-blur-sm sticky top-0 z-50 border-b border-gray-800">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/" className="text-2xl font-bold text-[#E50914] hover:text-red-400 transition-colors flex-shrink-0">
            sakuraTV
            </Link>

            {/* Desktop Navigation & Search */}
            <div className="hidden md:flex items-center gap-6 flex-1">
            <nav className="flex items-center gap-6">
                <Link href="/" className="text-[#E50914] hover:text-white transition-colors">Home</Link>
                <Link href="/Search" className="text-[#E50914] font-medium">Browse</Link>
                <Link href="/my-profile" className="text-gray-300 hover:text-white transition-colors">Profile</Link>
            </nav>
            
            <HeaderSearchBar onResultClick={onAnimeClick} />
            </div>

            {/* Right side actions */}
            <div className="flex items-center gap-4">
            <Link href="/Search" className="md:hidden text-gray-400 hover:text-white p-2 rounded-md hover:bg-gray-700/50 transition-colors">
                <Search className="w-5 h-5" />
            </Link>
            
            <Link href="/community" className="hidden sm:block text-gray-400 hover:text-white text-sm transition-colors">
                community
            </Link>
            
            <Login />

            <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="md:hidden p-2 text-gray-400 hover:text-white transition-colors"
                aria-label="Toggle mobile menu"
            >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
            <div className="md:hidden border-t border-gray-700 py-4">
            <div className="space-y-4">
                <HeaderSearchBar onResultClick={onAnimeClick} />
                
                <nav className="flex flex-col space-y-3">
                <Link href="/" className="text-gray-300 hover:text-white transition-colors" onClick={() => setIsMobileMenuOpen(false)}>
                    Home
                </Link>
                <Link href="/Search" className="text-[#E50914] font-medium" onClick={() => setIsMobileMenuOpen(false)}>
                    Browse
                </Link>
                <Link href="/my-profile" className="text-gray-300 hover:text-white transition-colors" onClick={() => setIsMobileMenuOpen(false)}>
                    Profile
                </Link>
                <Link href="/community" className="text-gray-300 hover:text-white transition-colors" onClick={() => setIsMobileMenuOpen(false)}>
                    Community
                </Link>
                </nav>
            </div>
            </div>
        )}
        </div>
    </header>
    );
};


const PageSkeleton = () => (
    <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
        <Header onAnimeClick={() => {}}/>
        <section className="relative min-h-[50vh] md:min-h-[400px] flex items-end p-4">
            <Skeleton className="absolute inset-0" />
            <div className="relative container mx-auto w-full pb-8 pt-24">
                <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-center md:items-end">
                    <Skeleton className="w-36 h-56 sm:w-48 sm:h-72 rounded-lg flex-shrink-0" />
                    <div className="flex-1 text-center md:text-left space-y-4 w-full">
                        <Skeleton className="h-10 w-3/4 mx-auto md:mx-0" />
                        <Skeleton className="h-6 w-2/3 mx-auto md:mx-0" />
                        <Skeleton className="h-4 w-full" />
                        <div className="flex gap-3 justify-center md:justify-start">
                            <Skeleton className="h-12 w-32" />
                            <Skeleton className="h-12 w-12" />
                        </div>
                    </div>
                </div>
            </div>
        </section>
        <main className="container mx-auto p-4 py-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6"><Skeleton className="h-64 w-full rounded-xl" /></div>
                <div className="space-y-6"><Skeleton className="h-64 w-full rounded-xl" /></div>
            </div>
        </main>
    </div>
);

const InfoCard = ({ title, icon, children }) => (
    <div className="bg-[#18181B] rounded-xl p-4 sm:p-6 border border-gray-700/50">
        <h2 className="text-xl sm:text-2xl font-bold text-white mb-4 flex items-center gap-3">
            {icon} {title}
        </h2>
        {children}
    </div>
);

const DetailItem = ({ label, value }) => (
    <div className="flex justify-between items-start py-2 border-b border-gray-700/30">
        <span className="text-gray-400 text-sm">{label}</span>
        <span className="text-white font-medium text-sm text-right">{value || 'N/A'}</span>
    </div>
);

// --- Main Page Component ---
const AnimeDetailsPage = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const animeId = searchParams.get('id');

    const [anime, setAnime] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showFullDescription, setShowFullDescription] = useState(false);

    const { watchlist, favorites, toggleWatchlist, toggleFavorites } = useProfileStore();
    const isInWatchlist = watchlist.some(a => a._id === animeId);
    const isInFavorites = favorites.some(a => a._id === animeId);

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
                animeData.genre = Array.isArray(animeData.genre) ? animeData.genre : (animeData.genre?.split(',').map(g => g.trim()) || []);
                setAnime(animeData);
            } catch (err) {
                setError('Failed to load anime details. Please try again.');
            } finally {
                setLoading(false);
            }
        };
        loadAnimeDetails();
    }, [animeId]);

    const handleWatchNow = () => {
        const firstEpisode = anime.episodes_list?.[0]?.episode_number || 1;
        router.push(`/watch?id=${animeId}&episode=${firstEpisode}`);
    };

    const handleAnimeClick = (anime) => {
        if (anime?._id) {
        router.push(`/anime-detail?id=${anime._id}`);
        }
    };

    if (loading) return <PageSkeleton />;

    if (error || !anime) {
        return (
            <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center p-4">
                <div className="text-center">
                    <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                    <h2 className="text-xl font-bold text-white mb-2">Something went wrong</h2>
                    <p className="text-gray-400 mb-4">{error}</p>
                    <button onClick={() => router.back()} className="bg-[#E50914] hover:bg-red-700 text-white px-6 py-2 rounded-lg">
                        Go Back
                    </button>
                </div>
            </div>
        );
    }
    
    const description = anime.background || 'No background information available.';

    return (
        <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
            <style jsx global>{`.line-clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }`}</style>
            <Header onAnimeClick={handleAnimeClick}/>

            {/* Hero Section */}
            <section className="relative min-h-[70vh] md:min-h-[500px] flex items-end">
                <div className="absolute inset-0">
                    <Image src={anime.image_url} alt={anime.title} fill style={{ objectFit: "cover" }} className="opacity-30" priority />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/80 to-transparent" />
                </div>
                <div className="relative container mx-auto px-4 w-full pb-8 pt-24">
                    <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-center lg:items-end">
                        <div className="w-40 sm:w-56 flex-shrink-0">
                            <Image src={anime.image_url} alt={anime.title} width={224} height={336} className="w-full h-auto object-cover rounded-xl shadow-2xl border border-gray-700" />
                        </div>
                        <div className="flex-1 text-center lg:text-left">
                            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-3 text-white">
                                {anime.title_english || anime.title}
                            </h1>
                            <div className="flex flex-wrap justify-center lg:justify-start items-center gap-x-3 gap-y-2 mb-4 text-gray-300 text-sm">
                                <div className="flex items-center gap-1.5"><Star className="w-4 h-4 text-yellow-400 fill-current" /><span className="font-semibold">{anime.score || 'N/A'}</span></div>
                                <span className="text-gray-500">•</span><span>{anime.aired_from_year || 'N/A'}</span>
                                <span className="text-gray-500">•</span><span className="capitalize">{anime.type || 'TV'}</span>
                                <span className="text-gray-500">•</span><span>{anime.episodes || '?'} Ep</span>
                            </div>
                            <p className={`text-gray-400 text-sm leading-relaxed mb-4 max-w-3xl mx-auto lg:mx-0 ${!showFullDescription ? 'line-clamp-3' : ''}`}>
                                {description}
                            </p>
                            {description.length > 200 && (
                                <button onClick={() => setShowFullDescription(!showFullDescription)} className="text-[#E50914] hover:text-red-400 text-sm mb-5 transition-colors">
                                    {showFullDescription ? 'Show Less' : 'Read More'}
                                </button>
                            )}
                            <div className="flex flex-wrap justify-center lg:justify-start items-center gap-3">
                                <button onClick={handleWatchNow} className="bg-[#E50914] hover:bg-red-700 text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2 transition-colors text-base">
                                    <Play className="w-5 h-5" />Watch Now
                                </button>
                                <button onClick={() => toggleWatchlist(animeId)} className={`p-3 rounded-xl transition-colors border ${isInWatchlist ? 'bg-blue-600/80 border-blue-500' : 'bg-gray-800/80 border-gray-600'}`} title={isInWatchlist ? 'In Watchlist' : 'Add to Watchlist'}>
                                    <Bookmark className="w-5 h-5" />
                                </button>
                                <button onClick={() => toggleFavorites(animeId)} className={`p-3 rounded-xl transition-colors border ${isInFavorites ? 'bg-red-600/80 border-red-500' : 'bg-gray-800/80 border-gray-600'}`} title={isInFavorites ? 'In Favorites' : 'Add to Favorites'}>
                                    <Heart className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Main Content */}
            <main className="container mx-auto px-4 py-8 sm:py-12">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-8">
                        <InfoCard title="Synopsis" icon={<Film className="w-6 h-6 text-[#E50914]" />}>
                            <p className="text-gray-300 leading-relaxed text-sm sm:text-base">{anime.background || 'No synopsis available.'}</p>
                        </InfoCard>
                        <InfoCard title="Details" icon={<Tv className="w-6 h-6 text-[#E50914]" />}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
                                <DetailItem label="Japanese Title" value={anime.title_japanese} />
                                <DetailItem label="Aired" value={anime.aired_string} />
                                <DetailItem label="Type" value={anime.type} />
                                <DetailItem label="Premiered" value={anime.premiered} />
                                <DetailItem label="Episodes" value={anime.episodes} />
                                <DetailItem label="Source" value={anime.source} />
                                <DetailItem label="Duration" value={anime.duration} />
                                <DetailItem label="Studios" value={anime.studio} />
                                <DetailItem label="Status" value={anime.status} />
                                <DetailItem label="Rating" value={anime.rating} />
                            </div>
                        </InfoCard>
                        {anime.genre.length > 0 && (
                            <InfoCard title="Genres" icon={<Tag className="w-6 h-6 text-[#E50914]" />}>
                                <div className="flex flex-wrap gap-2">
                                    {anime.genre.map(g => g && <span key={g} className="bg-gray-800/50 px-3 py-1.5 rounded-full text-sm border border-gray-600">{g}</span>)}
                                </div>
                            </InfoCard>
                        )}
                    </div>

                    <div className="space-y-6">
                        <InfoCard title="Statistics" icon={<Trophy className="w-5 h-5 text-[#E50914]" />}>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div className="bg-gray-900/50 p-3 rounded-lg text-center border border-gray-700/30">
                                    <div className="flex items-center justify-center gap-1 font-bold text-lg text-yellow-400 mb-1"><Star className="w-4 h-4 fill-current"/>{anime.score || 'N/A'}</div>
                                    <div className="text-gray-400 text-xs">Score</div>
                                </div>
                                <div className="bg-gray-900/50 p-3 rounded-lg text-center border border-gray-700/30">
                                    <div className="font-bold text-lg text-white mb-1">#{anime.rank || 'N/A'}</div>
                                    <div className="text-gray-400 text-xs">Rank</div>
                                </div>
                                <div className="bg-gray-900/50 p-3 rounded-lg text-center border border-gray-700/30">
                                    <div className="font-bold text-lg text-white mb-1">#{anime.popularity || 'N/A'}</div>
                                    <div className="text-gray-400 text-xs">Popularity</div>
                                </div>
                                <div className="bg-gray-900/50 p-3 rounded-lg text-center border border-gray-700/30">
                                    <div className="font-bold text-lg text-white mb-1">{anime.members ? `${(anime.members / 1000).toFixed(1)}K` : 'N/A'}</div>
                                    <div className="text-gray-400 text-xs">Members</div>
                                </div>
                            </div>
                        </InfoCard>
                    </div>
                </div>
            </main>
        </div>
    );
};

const AnimeDetailsPageWithSuspense = () => (
    <Suspense fallback={<PageSkeleton />}>
        <AnimeDetailsPage />
    </Suspense>
);

export default AnimeDetailsPageWithSuspense;
