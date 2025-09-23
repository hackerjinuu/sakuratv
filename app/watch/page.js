'use client';

import React, { 
    useState, 
    useEffect, 
    useCallback, 
    memo, 
    Suspense, 
    createContext, 
    useContext, 
    useMemo,
    useRef
} from 'react';
import Link from 'next/link';
import Image from 'next/image';

import { 
  ChevronLeft, ChevronRight, Star, ThumbsUp, MoreHorizontal, Plus, Search,
  Expand, Sun, Tv, Share2, AlertCircle, Loader2, Heart, Check, X, Menu, Play, Settings, User
} from 'lucide-react';
import Header from '../components/Header'; // Import the shared Header

// --- CONFIGURATION ---

const CONFIG = {
    API_BASE_URL: process.env.NEXT_PUBLIC_API_URL || 'https://sakuratv-backend.onrender.com/api',
    DEBOUNCE_DELAY: 300,
    PLACEHOLDER_IMAGE_COLOR: '3F3F46', // zinc-700
    PRIMARY_COLOR: '#E50914',
    WATCH_STATUSES: ['Watching', 'On-Hold', 'Plan to Watch', 'Dropped', 'Completed'],
    ANIME_SERVERS: ['Doodstream', 'Streamtape', 'Abyss'],
};

// --- GLOBAL STYLES ---

const GlobalStyles = memo(() => (
    <style jsx global>{`
        :root {
            --primary-color: ${CONFIG.PRIMARY_COLOR};
            --bg-color: #09090B; /* zinc-950 */
            --card-bg-color: #18181B; /* zinc-900 */
            --border-color: #27272A; /* zinc-800 */
            --text-primary: #F4F4F5; /* zinc-100 */
            --text-secondary: #A1A1AA; /* zinc-400 */
        }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: var(--card-bg-color); }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #52525B; border-radius: 3px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #71717A; }
        
        @keyframes toast-in {
            from { opacity: 0; transform: translateY(-20px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .toast-animate-in {
            animation: toast-in 300ms ease-out forwards;
        }

        @keyframes fade-in {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        .animate-fade-in {
            animation: fade-in 400ms ease-out forwards;
        }

        @keyframes slide-up-fade-in {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-up-fade-in {
            animation: slide-up-fade-in 400ms ease-out forwards;
        }

        /* Added for smoother mobile menu transition */
        .mobile-menu {
            transition: max-height 0.3s ease-in-out, opacity 0.3s ease-in-out;
            max-height: 0;
            opacity: 0;
            overflow: hidden;
        }
        .mobile-menu-open {
            max-height: 250px; /* Adjust as needed */
            opacity: 1;
        }
    `}</style>
));
GlobalStyles.displayName = "GlobalStyles";

// --- CORE SERVICES & CONTEXTS ---

/**
 * Centralized API service for handling all network requests.
 */
const apiService = {
  request: async (endpoint, options = {}, token) => {
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
        const response = await fetch(`${CONFIG.API_BASE_URL}${endpoint}`, { ...options, headers });
        const isJson = response.headers.get('content-type')?.includes('application/json');
        const data = isJson ? await response.json() : await response.text();

        if (!response.ok) {
            const error = (isJson && data.message) || data || `HTTP error! status: ${response.status}`;
            throw new Error(error);
        }
        return data.results || data;
    } catch (error) {
        console.error(`API Error on ${endpoint}:`, error.message);
        throw error;
    }
  },
   searchAnime: async (query, filters = {}, token) => {
        const params = new URLSearchParams({ q: query || '', ...filters });
        // The request method already prepends the base URL, so we just pass the endpoint.
        const searchEndpoint = `/anime/search?${params.toString()}`;
        return apiService.request(searchEndpoint, {}, token);
    }
};

// Notification Context for showing global alerts
const NotificationContext = createContext(null);
const NotificationProvider = ({ children }) => {
    const [notifications, setNotifications] = useState([]);

    const addNotification = useCallback((message, type = 'info', duration = 3000) => {
        const id = Date.now() + Math.random();
        setNotifications(prev => [...prev, { id, message, type }]);
        setTimeout(() => {
            setNotifications(prev => prev.filter(n => n.id !== id));
        }, duration);
    }, []);

    const value = useMemo(() => ({ addNotification }), [addNotification]);

    const ICONS = {
        error: <AlertCircle className="w-5 h-5 text-red-500" />,
        success: <Check className="w-5 h-5 text-green-500" />,
        info: <AlertCircle className="w-5 h-5 text-blue-500" />,
    };

    return (
        <NotificationContext.Provider value={value}>
            {children}
            <div className="fixed top-4 right-4 z-[200] space-y-2 w-full max-w-xs sm:max-w-sm">
                {notifications.map(note => (
                    <div key={note.id} className="toast-animate-in bg-zinc-800 border border-zinc-700 text-white text-sm rounded-lg shadow-2xl p-3 flex items-center gap-3">
                        {ICONS[note.type]}
                        <span>{note.message}</span>
                    </div>
                ))}
            </div>
        </NotificationContext.Provider>
    );
};
const useNotifier = () => useContext(NotificationContext);

