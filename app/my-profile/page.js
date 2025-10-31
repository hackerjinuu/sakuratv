"use client";
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { User, Video, Heart, History, Settings, X, Award, Edit, Star, Play, MessageSquare, LogOut, Menu, LogIn, Home, Search } from 'lucide-react';
import Login from "../login/page";
import { ErrorComponent, EmptyStateComponent } from '@/components/StatusComponents';
import Header from '@/components/Header';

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


// --- In-memory Store (Replaces '@/lib/profileStore') ---
const useProfileStore = (selector) => {
  const state = {
    updateUser: (userData) => {
      console.log("DUMMY STORE: Updating user", userData);
    },
  };
  return selector(state);
};
useProfileStore.getState = () => ({
  logout: () => {
    console.log("DUMMY STORE: Logging out");
    localStorage.removeItem('profile-storage');
  },
});

// --- API CONFIGURATION ---
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://sakuratv-backend.onrender.com//api';

// --- AUTH HOOK ---
const useAuth = () => {
  const [token, setToken] = useState(null);
  useEffect(() => {
    try {
      const storedProfile = localStorage.getItem('profile-storage');
      if (storedProfile) {
        const parsedData = JSON.parse(storedProfile);
        if (parsedData?.state?.token) {
          setToken(parsedData.state.token);
        }
      }
    } catch (error) {
      console.error("Failed to parse auth token from localStorage", error);
    }
  }, []);
  return { token };
};

