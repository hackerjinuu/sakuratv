'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import Header from '@/components/Header';
import { Heart, Bookmark, Play, Star, X, RefreshCw } from 'lucide-react';
import { getAuthToken } from '@/lib/profileStore';


// --- API Service (adapted from home page) ---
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
        const response = await fetch(url, config);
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

// --- UI Components (copied from home page for consistency) ---

const Toast = ({ message, type, onDismiss, onRetry }) => {
    useEffect(() => {
        const timer = setTimeout(onDismiss, 5000);
        return () => clearTimeout(timer);
    }, [onDismiss]);

    const baseClasses = "fixed bottom-5 right-5 p-4 rounded-lg shadow-lg text-white z-[150] transition-all duration-300 animate-slide-up-fade flex items-center justify-between gap-4";
    const typeClasses = {
        success: 'bg-green-600',
        error: 'bg-red-600',
        info: 'bg-blue-600',
    };

    return (
        <div className={`${baseClasses} ${typeClasses[type] || typeClasses.info}`} role="alert" aria-live="polite">
            <span>{message}</span>
            {onRetry && type === 'error' && (
                <button onClick={() => { onRetry(); onDismiss(); }} className="p-1 rounded-full hover:bg-white/20 transition-colors">
                    <RefreshCw className="w-4 h-4" />
                </button>
            )}
        </div>
    );
};

const StarIcon = ({ className, filled = true }) => (
    <svg className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 20 20">
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
);

const AnimeHoverPopup = ({ anime: initialAnime, onAnimeClick, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
    const [details, setDetails] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchDetails = async () => {
            if (!initialAnime?._id) return;
            setIsLoading(true);
            try {
                const fullDetails = await ApiService.getAnimeDetails(initialAnime._id);
                const genreString = fullDetails.genres || '';
                const genreArray = genreString.split(',').map(g => g.trim()).filter(Boolean);
                setDetails({ ...initialAnime, ...fullDetails, genre: genreArray });
            } catch (error) {
                console.error("Failed to fetch full anime details:", error);
                setDetails(initialAnime); // Fallback to initial data
            } finally {
                setIsLoading(false);
            }
        };
        fetchDetails();
    }, [initialAnime]);

    const anime = details || initialAnime;
    const synopsis = anime.background || anime.synopsis || 'No synopsis available.';
    
    if (isLoading) {
        return <div className="w-full min-h-60 rounded-xl bg-[#1c1c1f] border border-gray-700 shadow-2xl p-4"><Skeleton className="h-40 w-full" /></div>
    }

    return (
        <div className="w-full min-h-60 rounded-xl bg-[#1c1c1f] border border-gray-700 shadow-2xl p-4 text-white flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div>
                <h3 className="font-bold text-lg line-clamp-2 mb-2">{anime.title_english || anime.title}</h3>
                <div className="flex items-center gap-2 text-xs text-gray-400 mb-3 flex-wrap">
                    {anime.score && (<div className="flex items-center gap-1 text-yellow-400 font-semibold"><Star className="w-3.5 h-3.5 fill-current" /><span>{anime.score}</span></div>)}
                    {anime.score && <span className="text-gray-600">•</span>}
                    <span>{anime.type}</span>
                    <span className="text-gray-600">•</span>
                    <span>{anime.episodes || '?'} Ep</span>
                    {anime.status && <><span className="text-gray-600">•</span><span className="capitalize">{anime.status.replace(/_/g, ' ')}</span></>}
                </div>
                <p className="text-sm text-gray-300 line-clamp-4 mb-4">{synopsis}</p>
                {Array.isArray(anime.genre) && anime.genre.length > 0 && (<div className="flex flex-wrap gap-1.5 mb-4">{anime.genre.slice(0, 3).map(g => (<span key={g} className="text-xs bg-gray-700/50 px-2 py-1 rounded-full">{g}</span>))}</div>)}
            </div>
            <div className="flex items-center gap-2 mt-auto">
                <button onClick={() => onAnimeClick(anime)} className="flex-1 bg-[#E50914] hover:bg-red-700 text-white px-4 py-2 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors text-sm"><Play className="w-4 h-4" />Watch Now</button>
                <button onClick={(e) => { e.stopPropagation(); onToggleWatchlist(anime._id); }} className={`p-2 rounded-lg transition-colors ${isWatchlisted ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`} title={isWatchlisted ? "In Watchlist" : "Add to Watchlist"}><Bookmark className={`w-5 h-5 ${isWatchlisted ? 'fill-current' : ''}`} /></button>
                <button onClick={(e) => { e.stopPropagation(); onToggleFavorite(anime._id); }} className={`p-2 rounded-lg transition-colors ${isFavorited ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`} title={isFavorited ? "Favorited" : "Add to Favorites"}><Heart className={`w-5 h-5 ${isFavorited ? 'fill-current' : ''}`} /></button>
            </div>
        </div>
    );
};