// Authentication Context
const AuthContext = createContext({
    isLoggedIn: false,
    user: null,
    token: null,
    isLoading: true
});
const AuthProvider = ({ children }) => {
    const [auth, setAuth] = useState({ isLoggedIn: false, user: null, token: null, isLoading: true });

    useEffect(() => {
        try {
            const storedProfile = localStorage.getItem('profile-storage');
            if (storedProfile) {
                const { state } = JSON.parse(storedProfile);
                if (state.isLoggedIn && state.user && state.token) {
                    setAuth({ ...state, isLoading: false });
                    return;
                }
            }
        } catch (error) {
            console.error("Failed to parse auth data from localStorage", error);
        }
        setAuth(prev => ({ ...prev, isLoading: false }));
    }, []);
    
    const value = useMemo(() => auth, [auth]);
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
const useAuth = () => useContext(AuthContext);

// Settings Context for user preferences
const SettingsContext = createContext(null);
const SettingsProvider = ({ children }) => {
    const [settings, setSettings] = useState(() => {
        try {
            const storedSettings = localStorage.getItem('sakura-tv-settings');
            return storedSettings ? JSON.parse(storedSettings) : {
                autoPlay: true,
                autoNext: true,
                autoSkip: false,
                showEpisodeInfo: false,
            };
        } catch (e) {
            console.error("Failed to parse settings from localStorage", e);
            return { autoPlay: true, autoNext: true, autoSkip: false, showEpisodeInfo: false };
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem('sakura-tv-settings', JSON.stringify(settings));
        } catch(e) {
            console.error("Failed to save settings to localStorage", e);
        }
    }, [settings]);

    const updateSetting = useCallback((key, value) => {
        setSettings(prev => ({ ...prev, [key]: value }));
    }, []);

    const value = useMemo(() => ({ settings, updateSetting }), [settings, updateSetting]);

    return (
        <SettingsContext.Provider value={value}>
            {children}
        </SettingsContext.Provider>
    );
};
const useSettings = () => useContext(SettingsContext);

// --- CUSTOM HOOKS ---

const useUrlParams = () => {
    const [params, setParams] = useState(null);
    useEffect(() => {
        setParams(new URLSearchParams(window.location.search));
    }, []);
    return params;
};

const useDebounce = (value, delay) => {
    const [debouncedValue, setDebouncedValue] = useState(value);
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);
        return () => clearTimeout(handler);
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

const useUserLists = (animeId) => {
    const { isLoggedIn, token } = useAuth();
    const notifier = useNotifier();
    const [lists, setLists] = useState({ watchlist: [], favorites: [] });
    const [watchStatus, setWatchStatus] = useState('Add to List');
    const [isLoading, setIsLoading] = useState(true);

    const fetchLists = useCallback(async () => {
        if (!isLoggedIn) {
            setIsLoading(false);
            return;
        }
        try {
            setIsLoading(true);
            const data = await apiService.request('/user/full-profile', {}, token);
            if (data.success) {
                setLists({
                    watchlist: data.watchlist.map(item => item.animeId?._id || item.animeId),
                    favorites: data.favorites.map(item => item._id),
                });
                const currentAnimeInList = data.watchlist.find(item => (item.animeId?._id || item.animeId) === animeId);
                setWatchStatus(currentAnimeInList?.status || 'Add to List');
            }
        } catch (error) {
            notifier.addNotification("Failed to fetch user lists.", 'error');
        } finally {
            setIsLoading(false);
        }
    }, [isLoggedIn, token, notifier, animeId]);

    useEffect(() => {
        fetchLists();
    }, [fetchLists]);
    
    const isWatchlisted = useMemo(() => lists.watchlist.includes(animeId), [lists.watchlist, animeId]);
    const isFavorited = useMemo(() => lists.favorites.includes(animeId), [lists.favorites, animeId]);

    const updateWatchStatus = async (newStatus) => {
        if (!isLoggedIn) {
            notifier.addNotification(`Please log in to update your list.`, 'info');
            return;
        }

        const oldStatus = watchStatus;
        const wasInList = isWatchlisted;
        setWatchStatus(newStatus); // Optimistic update
        if (!wasInList) {
            setLists(prev => ({...prev, watchlist: [...prev.watchlist, animeId]}));
        }

        try {
            await apiService.request(`/user/watchlist`, {
                method: 'POST', body: JSON.stringify({ animeId, status: newStatus }),
            }, token);
            notifier.addNotification(`Status updated to "${newStatus}"`, 'success');
        } catch (error) {
            setWatchStatus(oldStatus); // Revert on failure
            if (!wasInList) {
                setLists(prev => ({...prev, watchlist: prev.watchlist.filter(id => id !== animeId)}));
            }
            notifier.addNotification(`Failed to update status: ${error.message}`, 'error');
        }
    };
    
    const toggleFavorite = async () => {
        if (!isLoggedIn) {
             notifier.addNotification(`Please log in to manage your favorites.`, 'info');
             return;
        }
        const endpoint = isFavorited ? `/user/favorites/${animeId}` : `/user/favorites`;
        const method = isFavorited ? 'DELETE' : 'POST';
        setLists(prev => ({...prev, favorites: isFavorited ? prev.favorites.filter(id => id !== animeId) : [...prev.favorites, animeId]}));
        try {
             await apiService.request(endpoint, { method, body: JSON.stringify({ animeId }) }, token);
             notifier.addNotification(isFavorited ? `Removed from favorites` : `Added to favorites`, 'success');
        } catch (error) {
             notifier.addNotification(`Error updating favorites: ${error.message}`, 'error');
             setLists(prev => ({...prev, favorites: isFavorited ? [...prev.favorites, animeId] : prev.favorites.filter(id => id !== animeId)}));
        }
    };


    return { isLoading, isWatchlisted, isFavorited, toggleFavorite, watchStatus, updateWatchStatus };
};

const useAnimePageData = (animeId) => {
    const [state, setState] = useState({ data: null, comments: [], loading: true, error: null });
    const { token } = useAuth();
    const notifier = useNotifier();

    const fetchComments = useCallback(async (episodeNumber) => {
      if (!animeId || episodeNumber === null) return;
      try {
          const res = await apiService.request(`/anime/${animeId}/episode/${episodeNumber}/comments`, {}, token);
          if (res.success) setState(s => ({ ...s, comments: res.comments }));
      } catch (err) {
          console.error(`Failed to fetch comments for episode ${episodeNumber}:`, err);
      }
    }, [animeId, token]);

    useEffect(() => {
        if (!animeId) {
            setState(s => ({...s, error: "No anime ID provided in URL.", loading: false }));
            return;
        }
        
        const fetchAnime = async () => {
            setState(s => ({...s, loading: true, error: null}));
            try {
                const animeData = await apiService.request(`/anime/${animeId}`, {}, token);
                setState(s => ({ ...s, data: animeData, loading: false }));
                if (animeData.episodes_list?.length > 0) {
                    const latestEpisode = animeData.episodes_list[animeData.episodes_list.length - 1];
                    fetchComments(latestEpisode.episode_number);
                }
            } catch (err) {
                setState(s => ({ ...s, error: err.message, loading: false }));
                notifier.addNotification(err.message, 'error');
            }
        };
        fetchAnime();
    }, [animeId, token, notifier, fetchComments]);

    return { ...state, fetchComments };
};

// --- REUSABLE UI COMPONENTS ---

const Modal = ({ isOpen, onClose, title, children }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/70 z-[100] flex items-center justify-center p-4 animate-fade-in" onClick={onClose}>
            <div className="bg-[var(--card-bg-color)] border border-[var(--border-color)] rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] sm:max-h-[80vh] flex flex-col animate-slide-up-fade-in" onClick={e => e.stopPropagation()}>
                <header className="p-4 border-b border-[var(--border-color)] flex justify-between items-center flex-shrink-0">
                    <h2 className="text-lg font-bold text-white">{title}</h2>
                    <button onClick={onClose} className="p-1 rounded-full text-zinc-400 hover:bg-zinc-700 hover:text-white transition-colors">
                        <X className="w-5 h-5"/>
                    </button>
                </header>
                <div className="p-6 overflow-y-auto custom-scrollbar">
                    {children}
                </div>
            </div>
        </div>
    );
};