// --- API SERVICE ---
const apiService = (token) => {
    const request = async (endpoint, options = {}) => {
        const headers = new Headers({
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` }),
        });

        const response = await fetch(`${API_BASE_URL}${endpoint}`, { headers, ...options });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'An unknown error occurred' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return data.results || data;
    };

    return {
        fetchFullProfile: () => request('/user/full-profile'), // UPDATED: Single endpoint
        claimReward: (badgeName) => request('/user/rewards/claim', {
            method: 'POST',
            body: JSON.stringify({ badgeName }),
        }),
        applyTag: (newTag) => request('/user/profile/tag', {
            method: 'PUT',
            body: JSON.stringify({ newTag })
        }),
        removeFromWatchlist: (animeId) => request(`/user/watchlist/${animeId}`, { method: 'DELETE' }),
        removeFromFavorites: (animeId) => request(`/user/favorites/${animeId}`, { method: 'DELETE' }),
        logout: () => request('/auth/logout', { method: 'POST' }),
        fetchDefaultImages: () => request('/user/profile-images'),
        updateProfile: (profileData) => request('/user/profile', {
            method: 'PUT',
            body: JSON.stringify(profileData)
        }),
        searchAnime: (query, filters = {}) => {
            const params = new URLSearchParams({
              q: query || '',
              ...filters
            });
            return request(`/anime/search?${params.toString()}`);
        }
    };
};


// --- REUSABLE COMPONENTS ---

const CustomImage = ({ src, alt, width, height, className, ...props }) => {
    const [currentSrc, setCurrentSrc] = useState(src);

    useEffect(() => {
        setCurrentSrc(src); // Reset src if the prop changes
    }, [src]);

    return (
        <Image
            src={currentSrc || `https://placehold.co/${width}x${height}/18181B/666666?text=?`}
            alt={alt}
            width={width}
            height={height}
            className={className}
            {...props}
            style={{ objectFit: 'cover' }}
            onError={() => {
                setCurrentSrc(`https://placehold.co/${width}x${height}/18181B/666666?text=Error`);
            }}
        />
    );
};

const StarIcon = ({ className, filled = true }) => (
    <svg className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 20 20">
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
);

const HeaderSearchBar = ({ onResultClick }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef(null);
  const router = useRouter();
  const { token } = useAuth();
  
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
      const results = await apiService(token).searchAnime(query, { limit: 6 });
      setSearchResults(results || []);
      setShowResults(true);
    } catch (error) {
      console.error('Search failed:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, [token]);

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
                        onError={(e) => { e.currentTarget.src = 'https://placehold.co/48x64/1a1a1a/666666?text=?'; }}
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
              
              {searchResults.length === 6 && (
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

const SectionSkeleton = () => (
    <div className="mt-8">
        <div className="h-8 w-1/3 bg-gray-700/50 rounded-md animate-pulse mb-6"></div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {[...Array(6)].map((_, i) => (
                <div key={i} className="rounded-lg bg-[#18181B]">
                    <div className="aspect-[2/3] w-full bg-gray-700/50 rounded-md animate-pulse"></div>
                    <div className="p-2">
                        <div className="h-4 w-full bg-gray-700/50 rounded-md animate-pulse mb-2"></div>
                        <div className="h-3 w-1/2 bg-gray-700/50 rounded-md animate-pulse"></div>
                    </div>
                </div>
            ))}
        </div>
    </div>
);

const AnimeCard = ({ anime, onRemove, onPlay }) => {
  return (
    <div className="group relative bg-[#18181B] rounded-lg overflow-hidden border border-transparent hover:border-gray-700 transition-all duration-300">
      <div className="aspect-[2/3] relative">
        <CustomImage
          src={anime.image_url}
          alt={anime.title_english || anime.title || 'Anime cover'}
          width={400}
          height={600}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
         <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <button 
                onClick={() => onPlay && onPlay(anime)}
                className="p-3 bg-[#E50914]/80 backdrop-blur-sm rounded-full text-white transform scale-75 group-hover:scale-100 transition-transform">
                <Play className="w-6 h-6" />
            </button>
        </div>
      </div>
      <div className="p-3">
        <h3 className="font-semibold text-white truncate group-hover:text-[#E50914] transition-colors">{anime.title_english || anime.title}</h3>
        <div className="flex justify-between items-center text-xs text-gray-400 mt-1">
          <span>{anime.type}</span>
          {anime.score && (
            <div className="flex items-center gap-1">
              <Star className="w-3 h-3 text-yellow-500" />
              <span>{anime.score}</span>
            </div>
          )}
        </div>
      </div>
      {onRemove && (
        <button 
          onClick={() => onRemove(anime._id)}
          className="absolute top-2 right-2 p-1.5 bg-black/60 backdrop-blur-sm rounded-full text-gray-300 hover:bg-[#E50914] hover:text-white transition-all opacity-0 group-hover:opacity-100 transform scale-75 group-hover:scale-100"
          aria-label={`Remove ${anime.title_english}`}
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

const ActivityCard = ({ activity }) => {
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
    }
    
    return (
        <div className="bg-[#18181B] border border-gray-800 rounded-lg p-4 flex items-start gap-3">
            <MessageSquare className="w-5 h-5 text-gray-500 mt-1 flex-shrink-0" />
            <div className="flex-grow">
                <p className="text-sm text-gray-300">
                    You commented on <span className="font-semibold text-white">{activity.animeId ? activity.animeId.title : '[Deleted Anime]'}</span>
                </p>
                <p className="text-xs text-gray-500 italic mt-1">{`"${activity.content.substring(0, 50)}..."`}</p>
                <p className="text-xs text-gray-500 mt-2">{timeAgo(activity.createdAt)}</p>
            </div>
        </div>
    );
};

const RecentlyWatchedCard = ({ watchEvent }) => {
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
    }

    if (!watchEvent.animeId) {
        return null; // Don't render if anime data is missing
    }

    return (
        <div className="bg-[#18181B] border border-gray-800 rounded-lg p-3 flex items-center gap-4 transition-all hover:border-gray-700 hover:bg-gray-800/20">
            <Link href={`/anime-detail?id=${watchEvent.animeId._id}`} className="w-16 h-24 flex-shrink-0">
                <CustomImage
                  src={watchEvent.animeId.image_url}
                  alt={watchEvent.animeId.title_english || watchEvent.animeId.title}
                  width={64}
                  height={96}
                  className="w-full h-full object-cover rounded-md"
                />
            </Link>
            <div className="flex-grow min-w-0">
                <Link href={`/anime-detail?id=${watchEvent.animeId._id}`}>
                    <p className="font-semibold text-white text-md truncate hover:text-[#E50914] transition-colors">{watchEvent.animeId.title_english || watchEvent.animeId.title}</p>
                </Link>
                <p className="text-sm text-gray-400">Watched Episode {watchEvent.episodeNumber}</p>
                <p className="text-xs text-gray-500 mt-2">{timeAgo(watchEvent.watchedAt)}</p>
            </div>
            <Link href={`/watch?id=${watchEvent.animeId._id}&episode=${watchEvent.episodeNumber}`} className="ml-auto p-3 bg-gray-700/50 rounded-full hover:bg-[#E50914] transition-colors flex-shrink-0">
                <Play className="w-5 h-5 text-white" />
            </Link>
        </div>
    );
};

const LoginRedirect = () => {
    return (
        <div className="bg-[#0B0B0B] min-h-screen text-gray-300 font-sans">
            <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                 <div className="bg-[#18181B] border border-gray-800 rounded-2xl max-w-sm w-full mx-auto p-8 text-center shadow-2xl shadow-red-900/20 transform transition-all opacity-0 animate-fade-in-up">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E50914]/20 border-2 border-[#E50914]/50 mb-6">
                        <LogIn className="h-8 w-8 text-[#E50914]" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-3">Access Restricted</h2>
                    <p className="text-gray-400 mb-8">You must be logged in to view this page. Please sign in to continue.</p>
                    <Link 
                        href="/" 
                        className="inline-block w-full px-6 py-3 bg-[#E50914] text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition-transform transform hover:scale-105"
                    >
                        Return to Home
                    </Link>
                </div>
            </div>
            {/* Add keyframes for the animation */}
            <style jsx>{`
                @keyframes fadeIn-up {
                    from {
                        opacity: 0;
                        transform: translateY(20px) scale(0.98);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }
                .animate-fade-in-up {
                    animation: fadeIn-up 0.4s ease-out forwards;
                }
            `}</style>
        </div>
    );
};

const EditProfileModal = ({ isOpen, onClose, profile, token, onUpdate }) => {
    const [username, setUsername] = useState(profile?.username || '');
    const [selectedImage, setSelectedImage] = useState(profile?.profileImage || '');
    const [defaultImages, setDefaultImages] = useState([]);
    const [isChoosingImage, setIsChoosingImage] = useState(false);
    
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [imageLoading, setImageLoading] = useState(false);

    const handleModalErrorClear = () => setError('');

    useEffect(() => {
        if (profile) {
            setUsername(profile.username);
            setSelectedImage(profile.profileImage);
        }
    }, [profile]);

    useEffect(() => {
        if (isOpen && isChoosingImage && defaultImages.length === 0) {
            const fetchImages = async () => {
                try {
                    setImageLoading(true);
                    setError('');
                    const res = await apiService(token).fetchDefaultImages();
                    if (res.success) {
                        setDefaultImages(res.images);
                    } else {
                        setError('Could not load default images.');
                    }
                } catch (err) {
                    setError(err.message);
                } finally {
                    setImageLoading(false);
                }
            };
            fetchImages();
        }
    }, [isOpen, isChoosingImage, token, defaultImages.length]);

    const handleSave = useCallback(async () => {
        if (!token || loading) return;
        setLoading(true);
        setError('');
        try {
            const updates = {};
            if (username.trim() && username !== profile.username) {
                updates.username = username;
            }
            if (selectedImage && selectedImage !== profile.profileImage) {
                updates.profileImage = selectedImage;
            }

            if (Object.keys(updates).length > 0) {
                await onUpdate(updates);
            }
            onClose();
        } catch (err) {
            setError(err.message || "An unknown error occurred.");
        } finally {
            setLoading(false);
        }
    }, [token, loading, username, selectedImage, profile, onUpdate, onClose]);
    
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                handleSave();
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, handleSave]);
    
    const handleImageSelect = (imgSrc) => {
        setSelectedImage(imgSrc);
        setIsChoosingImage(false);
    }
    
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-[#18181B] border border-gray-700 rounded-xl max-w-md w-full p-6 relative max-h-[90vh] overflow-y-auto">
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors">
                    <X className="w-6 h-6" />
                </button>
                <h2 className="text-2xl font-bold text-white mb-6">Edit Profile</h2>

                {error && <div className="my-4"><ErrorComponent message={error} onRetry={handleModalErrorClear} title="Update Failed" /></div>}

                <div className="space-y-6">
                    <div className="flex flex-col items-center gap-4">
                        <CustomImage 
                            src={selectedImage || `https://placehold.co/128x128/E50914/FFFFFF?text=${(username || ' ').charAt(0)}`} 
                            alt="Profile Avatar"
                            width={128}
                            height={128}
                            className="w-32 h-32 rounded-full border-4 border-gray-600"
                        />
                         <button 
                            onClick={() => setIsChoosingImage(prev => !prev)}
                            className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 transition-colors"
                        >
                            <Edit className="w-4 h-4" />
                            Change Profile Image
                        </button>
                    </div>

                    {isChoosingImage && (
                        <div className="p-4 bg-gray-900/50 rounded-lg">
                            <h3 className="text-md font-semibold text-white mb-3">Choose an Avatar</h3>
                            {imageLoading ? (
                                <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                                    {[...Array(10)].map((_, i) => <div key={i} className="aspect-square w-full bg-gray-700/50 rounded-full animate-pulse"></div>)}
                                </div>
                            ) : (
                                <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                                    {defaultImages.map((imgSrc, index) => (
                                        <button key={index} onClick={() => handleImageSelect(imgSrc)} className="aspect-square">
                                            <CustomImage 
                                                src={imgSrc} 
                                                alt={`Default avatar ${index + 1}`}
                                                width={80}
                                                height={80}
                                                className={`w-full h-full rounded-full border-2 transition-all ${selectedImage === imgSrc ? 'border-[#E50914]' : 'border-transparent hover:border-gray-500'}`}
                                            />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                    
                    <div>
                        <label htmlFor="modal-username" className="block text-sm font-medium text-gray-300 mb-1">Username</label>
                        <input 
                            type="text" 
                            id="modal-username" 
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="w-full bg-gray-800/50 border border-gray-600 rounded-lg py-2 px-3 focus:outline-none focus:ring-1 focus:ring-[#E50914] text-white" 
                        />
                    </div>
                     <div>
                        <label htmlFor="modal-email" className="block text-sm font-medium text-gray-300 mb-1">Email</label>
                        <input 
                            type="email" 
                            id="modal-email" 
                            value={profile?.email || ''} 
                            className="w-full bg-gray-900 border border-gray-700 rounded-lg py-2 px-3 text-gray-400 cursor-not-allowed" 
                            disabled 
                        />
                         <p className="text-xs text-gray-500 mt-1">Email address cannot be changed.</p>
                    </div>
                </div>

                <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-700">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-sm hover:bg-gray-700 transition-colors">
                        Cancel
                    </button>
                    <button 
                        onClick={handleSave}
                        disabled={loading}
                        className="px-5 py-2 bg-[#E50914] text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors disabled:bg-gray-600 disabled:cursor-wait"
                    >
                        {loading ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </div>
        </div>
    );
};

// --- PAGE SECTIONS ---

const ProfileHeader = ({ profile, onEditClick }) => {
    if (!profile) {
        return (
            <div id="profile" className="flex flex-col md:flex-row items-center gap-6 md:gap-8 p-6 md:p-8 bg-[#18181B] border border-gray-800 rounded-xl animate-pulse">
                <div className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-gray-700/50 flex-shrink-0"></div>
                <div className="flex-grow w-full">
                    <div className="h-8 w-1/2 bg-gray-700/50 rounded-md mb-3"></div>
                    <div className="h-5 w-1/3 bg-gray-700/50 rounded-md mb-6"></div>
                    <div className="flex flex-wrap gap-4">
                        <div className="h-10 w-24 bg-gray-700/50 rounded-md"></div>
                        <div className="h-10 w-24 bg-gray-700/50 rounded-md"></div>
                        <div className="h-10 w-24 bg-gray-700/50 rounded-md"></div>
                    </div>
                </div>
            </div>
        );
    }
    
    const joinDate = new Date(profile.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    
    const tagColorClass = profile.role === 'admin' 
        ? 'bg-red-600/80 border-red-500/50' 
        : 'bg-blue-600/80 border-blue-500/50';

    return(
        <section id="profile" className="scroll-mt-20">
            <div className="flex flex-col md:flex-row items-center gap-6 md:gap-8 p-6 md:p-8 bg-[#18181B] border border-gray-800 rounded-xl">
                <CustomImage 
                    src={profile.profileImage || `https://placehold.co/128x128/E50914/FFFFFF?text=${profile.username.charAt(0)}`} 
                    alt="User profile picture"
                    width={128}
                    height={128}
                    className="w-24 h-24 md:w-32 md:h-32 rounded-full border-4 border-gray-700"
                />
                <div className="flex-grow text-center md:text-left">
                    <div className="flex items-center justify-center md:justify-start gap-3 flex-wrap">
                      <h1 className="text-3xl md:text-4xl font-bold text-white">{profile.username}</h1>
                      {(profile.nameTag || profile.role === 'admin') && (
                        <span className={`text-xs font-bold px-3 py-1 ${tagColorClass} text-white rounded-full tracking-wider uppercase border`}>
                          {profile.role === 'admin' ? 'Admin' : profile.nameTag}
                        </span>
                      )}
                    </div>
                    <p className="text-gray-400 mt-1">Joined on {joinDate}</p>
                    <div className="flex flex-wrap justify-center md:justify-start gap-4 mt-6 text-center">
                        <div>
                            <p className="text-2xl font-bold text-[#E50914]">{profile.totalComments || 0}</p>
                            <p className="text-sm text-gray-400">Comments</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-[#E50914]">{profile.stats?.totalEpisodes.toLocaleString() || 0}</p>
                            <p className="text-sm text-gray-400">Episodes</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-[#E50914]">{Math.round(profile.stats?.totalMinutes / 60).toLocaleString() || 0}</p>
                            <p className="text-sm text-gray-400">Hours</p>
                        </div>
                    </div>
                </div>
                 <button 
                    onClick={onEditClick}
                    className="mt-4 md:mt-0 md:ml-auto flex items-center gap-2 px-4 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-sm hover:bg-gray-700 transition-colors">
                    <Edit className="w-4 h-4" />
                    Edit Profile
                </button>
            </div>
        </section>
    );
};

const RewardsSectionSkeleton = () => (
    <div className="pt-8">
        <div className="h-8 w-1/4 bg-gray-700/50 rounded-md animate-pulse mb-6"></div>
        <div className="bg-[#18181B] border border-gray-800 rounded-xl p-6 md:p-8">
            <div className="flex justify-between items-center mb-6">
                <div className="w-1/3">
                    <div className="h-4 w-1/4 bg-gray-700/50 rounded-md mb-2 animate-pulse"></div>
                    <div className="h-6 w-1/2 bg-gray-700/50 rounded-md animate-pulse"></div>
                </div>
                 <div className="w-1/4">
                    <div className="h-4 w-1/2 ml-auto bg-gray-700/50 rounded-md mb-2 animate-pulse"></div>
                    <div className="h-6 w-3/4 ml-auto bg-gray-700/50 rounded-md animate-pulse"></div>
                </div>
            </div>
            <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => (
                    <div key={i} className="bg-gray-800/50 rounded-lg p-4 h-36 animate-pulse"></div>
                ))}
            </div>
        </div>
    </div>
);


const Milestone = ({ milestone, userXP, isClaimed, isClaimable, onClaim, isClaiming }) => {
    const isUnlocked = userXP >= milestone.threshold;
    const progressPercent = milestone.threshold > 0 ? (isUnlocked ? 100 : Math.min(100, (userXP / milestone.threshold) * 100)) : 100;

    let statusComponent;
    if (isClaimed) {
        statusComponent = <span className="text-xs font-bold text-green-400 flex items-center gap-1.5"><Star className="w-3 h-3"/> CLAIMED</span>;
    } else if (isUnlocked) {
        statusComponent = (
            <button 
                onClick={() => onClaim(milestone.name)}
                disabled={isClaiming}
                className="w-full px-3 py-1.5 bg-[#E50914] text-white rounded-md text-xs font-semibold hover:bg-red-700 transition-colors disabled:bg-gray-600 disabled:cursor-wait"
            >
                {isClaiming ? 'Claiming...' : 'Claim'}
            </button>
        );
    } else {
         statusComponent = (
             <div className="w-full bg-gray-600 rounded-full h-1.5" title={`${Math.floor(progressPercent)}%`}>
                <div className="bg-blue-500 h-1.5 rounded-full" style={{width: `${progressPercent}%`}}></div>
            </div>
        );
    }
    
    return (
        <div className={`relative p-4 rounded-lg border flex flex-col justify-between overflow-hidden transition-all duration-300
            ${isClaimed ? 'bg-green-900/40 border-green-700/50' : ''}
            ${isUnlocked && !isClaimed ? 'bg-yellow-900/30 border-yellow-600/50 animate-[pulse_3s_ease-in-out_infinite]' : ''}
            ${!isUnlocked ? 'bg-gray-800/50 border-gray-700 opacity-60' : ''}
        `}>
            <div>
                 <div className={`text-4xl mb-2 ${milestone.color}`}>{milestone.icon}</div>
                 <h4 className="font-bold text-white">{milestone.name}</h4>
                 <p className="text-xs text-gray-400">{milestone.tag} - {milestone.requirement}</p>
            </div>
            <div className="mt-4 h-6 flex items-center">
                {statusComponent}
            </div>
        </div>
    );
};


const RewardsSection = ({ milestoneData, isLoading, onClaim, claimingBadge, onApplyTag, applyingTag }) => {
    if (isLoading || !milestoneData) {
        return (
            <section id="rewards" className="scroll-mt-20">
                <RewardsSectionSkeleton />
            </section>
        );
    }

    const { user, milestones, earnedBadges } = milestoneData;
    const userXP = user.xp || 0;
    const claimableBadges = user.claimableBadges || [];

    return (
        <section id="rewards" className="scroll-mt-20 pt-8">
            <h2 className="text-2xl font-bold text-white mb-4">Rewards & Progress</h2>
            <div className="bg-[#18181B] border border-gray-800 rounded-xl p-6 md:p-8">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-6">
                    <div>
                        <span className="text-sm text-gray-400">Level {user.level || 1}</span>
                        <p className="text-2xl font-bold text-white">{userXP.toLocaleString()} XP</p>
                    </div>
                     <div className="text-left sm:text-right">
                         <span className="text-sm text-gray-400">Current Tag</span>
                         <p className="text-lg font-bold text-white">{user.nameTag || 'Beginner'}</p>
                    </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {milestones && milestones.filter(m => m.name !== 'New').map((milestone) => (
                        <div key={milestone.name}>
                            <Milestone
                                milestone={milestone}
                                userXP={userXP}
                                isClaimed={earnedBadges.includes(milestone.name)}
                                isClaimable={claimableBadges.includes(milestone.name)}
                                onClaim={onClaim}
                                isClaiming={claimingBadge === milestone.name}
                            />
                        </div>
                    ))}
                </div>
                
                <div className="mt-8 pt-6 border-t border-gray-700/50">
                    <h3 className="text-lg font-semibold text-white mb-3">Apply Your Tag</h3>
                    <p className="text-sm text-gray-400 mb-4">Select one of your earned tags to display next to your username.</p>
                    <div className="flex flex-wrap gap-3 items-center">
                        {milestones.filter(m => m.name === 'New' || earnedBadges.includes(m.name)).map(milestone => {
                             const isActive = user.nameTag === milestone.tag;
                             return (
                                <button
                                    key={milestone.name}
                                    onClick={() => onApplyTag(milestone.name)}
                                    disabled={isActive || applyingTag === milestone.name}
                                    className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors flex items-center gap-2
                                        ${isActive ? 'bg-green-600 text-white cursor-default' : 'bg-gray-700 hover:bg-gray-600 text-gray-300'}
                                        ${applyingTag === milestone.name ? 'cursor-wait opacity-70' : ''}
                                    `}
                                >
                                    {milestone.icon} {milestone.tag}
                                </button>
                             );
                        })}
                         {earnedBadges.length === 0 && (
                            <p className="text-sm text-gray-500 self-center ml-2">Earn some rewards to unlock more tags!</p>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
};


const ContentSection = ({ id, title, data, onRemove, isLoading, onPlayClick }) => {
    const isActivity = id === 'activity';
    const isRecentlyWatched = id === 'recently-watched';
    const router = useRouter();

    const handleBrowse = () => {
        router.push('/Search');
    };

    return (
        <section id={id} className="scroll-mt-20 pt-8">
            <h2 className="text-2xl font-bold text-white mb-4">{title}</h2>
            {isLoading ? (
                <SectionSkeleton />
            ) : data && data.length > 0 ? (
                isActivity ? (
                    <div className="space-y-4">
                        {data.map(activityItem => (
                           <ActivityCard key={activityItem._id} activity={activityItem} />
                        ))}
                    </div>
                ) : isRecentlyWatched ? (
                    <div className="space-y-4">
                        {data.map(watchEvent => (
                           <RecentlyWatchedCard key={watchEvent._id} watchEvent={watchEvent} />
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                        {data.map(anime => (
                            anime && <AnimeCard key={anime._id} anime={anime} onRemove={onRemove} onPlay={onPlayClick} />
                        ))}
                    </div>
                )
            ) : (
                <div className="py-8">
                    <EmptyStateComponent 
                        title={id === 'recently-watched' ? 'No Watch History' : `Your ${title} is Empty`}
                        message={id === 'recently-watched' ? "You haven't watched anything yet. Start watching to build your history!" : "Start exploring and add some anime to see them here!"}
                        actionText="Browse Anime"
                        onAction={handleBrowse}
                    />
                </div>
            )}
        </section>
    );
};

// --- MAIN PAGE COMPONENT ---

export default function MyProfilePage() {
    const router = useRouter();
    const { token } = useAuth();
    const [profile, setProfile] = useState(null);
    const [watchlist, setWatchlist] = useState([]);
    const [favorites, setFavorites] = useState([]);
    const [activity, setActivity] = useState([]);
    const [recentlyWatched, setRecentlyWatched] = useState([]);
    const [milestoneData, setMilestoneData] = useState(null);
    const [error, setError] = useState(null);
    const [authChecked, setAuthChecked] = useState(false);
    
    const [isLoading, setIsLoading] = useState(true);
    
    const [activeSection, setActiveSection] = useState('profile');
    const [claiming, setClaiming] = useState(null);
    const [applyingTag, setApplyingTag] = useState(null);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    
    const updateUserInStore = useProfileStore((state) => state.updateUser);

    const handleAnimeClick = (anime) => {
        if (anime?._id) {
            router.push(`/anime-detail?id=${anime._id}`);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            setAuthChecked(true);
        }, 200);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        if (isMenuOpen || isEditModalOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'auto';
        }
        return () => {
            document.body.style.overflow = 'auto';
        };
    }, [isMenuOpen, isEditModalOpen]);
    
    const fetchData = useCallback(async () => {
        if (!token) return;

        const api = apiService(token);
        setIsLoading(true);
        setError(null);
        try {
            const data = await api.fetchFullProfile();
            if (data.success) {
                setProfile(data.profile);
                setWatchlist(data.watchlist || []);
                setFavorites(data.favorites || []);
                setActivity(data.activity || []);
                setRecentlyWatched(data.recentlyWatched || []);
                setMilestoneData(data.milestoneData);
            } else {
                 throw new Error(data.message || 'Failed to fetch user profile.');
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    }, [token]);

    useEffect(() => {
        if (authChecked) {
            fetchData();
        } else {
            setIsLoading(false);
        }
    }, [token, authChecked, fetchData]);

    const handleClaimReward = useCallback(async (badgeName) => {
        if (!token || claiming) return;
        setClaiming(badgeName);
        try {
            const result = await apiService(token).claimReward(badgeName);
            if (result.success && result.user) {
                const fullProfileData = await apiService(token).fetchFullProfile();
                 if (fullProfileData.success) {
                    setProfile(fullProfileData.profile);
                    setMilestoneData(fullProfileData.milestoneData);
                }
            } else {
                setError(result.message || "An error occurred while claiming the reward.");
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setClaiming(null);
        }
    }, [token, claiming]);


    const handleApplyTag = useCallback(async (badgeName) => {
        if (!token || applyingTag) return;
        setApplyingTag(badgeName);
        try {
            const result = await apiService(token).applyTag(badgeName);
            if (result.success && result.user) {
                const newTag = result.user.nameTag;
                setProfile(prev => ({ ...prev, nameTag: newTag }));
                setMilestoneData(prev => ({ ...prev, user: { ...prev.user, nameTag: newTag } }));
                updateUserInStore({ nameTag: newTag });
            } else {
                 setError(result.message || "Failed to apply tag.");
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setApplyingTag(null);
        }
    }, [token, applyingTag, updateUserInStore]);

    const handleRemoveFromWatchlist = useCallback(async (animeId) => {
        if (!token) return;
        setWatchlist(prev => prev.filter(item => item._id !== animeId));
        try {
            await apiService(token).removeFromWatchlist(animeId);
        } catch (err) {
            console.error("Failed to remove from watchlist:", err);
        }
    }, [token]);

    const handleRemoveFromFavorites = useCallback(async (animeId) => {
        if (!token) return;
        setFavorites(prev => prev.filter(item => item._id !== animeId));
        try {
            await apiService(token).removeFromFavorites(animeId);
        } catch (err) {
            console.error("Failed to remove from favorites:", err);
        }
    }, [token]);
    
    const handleProfileUpdate = useCallback(async (updates) => {
        if (!token || Object.keys(updates).length === 0) return;

        try {
            const result = await apiService(token).updateProfile(updates);

            if (result.success && result.user) {
                const updatedFields = {};
                if(result.user.username) updatedFields.username = result.user.username;
                if(result.user.profileImage) updatedFields.profileImage = result.user.profileImage;
                
                setProfile(prev => ({ ...prev, ...updatedFields }));
                updateUserInStore(updatedFields);
            } else {
                throw new Error(result.message || 'An error occurred during the update.');
            }
        } catch (error) {
            throw error;
        }
    }, [token, updateUserInStore]);

    const handleLogout = useCallback(async () => {
        try {
            if(token) await apiService(token).logout();
        } catch (err) {
            console.error("Logout API call failed:", err);
        } finally {
            useProfileStore.getState().logout();
            window.location.href = '/'; 
        }
    }, [token]);
    
    const handleNavClick = (id, href) => {
        if (href) {
            router.push(href);
            setIsMenuOpen(false);
            return;
        }

        if (id === 'settings-placeholder') {
           setIsEditModalOpen(true);
        } else {
            const element = document.getElementById(id);
            if (element) {
                const headerOffset = 80; 
                const elementPosition = element.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

                window.scrollTo({
                    top: offsetPosition,
                    behavior: "smooth"
                });
            }
        }
        setIsMenuOpen(false);
    };
    
    useEffect(() => {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) setActiveSection(entry.target.id);
            });
        }, { rootMargin: "-40% 0px -60% 0px" });

        const sections = document.querySelectorAll('section[id]');
        sections.forEach(section => observer.observe(section));
        return () => sections.forEach(section => observer.unobserve(section));
    }, [isLoading]);


    const navLinks = useMemo(() => [
        { id: 'home', label: 'Return Home', icon: Home, href: '/' },
        { id: 'profile', label: 'Profile', icon: User },
        { id: 'rewards', label: 'Rewards', icon: Award },
        { id: 'watchlist', label: 'Watchlist', icon: Video },
        { id: 'favorites', label: 'Favorites', icon: Heart },
        { id: 'recently-watched', label: 'Watch History', icon: History },
        { id: 'activity', label: 'Comments', icon: MessageSquare },
        { id: 'settings-placeholder', label: 'Settings', icon: Settings },
    ], []);
    
    if (!authChecked) return <div className="bg-[#0B0B0B] min-h-screen" />;
    if (!token) return <LoginRedirect />;
    
    const renderContent = () => {
        if (isLoading) {
            return (
                <>
                    <ProfileHeader profile={null} />
                    <div className="mt-8 space-y-8 divide-y divide-gray-800">
                        <RewardsSection isLoading={true} />
                        <ContentSection id="watchlist" title="My Watchlist" isLoading={true} />
                        <ContentSection id="favorites" title="My Favorites" isLoading={true} />
                        <ContentSection id="recently-watched" title="Watch History" isLoading={true} />
                        <ContentSection id="activity" title="Recent Comments" isLoading={true} />
                    </div>
                </>
            );
        }

        if (error) {
            return (
                <div className="py-10">
                    <ErrorComponent message={error} onRetry={fetchData} />
                </div>
            );
        }
        
        return (
             <>
                <ProfileHeader profile={profile} onEditClick={() => setIsEditModalOpen(true)} />
                <div className="mt-8 space-y-8 divide-y divide-gray-800">
                    <RewardsSection 
                        milestoneData={milestoneData} 
                        isLoading={isLoading}
                        onClaim={handleClaimReward}
                        claimingBadge={claiming} 
                        onApplyTag={handleApplyTag}
                        applyingTag={applyingTag}
                    />
                    <ContentSection id="watchlist" title="My Watchlist" data={watchlist} onRemove={handleRemoveFromWatchlist} isLoading={isLoading} onPlayClick={handleAnimeClick} />
                    <ContentSection id="favorites" title="My Favorites" data={favorites} onRemove={handleRemoveFromFavorites} isLoading={isLoading} onPlayClick={handleAnimeClick} />
                    <ContentSection id="recently-watched" title="Watch History" data={recentlyWatched} isLoading={isLoading} />
                    <ContentSection id="activity" title="Recent Comments" data={activity} isLoading={isLoading} />
                    <div id="settings-placeholder" className="scroll-mt-20 pt-8"></div>
                </div>
            </>
        );
    };

    return (
        <div className="bg-[#0B0B0B] min-h-screen text-gray-300 font-sans">
             <style jsx global>{`
                html { scroll-behavior: smooth; }
                .line-clamp-1 { display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
             `}</style>
             
            <Header onMenuClick={() => setIsMenuOpen(true)} onAnimeClick={handleAnimeClick} />

            <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col lg:flex-row gap-8">
                
                <div
                    className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-opacity ${
                        isMenuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
                    }`}
                    onClick={() => setIsMenuOpen(false)}
                    aria-hidden="true"
                ></div>

                {/* Desktop Sidebar */}
                <aside className="hidden lg:block w-64 flex-shrink-0 lg:sticky lg:top-24 lg:self-start">
                     <nav className="bg-[#18181B] h-full flex flex-col border-r border-gray-800 lg:border lg:rounded-xl p-3">
                        <ul className="space-y-1 flex-grow">
                            {navLinks.map(({ id, label, icon: Icon, href }) => (
                                <li key={id}>
                                    <button 
                                        onClick={() => handleNavClick(id, href)}
                                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                                            activeSection === id || (id === 'settings-placeholder' && isEditModalOpen)
                                            ? 'bg-[#E50914] text-white' 
                                            : 'text-gray-300 hover:bg-gray-700/50 hover:text-white'
                                        }`}
                                    >
                                        <Icon className="w-5 h-5" />
                                        <span>{label}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                        <div className="mt-auto">
                            <hr className="my-3 border-gray-700" />
                            <button
                                onClick={handleLogout}
                                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors text-red-400 hover:bg-red-900/50 hover:text-red-300"
                            >
                                <LogOut className="w-5 h-5" />
                                <span>Logout</span>
                            </button>
                        </div>
                     </nav>
                </aside>

                 {/* Mobile Sidebar */}
                <aside className={`fixed inset-y-0 right-0 z-50 w-64 flex-shrink-0 transform transition-transform duration-300 ease-in-out ${isMenuOpen ? 'translate-x-0' : 'translate-x-full'} lg:hidden`}>
                     <nav className="bg-[#18181B] h-full flex flex-col border-l border-gray-800 p-3">
                        <div className="flex justify-between items-center pb-2 mb-2 border-b border-gray-700">
                           <span className="text-lg font-semibold text-white ml-3">Menu</span>
                           <button onClick={() => setIsMenuOpen(false)} className="p-2 rounded-md hover:bg-gray-700/50">
                               <X className="w-5 h-5"/>
                           </button>
                        </div>
                        <ul className="space-y-1 flex-grow">
                            {navLinks.map(({ id, label, icon: Icon, href }) => (
                                <li key={id}>
                                    <button 
                                        onClick={() => handleNavClick(id, href)}
                                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                                            activeSection === id || (id === 'settings-placeholder' && isEditModalOpen)
                                            ? 'bg-[#E50914] text-white' 
                                            : 'text-gray-300 hover:bg-gray-700/50 hover:text-white'
                                        }`}
                                    >
                                        <Icon className="w-5 h-5" />
                                        <span>{label}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                        <div className="mt-auto">
                            <hr className="my-3 border-gray-700" />
                            <button
                                onClick={handleLogout}
                                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors text-red-400 hover:bg-red-900/50 hover:text-red-300"
                            >
                                <LogOut className="w-5 h-5" />
                                <span>Logout</span>
                            </button>
                        </div>
                     </nav>
                </aside>

                <main className="flex-1 min-w-0">
                    {renderContent()}
                </main>
            </div>
            
            {profile && <EditProfileModal 
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                profile={profile}
                token={token}
                onUpdate={handleProfileUpdate}
            />}
        </div>
    );
}