const LazyAnimeHoverPopup = dynamic(() => Promise.resolve(AnimeHoverPopup), {
    loading: () => <div className="w-full min-h-60 rounded-xl bg-[#1c1c1f] border border-gray-700 shadow-2xl p-4"><Skeleton className="h-40 w-full" /></div>,
    ssr: false,
});

const AnimeCard = ({ anime, onAnimeClick, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
    const [imageError, setImageError] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const [popupStyle, setPopupStyle] = useState({});
    const showTimeoutRef = useRef(null);
    const hideTimeoutRef = useRef(null);
    const cardRef = useRef(null);

    const { image_url, title, title_english, type, episodes, score, aired_from_year, genre, status } = anime;

    const handleMouseEnter = () => {
        if (window.innerWidth < 1024) return;
        clearTimeout(hideTimeoutRef.current);
        showTimeoutRef.current = setTimeout(() => {
            if (cardRef.current) {
                const rect = cardRef.current.getBoundingClientRect();
                const popupWidth = 288;
                const popupMargin = 16;
                const spaceRight = window.innerWidth - rect.right;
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
                    <Image src={imageError ? 'https://placehold.co/400x600/1a1a1a/666666?text=No+Image' : image_url} alt={title_english || title} width={400} height={600} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" onError={() => setImageError(true)} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                        <button onClick={(e) => { e.stopPropagation(); onAnimeClick(anime); }} className="bg-[#E50914]/90 backdrop-blur-sm hover:bg-[#E50914] text-white p-4 rounded-full transition-all transform scale-0 group-hover:scale-100"><Play className="w-6 h-6" /></button>
                    </div>
                    {status && <div className="absolute top-3 left-3"><span className={`px-2 py-1 text-xs font-medium rounded-full backdrop-blur-sm ${status.toLowerCase().includes('airing') ? 'bg-green-600/90' : 'bg-gray-600/90'} text-white`}>{status}</span></div>}
                    <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity"><span className="bg-black/80 backdrop-blur-sm text-white px-2 py-1 rounded-full text-xs font-medium">{episodes || '?'} EP</span></div>
                </div>
                <div className="p-4 flex flex-col flex-1">
                    <div className='flex-grow'>
                        <h3 className="font-bold text-white text-lg leading-tight mb-2 line-clamp-2 group-hover:text-[#E50914] transition-colors">{title_english || title}</h3>
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2 text-sm text-gray-400"><span className="px-2 py-1 bg-gray-700/50 rounded text-xs">{type || 'N/A'}</span><span>{aired_from_year || 'N/A'}</span></div>
                            {score && <div className="flex items-center gap-1"><StarIcon className="w-4 h-4 text-yellow-500" /><span className="text-yellow-500 font-semibold text-sm">{score}</span></div>}
                        </div>
                    </div>
                    {Array.isArray(genre) && genre.length > 0 && (<div className="flex flex-wrap gap-1 mb-2">{genre.slice(0, 3).map((g) => (<span key={g} className="px-2 py-1 bg-gray-700/30 text-gray-300 text-xs rounded truncate">{g}</span>))}</div>)}
                </div>
                <div className="absolute inset-0 cursor-pointer" onClick={() => onAnimeClick(anime)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') onAnimeClick(anime); }}/>
            </div>
            <div className={`absolute w-72 z-50 transition-all duration-200 ease-out hidden lg:block ${isHovered ? 'scale-105 opacity-100' : 'scale-100 opacity-0 pointer-events-none'}`} style={popupStyle}>
                {isHovered && <LazyAnimeHoverPopup anime={anime} onAnimeClick={onAnimeClick} isWatchlisted={isWatchlisted} isFavorited={isFavorited} onToggleWatchlist={onToggleWatchlist} onToggleFavorite={onToggleFavorite} />}
            </div>
        </div>
    );
};

const LazyAnimeCard = ({ anime, onAnimeClick, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
    const [isVisible, setIsVisible] = useState(false);
    const placeholderRef = useRef(null);
    useEffect(() => {
        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    obs.unobserve(entry.target);
                }
            });
        }, { rootMargin: '0px 0px 400px 0px' });
        const currentRef = placeholderRef.current;
        if (currentRef) observer.observe(currentRef);
        return () => { if (currentRef) observer.unobserve(currentRef); };
    }, []);

    return isVisible ? (<AnimeCard anime={anime} onAnimeClick={onAnimeClick} isWatchlisted={isWatchlisted} isFavorited={isFavorited} onToggleWatchlist={onToggleWatchlist} onToggleFavorite={onToggleFavorite} />) : (<div ref={placeholderRef}><SkeletonCard /></div>);
};

const MobileAnimePopup = ({ anime: initialAnime, onClose, onWatchNow, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
    const popupRef = useRef(null);
    const [details, setDetails] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useClickOutside(popupRef, onClose);

    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = 'unset'; };
    }, []);
    
    useEffect(() => {
        const fetchDetails = async () => {
            if (!initialAnime?._id) return;
            setIsLoading(true);
            try {
                const fullDetails = await ApiService.getAnimeDetails(initialAnime._id);
                const genreString = fullDetails.genres || '';
                const genreArray = genreString.split(',').map(g => g.trim()).filter(Boolean);
                setDetails({ ...initialAnime, ...fullDetails, genre: genreArray });
            } catch (error) {
                console.error("Failed to fetch full anime details for mobile popup:", error);
                setDetails(initialAnime);
            } finally {
                setIsLoading(false);
            }
        };
        fetchDetails();
    }, [initialAnime]);
    
    const anime = details || initialAnime;
    if (!anime) return null;

    const synopsis = anime.background || anime.synopsis || 'No synopsis available.';
    
    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
            <div ref={popupRef} className="w-full max-w-full sm:max-w-md bg-gradient-to-br from-[#1c1c1f] to-[#121212] border-t-2 sm:border-2 border-[#E50914]/50 rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col animate-slide-up-fade">
                <div className="relative h-48 sm:h-64 rounded-t-2xl overflow-hidden flex-shrink-0">
                    <Image src={anime.image_url || 'https://placehold.co/400x256'} alt={anime.title_english || anime.title} fill className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#18181B] via-[#18181B]/70 to-transparent" />
                    <button onClick={onClose} className="absolute top-4 right-4 bg-black/60 p-2 rounded-full text-white z-10"><X className="w-5 h-5" /></button>
                    <div className="absolute bottom-0 left-0 p-4 w-full"><h3 className="font-bold text-xl sm:text-2xl text-white line-clamp-2">{anime.title_english || anime.title}</h3></div>
                </div>
                <div className="p-4 flex-1 overflow-y-auto">
                    {isLoading ? <Skeleton className="w-full h-24" /> : (
                        <>
                            <div className="flex items-center gap-2 text-sm text-gray-400 mb-4 flex-wrap">
                                {anime.score && <div className="flex items-center gap-1 text-yellow-400 font-semibold"><Star className="w-4 h-4 fill-current" /><span>{anime.score}</span></div>}
                                <span className="bg-gray-700/50 px-2 py-0.5 rounded text-gray-300">{anime.type}</span><span>{anime.episodes || '?'} Ep</span>
                            </div>
                            {Array.isArray(anime.genre) && anime.genre.length > 0 && (<div className="flex flex-wrap gap-2 mb-4">{anime.genre.map(g => (<span key={g} className="text-xs bg-gray-700/50 px-2.5 py-1 rounded-full">{g}</span>))}</div>)}
                            <p className="text-sm sm:text-base text-gray-300 line-clamp-5">{synopsis}</p>
                        </>
                    )}
                </div>
                <div className="flex items-center gap-3 p-4 border-t border-gray-700/50 flex-shrink-0 bg-[#1c1c1f]/50">
                    <button onClick={() => onWatchNow(anime)} className="flex-1 bg-[#E50914] hover:bg-red-700 text-white px-4 py-3 rounded-lg font-semibold flex items-center justify-center gap-2"><Play className="w-5 h-5" />Watch Now</button>
                    <button onClick={() => onToggleWatchlist(anime._id)} className={`p-3 rounded-lg transition-colors ${isWatchlisted ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`}><Bookmark className={`w-5 h-5 ${isWatchlisted ? 'fill-current' : ''}`} /></button>
                    <button onClick={() => onToggleFavorite(anime._id)} className={`p-3 rounded-lg transition-colors ${isFavorited ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`}><Heart className={`w-5 h-5 ${isFavorited ? 'fill-current' : ''}`} /></button>
                </div>
            </div>
        </div>
    );
};