const Breadcrumb = memo(({ animeTitle }) => (
    <div className="bg-zinc-900/50">
        <div className="py-3">
            <nav className="flex items-center text-sm text-[var(--text-secondary)]" aria-label="Breadcrumb">
                <Link href="/" className="hover:text-white transition-colors">Home</Link>
                <ChevronRight className="w-4 h-4 mx-1 sm:mx-2 flex-shrink-0" />
                <Link href="/Search" className="hover:text-white transition-colors">TV</Link>
                <ChevronRight className="w-4 h-4 mx-1 sm:mx-2 flex-shrink-0" />
                {/* IMPROVEMENT: Added classes to prevent layout breaking on small screens */}
                <span className="text-white truncate min-w-0 max-w-[150px] sm:max-w-xs md:max-w-md" aria-current="page">Watching {animeTitle || '...'}</span>
            </nav>
        </div>
    </div>
));
Breadcrumb.displayName = 'Breadcrumb';

const ToggleSwitch = ({ label, enabled, setEnabled }) => (
     <div className="flex items-center justify-between sm:justify-start sm:gap-2 text-sm sm:text-xs text-[var(--text-secondary)] flex-shrink-0 w-full sm:w-auto">
        <span className="font-semibold text-white sm:text-inherit">{label}</span>
        <button onClick={() => setEnabled(!enabled)} className={`relative w-10 h-5 flex items-center rounded-full transition-colors ${enabled ? 'bg-[var(--primary-color)]' : 'bg-zinc-700'}`}>
            <span className={`inline-block w-4 h-4 bg-white rounded-full transform transition-transform ease-in-out duration-200 ${enabled ? 'translate-x-5' : 'translate-x-1'}`}></span>
        </button>
      </div>
);