const UserProfileCard = ({ profile }) => {
    const [progressWidth, setProgressWidth] = useState(0);

    useEffect(() => {
        const timer = setTimeout(() => {
            const targetWidth = (profile.currentLevelIndex / (profile.levels.length - 1)) * 100;
            setProgressWidth(targetWidth);
        }, 300);
        return () => clearTimeout(timer);
    }, [profile]);

    return (
        <div className="bg-[#18181B] border border-gray-700/50 p-6 rounded-xl shadow-lg">
            <div className="flex items-center space-x-4">
                <Image src={profile.avatar} alt={profile.name} width={80} height={80} className="w-20 h-20 rounded-full border-2 border-[#E50914]" />
                <div>
                    <h2 className="text-2xl font-bold text-white">{profile.name}</h2>
                    <p className="text-sm text-gray-400">Joined: {profile.joined}</p>
                </div>
            </div>
            <div className="mt-6 flex items-baseline space-x-2">
                <p className="text-3xl font-bold text-white">Power: {profile.power}</p>
                <p className="text-green-400 font-semibold text-sm flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z" clipRule="evenodd" /></svg>
                    {profile.progress}
                </p>
            </div>
            <p className="text-sm text-gray-400 mt-1">Learning History</p>
            <div className="mt-8">
                <div className="relative">
                    <div className="h-1.5 bg-gray-700/50 rounded-full"></div>
                    <div className="absolute top-0 left-0 h-1.5 bg-[#E50914] rounded-full transition-all duration-1000 ease-out" style={{ width: `${progressWidth}%` }}></div>
                    <div className="flex justify-between mt-2 -mx-1">{profile.levels.map((level, index) => (<div key={level.name} className="flex flex-col items-center relative"><div className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-colors duration-500 ${index <= profile.currentLevelIndex ? 'bg-[#E50914] border-red-500/50' : 'bg-gray-700/50 border-gray-600'}`}><div className="text-sm">{level.icon}</div></div></div>))}</div>
                </div>
                <div className="flex justify-between mt-3 text-xs text-gray-400">{profile.levels.map((level) => (<div key={level.name} className="text-center w-1/5"><p className="font-semibold text-gray-300">{level.name}</p><p>{level.value}</p></div>))}</div>
            </div>
        </div>
    );
};

const ActivityItem = ({ activity, user }) => (
    <li className="flex items-start space-x-3 py-4">
        <Image src={user.avatar} alt={user.name} width={32} height={32} className="w-8 h-8 rounded-full mt-1 flex-shrink-0" />
        <div>
            <p className="text-sm text-gray-300"><Link href={`/public-profile?username=${user.name}`} className="font-bold text-white hover:underline cursor-pointer">{user.name}</Link> {activity.text}</p>
            <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
        </div>
    </li>
);

// --- Skeleton Loader Components ---
const Skeleton = ({ className }) => <div className={`animate-pulse rounded-md bg-gray-700/50 ${className}`} />;
const SkeletonCard = () => (<div className="rounded-xl overflow-hidden bg-[#18181B] border border-gray-700/30"><Skeleton className="w-full aspect-[2/3]" /><div className="p-4"><Skeleton className="h-5 w-3/4 mb-3" /><Skeleton className="h-4 w-1/2" /></div></div>);
const ActivitySkeleton = () => (<li className="flex items-start space-x-3 py-4 animate-pulse"><div className="w-8 h-8 rounded-full bg-gray-700/50 mt-1 flex-shrink-0"></div><div className="w-full"><div className="h-4 bg-gray-700/50 rounded w-5/6"></div><div className="h-3 bg-gray-700/50 rounded w-1/4 mt-2"></div></div></li>);
const EmptyState = ({ message, className = '' }) => (<div className={`flex items-center justify-center rounded-xl border-2 border-dashed border-gray-700/50 p-6 text-center text-gray-500 ${className}`}><p className="text-sm">{message}</p></div>);

// --- Main App Component ---

export default function PublicProfilePage() {
    return (
        <React.Suspense fallback={<div className="bg-[#0B0B0B] min-h-screen text-white flex items-center justify-center">Loading Profile...</div>}>
            <App />
        </React.Suspense>
    );
}

function App() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const username = searchParams.get('username');
    const [userProfile, setUserProfile] = useState(null);
    const [watchList, setWatchList] = useState([]);
    const [favoritesList, setFavoritesList] = useState([]);
    const [activities, setActivities] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activityUser, setActivityUser] = useState(null);

    // State for viewer's interactions
    const [viewerWatchlist, setViewerWatchlist] = useState(new Set());
    const [viewerFavorites, setViewerFavorites] = useState(new Set());
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [toast, setToast] = useState(null);
    const [selectedAnimeForMobile, setSelectedAnimeForMobile] = useState(null);

    const showToast = (message, type = 'info', onRetry = null) => {
        setToast({ message, type, key: Date.now(), onRetry });
    };

    // Fetch profile data
    useEffect(() => {
        if (!username) {
            setError("Username is missing from the URL.");
            setIsLoading(false);
            return;
        }
        const fetchData = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const data = await ApiService.getPublicProfile(username);
                setUserProfile(data.userProfile);
                setWatchList(data.watchList);
                setFavoritesList(data.favoritesList);
                setActivities(data.activities);
                setActivityUser(data.user);
            } catch (err) {
                setError(err.message || "Failed to fetch user data.");
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [username]);

    // Fetch viewer's lists for interactive buttons
    useEffect(() => {
        const fetchViewerData = async () => {
            if (getAuthToken()) {
                setIsAuthenticated(true);
                try {
                    const viewerData = await ApiService.getViewerProfileData();
                    setViewerWatchlist(new Set(viewerData.watchlist.map(item => item._id)));
                    setViewerFavorites(new Set(viewerData.favorites.map(item => item._id)));
                } catch (error) {
                    console.error("Could not fetch viewer's lists (token might be expired or invalid):", error);
                }
            }
        };
        fetchViewerData();
    }, []);

    const handleToggleWatchlist = useCallback(async (animeId) => {
        if (!isAuthenticated) { showToast("Please log in to use the watchlist.", "error"); return; }
        const originalList = new Set(viewerWatchlist);
        const newList = new Set(viewerWatchlist);
        const isInList = originalList.has(animeId);
        isInList ? newList.delete(animeId) : newList.add(animeId);
        setViewerWatchlist(newList);
        try {
            if (isInList) {
                await ApiService.removeFromWatchlist(animeId);
                showToast("Removed from watchlist.", "success");
            } else {
                await ApiService.addToWatchlist(animeId);
                showToast("Added to watchlist!", "success");
            }
        } catch (error) {
            showToast("Failed to update watchlist.", "error", () => handleToggleWatchlist(animeId));
            setViewerWatchlist(originalList);
        }
    }, [isAuthenticated, viewerWatchlist]);

    const handleToggleFavorite = useCallback(async (animeId) => {
        if (!isAuthenticated) { showToast("Please log in to add favorites.", "error"); return; }
        const originalList = new Set(viewerFavorites);
        const newList = new Set(viewerFavorites);
        const isInList = originalList.has(animeId);
        isInList ? newList.delete(animeId) : newList.add(animeId);
        setViewerFavorites(newList);
        try {
            if (isInList) {
                await ApiService.removeFromFavorites(animeId);
                showToast("Removed from favorites.", "success");
            } else {
                await ApiService.addToFavorites(animeId);
                showToast("Added to favorites!", "success");
            }
        } catch (error) {
            showToast("Failed to update favorites.", "error", () => handleToggleFavorite(animeId));
            setViewerFavorites(originalList);
        }
    }, [isAuthenticated, viewerFavorites]);

    const handleAnimeClick = useCallback((anime) => {
        const isMobile = window.innerWidth < 1024;
        if (isMobile && anime?._id) {
            setSelectedAnimeForMobile(anime);
        } else if (anime?._id) {
            router.push(`/anime-detail?id=${anime._id}`);
        }
    }, [router]);

    const handleWatchNow = useCallback((anime) => {
        if (anime?._id) {
            router.push(`/anime-detail?id=${anime._id}`);
        }
        setSelectedAnimeForMobile(null);
    }, [router]);

    // This helper function ensures the anime object has the correct structure for the pop-up components.
    // It passes through all the details from the server and creates a 'genre' array from the 'genres' string.
    const adaptAnimeData = (item) => {
        if (!item) return null;
        const genreString = item.genres || '';
        const genreArray = genreString.split(',').map(g => g.trim()).filter(Boolean);

        return {
            ...item,
            _id: item.id || item._id,
            image_url: item.image || item.image_url,
            genre: genreArray,
        };
    };

    return (
        <div className="bg-[#0B0B0B] min-h-screen text-gray-300 font-sans">
            <style jsx global>{`
              .line-clamp-1 { display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
              .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
              .line-clamp-4 { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
              @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
              .animate-fade-in { animation: fade-in 0.3s ease-out forwards; }
              @keyframes slide-up-fade { from { opacity: 0; transform: translateY(40px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
              @media (max-width: 640px) { @keyframes slide-up-fade { from { opacity: 0; transform: translateY(100%); } to { opacity: 1; transform: translateY(0); } } }
              .animate-slide-up-fade { animation: slide-up-fade 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
            `}</style>
            
            {toast && <Toast key={toast.key} message={toast.message} type={toast.type} onDismiss={() => setToast(null)} onRetry={toast.onRetry} />}

            <Header />
            <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {error && (<div className="bg-red-900/50 border border-red-700 text-red-200 p-4 rounded-lg text-center"><p className="font-bold">An Error Occurred</p><p>{error}</p></div>)}
                
                <div className="grid grid-cols-1 lg:grid-cols-3 xl:grid-cols-4 gap-8 mt-8">
                    <div className="lg:col-span-1 space-y-8">
                        {isLoading ? (<div className="bg-[#18181B] p-6 rounded-xl animate-pulse"><Skeleton className="w-20 h-20 rounded-full" /><Skeleton className="h-6 w-32 mt-4" /><Skeleton className="h-4 w-24 mt-2" /><Skeleton className="h-10 w-40 mt-6" /></div>) : userProfile && (<UserProfileCard profile={userProfile} />)}
                        <div className="bg-[#18181B] border border-gray-700/50 p-6 rounded-xl shadow-lg">
                            <h2 className="text-xl font-bold text-white mb-2">Latest Activities</h2>
                            {isLoading ? (<ul className="divide-y divide-gray-700/50">{Array.from({ length: 5 }).map((_, i) => <ActivitySkeleton key={i} />)}</ul>) : activities.length > 0 ? (<ul className="divide-y divide-gray-700/50">{activities.map(activity => <ActivityItem key={activity.id} activity={activity} user={activityUser} />)}</ul>) : (<div className="mt-4"><EmptyState message="No recent activity to show." /></div>)}
                        </div>
                    </div>

                    <div className="lg:col-span-2 xl:col-span-3 space-y-8">
                        <section>
                            <h2 className="text-2xl font-bold text-white mb-4">Watch List</h2>
                            {isLoading ? (<div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-5 gap-6">{Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)}</div>) : watchList.length > 0 ? (<div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-5 gap-6">{watchList.map(item => { const anime = adaptAnimeData(item); if (!anime) return null; return (<LazyAnimeCard key={anime._id} anime={anime} onAnimeClick={handleAnimeClick} isWatchlisted={viewerWatchlist.has(anime._id)} isFavorited={viewerFavorites.has(anime._id)} onToggleWatchlist={handleToggleWatchlist} onToggleFavorite={handleToggleFavorite} />);})}</div>) : (<EmptyState message="This user hasn't added anything to their watch list yet." className="min-h-[200px]" />)}
                        </section>
                        <section>
                            <h2 className="text-2xl font-bold text-white mb-4">Favorites</h2>
                            {isLoading ? (<div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-5 gap-6">{Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)}</div>) : favoritesList.length > 0 ? (<div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-5 gap-6">{favoritesList.map(item => { const anime = adaptAnimeData(item); if (!anime) return null; return (<LazyAnimeCard key={anime._id} anime={anime} onAnimeClick={handleAnimeClick} isWatchlisted={viewerWatchlist.has(anime._id)} isFavorited={viewerFavorites.has(anime._id)} onToggleWatchlist={handleToggleWatchlist} onToggleFavorite={handleToggleFavorite} />);})}</div>) : (<EmptyState message="No favorite anime added yet." className="min-h-[200px]" />)}
                        </section>
                    </div>
                </div>
            </main>

            {selectedAnimeForMobile && (
                <MobileAnimePopup
                    anime={selectedAnimeForMobile}
                    onClose={() => setSelectedAnimeForMobile(null)}
                    onWatchNow={handleWatchNow}
                    isWatchlisted={viewerWatchlist.has(selectedAnimeForMobile._id)}
                    isFavorited={viewerFavorites.has(selectedAnimeForMobile._id)}
                    onToggleWatchlist={handleToggleWatchlist}
                    onToggleFavorite={handleToggleFavorite}
                />
            )}
        </div>
    );
}