const EpisodeList = memo(({ episodes = [], selectedEpisode, onEpisodeSelect, anime }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setModalOpen] = useState(false);
    const debouncedSearchTerm = useDebounce(searchTerm, CONFIG.DEBOUNCE_DELAY);
    const { settings, updateSetting } = useSettings();

    const filteredEpisodes = useMemo(() => {
        if (!debouncedSearchTerm) return episodes;
        return episodes.filter(ep => ep.episode_number.toString().includes(debouncedSearchTerm.toLowerCase()));
    }, [episodes, debouncedSearchTerm]);

    return (
    <>
        <Modal isOpen={isModalOpen} onClose={() => setModalOpen(false)} title={anime?.title_english || anime?.title}>
            <p className="text-zinc-300 whitespace-pre-wrap leading-relaxed">{anime?.synopsis || 'No synopsis available.'}</p>
        </Modal>
        <div className="bg-[var(--card-bg-color)] rounded-lg border border-[var(--border-color)] flex flex-col">
            <div className="p-3 border-b border-[var(--border-color)] flex flex-col sm:flex-row items-center gap-3">
                <div className='flex items-center gap-2 w-full'>
                    <h3 className="text-white font-semibold text-sm whitespace-nowrap">Episodes:</h3>
                    <div className="relative w-full">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                        <input 
                            type="text" 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search episode..." 
                            className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg pl-9 pr-3 py-1.5 text-sm focus:ring-2 focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] transition-all" 
                        />
                    </div>
                </div>
                <ToggleSwitch label="Info" enabled={settings.showEpisodeInfo} setEnabled={(val) => updateSetting('showEpisodeInfo', val)} />
            </div>
            {settings.showEpisodeInfo && anime && (
                <div className="p-4 border-b border-[var(--border-color)] animate-fade-in">
                    <div className="w-full aspect-[16/9] relative mb-3">
                        <Image 
                            src={anime.image_url} 
                            alt={anime.title_english || anime.title} 
                            fill
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                            style={{ objectFit: 'cover' }}
                            className="rounded-lg"
                        />
                    </div>
                    <h2 className="text-white font-bold text-lg mb-2">{anime.title_english || anime.title}</h2>
                    <p className="text-[var(--text-secondary)] text-sm mb-3 leading-relaxed">
                        {anime.synopsis?.substring(0, 150) || 'No synopsis available.'}... 
                        <button onClick={() => setModalOpen(true)} className="text-[var(--primary-color)] hover:text-red-400 font-medium ml-1">More</button>
                    </p>
                </div>
            )}
            {/* IMPROVEMENT: Changed fixed max-height to a responsive one for mobile devices */}
            <div className="flex-grow overflow-y-auto custom-scrollbar max-h-[50vh] lg:max-h-[450px]">
                {filteredEpisodes.length > 0 ? filteredEpisodes.map((ep) => (
                    <button key={ep.episode_number} onClick={() => onEpisodeSelect(ep.episode_number)} className={`w-full flex items-center gap-3 px-4 py-2.5 cursor-pointer text-sm text-left transition-colors ${selectedEpisode === ep.episode_number ? 'bg-red-500/10 text-white font-semibold' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'}`}>
                        <span className="w-8 text-center text-zinc-500">{ep.episode_number}</span>
                        <span className="flex-1 truncate">{ep.title || `Episode ${ep.episode_number}`}</span>
                    </button>
                )) : <p className="p-4 text-sm text-[var(--text-secondary)]">No episodes found.</p>}
            </div>
        </div>
    </>
    )
});
EpisodeList.displayName = 'EpisodeList';

const VideoPlayer = memo(({ animeTitle, episodeData }) => (
    <div className="bg-black rounded-lg aspect-video relative group text-white w-full">
        {episodeData?.video_url ? (
            <iframe
                src={episodeData.video_url}
                allow="autoplay; fullscreen; encrypted-media"
                allowFullScreen
                className="w-full h-full rounded-lg"
                title={`${animeTitle} - Episode ${episodeData?.episode_number}`}
            ></iframe>
        ) : (
             <div className="w-full h-full flex items-center justify-center flex-col bg-zinc-900 rounded-lg">
                <Tv className="w-12 h-12 sm:w-16 sm:h-16 text-zinc-600 mb-4" />
                <h3 className="text-lg sm:text-xl font-bold">Video Player</h3>
                <p className="text-sm text-center px-2 sm:text-base text-[var(--text-secondary)]">Select an episode to start watching.</p>
            </div>
        )}
    </div>
));
VideoPlayer.displayName = 'VideoPlayer';

const PlayerControls = memo(({ selectedEpisode, episodes = [], onEpisodeChange, lists, onLightToggle, onExpand }) => {
    const { watchStatus, updateWatchStatus } = lists;
    const [isDropdownOpen, setDropdownOpen] = useState(false);
    const [isSettingsModalOpen, setSettingsModalOpen] = useState(false);
    const { settings, updateSetting } = useSettings();

    const currentIndex = useMemo(() => episodes.findIndex(e => e.episode_number === selectedEpisode), [episodes, selectedEpisode]);
    const hasPrev = currentIndex > 0;
    const hasNext = currentIndex >= 0 && currentIndex < episodes.length - 1;

    const handleStatusSelect = (status) => {
        updateWatchStatus(status);
        setDropdownOpen(false);
    };

    return (
        <>
            <Modal isOpen={isSettingsModalOpen} onClose={() => setSettingsModalOpen(false)} title="Player Settings">
                <div className="space-y-4">
                    <ToggleSwitch label="Auto Play" enabled={settings.autoPlay} setEnabled={(val) => updateSetting('autoPlay', val)} />
                    <ToggleSwitch label="Auto Next" enabled={settings.autoNext} setEnabled={(val) => updateSetting('autoNext', val)} />
                    <ToggleSwitch label="Auto Skip" enabled={settings.autoSkip} setEnabled={(val) => updateSetting('autoSkip', val)} />
                </div>
            </Modal>
        
            <div className="bg-[var(--card-bg-color)] p-3 rounded-lg border border-[var(--border-color)] text-sm">
                {/* --- MOBILE LAYOUT --- */}
                <div className="lg:hidden flex flex-col gap-3">
                    {/* Row 1: Prev/Next */}
                    <div className="flex items-center gap-3">
                        <button onClick={() => onEpisodeChange(episodes[currentIndex - 1]?.episode_number)} disabled={!hasPrev} className="flex-1 flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                            <ChevronLeft className="w-4 h-4" /> Prev
                        </button>
                        <button onClick={() => onEpisodeChange(episodes[currentIndex + 1]?.episode_number)} disabled={!hasNext} className="flex-1 flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                            Next <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                    {/* Row 2: Other controls */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <button onClick={onLightToggle} className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 p-2 rounded-md transition-colors"><Sun className="w-5 h-5" /></button>
                            <button onClick={onExpand} className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 p-2 rounded-md transition-colors"><Expand className="w-5 h-5" /></button>
                            <button onClick={() => setSettingsModalOpen(true)} className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 p-2 rounded-md transition-colors"><Settings className="w-5 h-5" /></button>
                        </div>
                        <div className="relative">
                            <button onClick={() => setDropdownOpen(p => !p)} className={`flex items-center gap-2 px-3 py-1.5 rounded-md font-medium transition-colors ${watchStatus !== 'Add to List' ? "bg-red-500/20 text-red-400" : "bg-zinc-800 hover:bg-zinc-700"}`}>
                                {watchStatus !== 'Add to List' ? <Check className="w-4 h-4"/> : <Plus className="w-4 h-4" />} {watchStatus}
                            </button>
                            {isDropdownOpen && (
                                <div className="absolute right-0 bottom-full mb-2 bg-zinc-800 border border-zinc-700 rounded-lg shadow-lg w-44 z-10 animate-fade-in">
                                    {CONFIG.WATCH_STATUSES.map(item => (
                                        <button key={item} onClick={() => handleStatusSelect(item)} className="w-full text-left block px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-700 first:rounded-t-lg last:rounded-b-lg">{item}</button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* --- DESKTOP LAYOUT --- */}
                <div className="hidden lg:flex items-center justify-between">
                    {/* Left group */}
                    <div className="flex items-center gap-3">
                        <button onClick={onLightToggle} className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 rounded-md transition-colors"><Sun className="w-4 h-4" /> Light</button>
                        <button onClick={onExpand} className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 rounded-md transition-colors"><Expand className="w-4 h-4" /> Expand</button>
                    </div>
                    {/* Center group */}
                    <div className="flex items-center gap-4">
                        <ToggleSwitch label="Auto Play" enabled={settings.autoPlay} setEnabled={(val) => updateSetting('autoPlay', val)} />
                        <ToggleSwitch label="Auto Next" enabled={settings.autoNext} setEnabled={(val) => updateSetting('autoNext', val)} />
                        <ToggleSwitch label="Auto Skip" enabled={settings.autoSkip} setEnabled={(val) => updateSetting('autoSkip', val)} />
                    </div>
                    {/* Right group */}
                    <div className="flex items-center gap-3">
                        <button onClick={() => onEpisodeChange(episodes[currentIndex - 1]?.episode_number)} disabled={!hasPrev} className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"><ChevronLeft className="w-4 h-4" /> Prev</button>
                        <button onClick={() => onEpisodeChange(episodes[currentIndex + 1]?.episode_number)} disabled={!hasNext} className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors">Next <ChevronRight className="w-4 h-4" /></button>
                        <div className="relative">
                            <button onClick={() => setDropdownOpen(p => !p)} className={`flex items-center gap-2 px-3 py-1.5 rounded-md font-medium transition-colors ${watchStatus !== 'Add to List' ? "bg-red-500/20 text-red-400" : "bg-zinc-800 hover:bg-zinc-700"}`}>
                                {watchStatus !== 'Add to List' ? <Check className="w-4 h-4"/> : <Plus className="w-4 h-4" />} {watchStatus}
                            </button>
                            {isDropdownOpen && (
                                <div className="absolute right-0 bottom-full mb-2 bg-zinc-800 border border-zinc-700 rounded-lg shadow-lg w-44 z-10 animate-fade-in">
                                    {CONFIG.WATCH_STATUSES.map(item => (
                                        <button key={item} onClick={() => handleStatusSelect(item)} className="w-full text-left block px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-700 first:rounded-t-lg last:rounded-b-lg">{item}</button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
});
PlayerControls.displayName = 'PlayerControls';

const ServerList = memo(({ selectedEpisode, onServerChange, currentServer }) => (
    <div className="bg-[var(--card-bg-color)] p-4 rounded-lg border border-[var(--border-color)]">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="bg-red-500/10 border border-red-500/50 rounded-lg px-4 py-2 text-center text-sm w-full sm:w-auto">
                You are watching <span className="font-bold text-red-400">Episode {selectedEpisode ?? "?"}</span>
            </div>
            {/* IMPROVEMENT: Ensured button container is centered on mobile and right-aligned on larger screens */}
            <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-end">
                <span className="text-[var(--text-secondary)] text-sm font-semibold">SUB:</span>
                {CONFIG.ANIME_SERVERS.map((server, index) => (
                    <button key={server} onClick={() => onServerChange(server)} className={`px-4 py-2 rounded-md transition-colors font-medium text-sm ${currentServer === server ? "bg-[var(--primary-color)] text-white" : "bg-zinc-800 hover:bg-zinc-700 text-zinc-300"}`}>{`HD-${index + 1}`}</button>
                ))}
            </div>
        </div>
    </div>
));
ServerList.displayName = 'ServerList';

const ShareSection = memo(() => {
    const [pageUrl, setPageUrl] = useState('');
    useEffect(() => {
        setPageUrl(window.location.href);
    }, []);

    const shareLinks = {
        Facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`,
        Twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent('Check out this anime on sakuraTV!')}`,
        Reddit: `https://www.reddit.com/submit?url=${encodeURIComponent(pageUrl)}&title=${encodeURIComponent('Check out this anime!')}`,
        Telegram: `https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent('Check out this anime!')}`,
    };

    const handleShare = (url) => {
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    return (
        <div className="bg-[var(--card-bg-color)] p-4 rounded-lg border border-[var(--border-color)] flex flex-col sm:flex-row items-center justify-between gap-4">
            <h3 className="font-semibold text-lg flex items-center gap-2"><Share2 className="w-5 h-5 text-[var(--primary-color)]"/> Share Anime</h3>
            <div className="flex items-center gap-2 flex-wrap justify-center">
                {Object.entries(shareLinks).map(([site, url]) => (
                    <button key={site} onClick={() => handleShare(url)} className="bg-zinc-800 hover:bg-zinc-700 px-4 py-2 text-sm rounded-md transition-colors">{site}</button>
                ))}
            </div>
        </div>
    );
});
ShareSection.displayName = 'ShareSection';


const RecommendedSection = memo(({ animeId }) => {
    const [recommended, setRecommended] = useState([]);
    useEffect(() => {
        const apiEndpoint =  '/anime/top-rated?limit=12';
        apiService.request(apiEndpoint)
            .then(data => { if (data.success) setRecommended(data.results); })
            .catch(err => console.error("Failed to fetch recommended anime:", err));
    }, [animeId]);

    if (recommended.length === 0) return null;

    return (
        <div className="bg-[var(--card-bg-color)] rounded-lg border border-[var(--border-color)]">
            <div className="p-4 border-b border-[var(--border-color)]">
                <h3 className="text-white font-semibold text-lg">Recommended for you</h3>
            </div>
            <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3">
                {recommended.map((anime) => (
                    <Link href={`/anime-detail?id=${anime._id}`} key={anime._id} className="group cursor-pointer">
                        <div className="relative overflow-hidden rounded-lg aspect-[2/3]">
                            <Image 
                                src={anime.image_url} 
                                alt={anime.title_english || anime.title} 
                                fill
                                sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1280px) 25vw, 16vw"
                                style={{ objectFit: 'cover' }}
                                className="transition-transform duration-300 group-hover:scale-105" 
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
                            <div className="absolute bottom-0 left-0 p-2 w-full">
                                <h4 className="text-white text-sm font-semibold group-hover:text-[var(--primary-color)] transition-colors leading-tight truncate">{anime.title_english || anime.title}</h4>
                            </div>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
});
RecommendedSection.displayName = 'RecommendedSection';

// --- ADDED MISSING COMMENT COMPONENT ---
const Comment = memo(({ comment, onLike, currentUserId }) => {
    const timeAgo = (date) => {
        const seconds = Math.floor((new Date() - new Date(date)) / 1000);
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

    const isLiked = comment.likes.includes(currentUserId);

    return (
        <div className={`flex gap-3 p-3 rounded-lg ${comment.isOptimistic ? 'opacity-60' : ''}`}>
             <Image 
                src={comment.userId.profileImage || `https://placehold.co/36x36/${CONFIG.PLACEHOLDER_IMAGE_COLOR}/FFFFFF?text=${comment.userId.username?.[0]?.toUpperCase() || 'U'}`} 
                alt={`${comment.userId.username}'s Avatar`}
                width={36}
                height={36}
                className="w-9 h-9 rounded-full flex-shrink-0" 
            />
            <div className="flex-1">
                <div className="flex items-center gap-2">
                    <span className="font-semibold text-white text-sm">{comment.userId.username}</span>
                    <span className="text-xs text-zinc-500">{timeAgo(comment.createdAt)}</span>
                </div>
                <p className="text-zinc-300 mt-1 text-sm whitespace-pre-wrap">{comment.content}</p>
                <div className="flex items-center gap-4 mt-2">
                    <button onClick={() => onLike(comment._id)} className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${isLiked ? 'text-red-500' : 'text-zinc-400 hover:text-white'}`}>
                        <ThumbsUp className="w-3.5 h-3.5" /> {comment.likes.length}
                    </button>
                </div>
            </div>
        </div>
    );
});
Comment.displayName = 'Comment';


const CommentsSection = memo(({ comments: initialComments, animeId, episodeNumber, onAction }) => {
    const { isLoggedIn, user, token } = useAuth();
    const notifier = useNotifier();
    const [newComment, setNewComment] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [comments, setComments] = useState(initialComments);

    useEffect(() => {
      setComments(initialComments);
    }, [initialComments]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!newComment.trim() || !isLoggedIn) return;
        setIsSubmitting(true);

        const tempId = `temp-${Date.now()}`;
        const optimisticComment = {
            _id: tempId,
            content: newComment,
            userId: {
                _id: user._id,
                username: user.username,
                profileImage: user.profileImage,
                nameTag: user.nameTag
            },
            likes: [],
            createdAt: new Date().toISOString(),
            isOptimistic: true,
        };
        
        setComments(prev => [optimisticComment, ...prev]);
        setNewComment("");

        try {
            const result = await apiService.request(`/anime/${animeId}/episode/${episodeNumber}/comments`, {
                method: 'POST',
                body: JSON.stringify({ content: newComment, isSpoiler: false }),
            }, token);
            if(result.success) {
                setComments(prev => prev.map(c => c._id === tempId ? result.comment : c));
                notifier.addNotification('Comment posted!', 'success');
            }
        } catch (error) {
            setComments(prev => prev.filter(c => c._id !== tempId));
            notifier.addNotification(`Error: ${error.message}`, 'error');
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const handleLike = async (commentId) => {
        if (!isLoggedIn) return notifier.addNotification("Please log in to like comments.", 'info');
        try {
            await apiService.request(`/comments/${commentId}/like`, { method: 'POST' }, token);
            onAction(episodeNumber);
        } catch (error) {
            notifier.addNotification(`Error: ${error.message}`, 'error');
        }
    };

    return (
        <div className="bg-[var(--card-bg-color)] rounded-lg p-4 sm:p-6 border border-[var(--border-color)]">
            <h3 className="text-lg font-semibold text-white mb-6">{comments.length} Comments</h3>
            {isLoggedIn ? (
                <form onSubmit={handleSubmit} className="mb-8 flex gap-3">
                    <Image 
                        src={user?.profileImage || `https://placehold.co/36x36/${CONFIG.PLACEHOLDER_IMAGE_COLOR}/FFFFFF?text=${user?.username?.[0]?.toUpperCase() || 'U'}`} 
                        alt="Your Avatar" 
                        width={36}
                        height={36}
                        className="w-9 h-9 rounded-full flex-shrink-0"
                    />
                    <div className="flex-1">
                        <textarea value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Leave a comment..." rows={2} className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2 text-white placeholder-zinc-400 focus:ring-2 focus:ring-[var(--primary-color)] focus:border-[var(--primary-color)] resize-none transition-all" />
                        <button type="submit" disabled={isSubmitting || !newComment.trim()} className="mt-2 px-4 py-2 bg-[var(--primary-color)] hover:bg-red-700 text-white text-sm font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin"/> : 'Post Comment'}
                        </button>
                    </div>
                </form>
            ) : (
                <div className="mb-8 p-4 bg-zinc-800/50 border border-zinc-700 rounded-lg text-center text-sm">
                    <p>Please <Link href="/login" className="text-[var(--primary-color)] hover:underline font-medium">log in</Link> to post a comment.</p>
                </div>
            )}
            <div className="space-y-2">
                {comments.map(comment => <Comment key={comment._id} comment={comment} onLike={handleLike} currentUserId={user?._id} />)}
            </div>
        </div>
    );
});
CommentsSection.displayName = 'CommentsSection';

// --- MAIN PAGE COMPONENT ---
// This component now wraps everything together to create the final page.
const WatchPage = () => {
    const params = useUrlParams();
    const animeId = params?.get('id');

    const { data: anime, comments, loading, error, fetchComments } = useAnimePageData(animeId);
    const userLists = useUserLists(animeId);

    const [selectedEpisode, setSelectedEpisode] = useState(null);
    const [currentServer, setCurrentServer] = useState(CONFIG.ANIME_SERVERS[0]);
    const [lightMode, setLightMode] = useState(false);

    useEffect(() => {
        if (anime?.episodes_list?.length > 0 && !selectedEpisode) {
            setSelectedEpisode(anime.episodes_list[0].episode_number);
        }
    }, [anime, selectedEpisode]);

    const handleEpisodeSelect = useCallback((epNum) => {
        setSelectedEpisode(epNum);
        fetchComments(epNum);
    }, [fetchComments]);

    const selectedEpisodeData = useMemo(() => {
      if (!anime || !selectedEpisode) return null;
      // This is a mock-up of how you might fetch the specific video URL for a server.
      // You'll need to adapt this to your actual API response structure.
      const episode = anime.episodes_list.find(ep => ep.episode_number === selectedEpisode);
      return {
        ...episode,
        video_url: episode?.video_urls?.[currentServer.toLowerCase()] || episode?.video_urls?.doodstream || '' // Fallback
      };
    }, [anime, selectedEpisode, currentServer]);

    if (loading) {
        return <div className="min-h-screen bg-[var(--bg-color)] flex items-center justify-center"><Loader2 className="w-10 h-10 text-[var(--primary-color)] animate-spin" /></div>;
    }

    if (error) {
        return <div className="min-h-screen bg-[var(--bg-color)] flex items-center justify-center text-red-500"><AlertCircle className="w-6 h-6 mr-2" /> {error}</div>;
    }
    
    return (
        <>
            <GlobalStyles />
            <div className={`bg-[var(--bg-color)] text-[var(--text-primary)] min-h-screen ${lightMode ? 'fixed inset-0 z-[1000] bg-black/90' : ''}`}>
                <Header />
                <main className={`container mx-auto px-2 sm:px-4 py-4 transition-opacity ${lightMode ? 'opacity-20 pointer-events-none' : ''}`}>
                    <Breadcrumb animeTitle={anime?.title_english || anime?.title} />
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-4">
                        <div className="lg:col-span-8 flex flex-col gap-4">
                            <VideoPlayer animeTitle={anime?.title_english} episodeData={selectedEpisodeData} />
                            <PlayerControls 
                                selectedEpisode={selectedEpisode}
                                episodes={anime?.episodes_list}
                                onEpisodeChange={handleEpisodeSelect}
                                lists={userLists}
                                onLightToggle={() => setLightMode(!lightMode)}
                                onExpand={() => { /* Implement expand logic */ }}
                            />
                            <ServerList 
                                selectedEpisode={selectedEpisode}
                                onServerChange={setCurrentServer}
                                currentServer={currentServer}
                            />
                            <ShareSection />
                            <CommentsSection 
                                key={selectedEpisode} // Re-mount when episode changes
                                comments={comments}
                                animeId={animeId}
                                episodeNumber={selectedEpisode}
                                onAction={fetchComments}
                            />
                        </div>
                        <div className="lg:col-span-4 flex flex-col gap-4">
                            <EpisodeList 
                                episodes={anime?.episodes_list}
                                selectedEpisode={selectedEpisode}
                                onEpisodeSelect={handleEpisodeSelect}
                                anime={anime}
                            />
                            <RecommendedSection animeId={animeId} />
                        </div>
                    </div>
                </main>
            </div>
        </>
    );
};

// --- WRAPPER FOR SUSPENSE AND PROVIDERS ---
// We wrap the page in Suspense because `useUrlParams` relies on client-side APIs
// that aren't available during server-side rendering.
const WatchPageWrapper = () => (
    <Suspense fallback={<div className="min-h-screen bg-[#09090B] flex items-center justify-center"><Loader2 className="w-10 h-10 text-[#E50914] animate-spin" /></div>}>
        <AuthProvider>
            <NotificationProvider>
                <SettingsProvider>
                    <WatchPage />
                </SettingsProvider>
            </NotificationProvider>
        </AuthProvider>
    </Suspense>
);


export default WatchPageWrapper;
