"use client";
import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useProfileStore } from '@/lib/profileStore';
import Login from "../login/page";
import {
  User, Calendar, Trophy, Star, MessageCircle, Award, Activity, Heart,
  Bookmark, Settings, Edit3, Camera, Search, Loader2, AlertCircle,
  Grid, List, Filter, X, ChevronDown, TrendingUp, Clock, Eye
} from 'lucide-react';

// API Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://sakuratv-backend.onrender.com/api';

// --- Reusable Components ---

const Header = ({ onSearch, searchTerm, setSearchTerm }) => {
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onSearch) onSearch(searchTerm);
  };

  

  return (
    <header className="bg-black/50 backdrop-blur-sm sticky top-0 z-50 border-b border-gray-800">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        <div className="flex items-center gap-8">
          <Link href="/" className="text-2xl font-bold text-[#E50914] hover:text-red-400 transition-colors">
            sakuraTV
          </Link>
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/" className="text-gray-300 hover:text-white transition-colors">Home</Link>
            <Link href="/Search" className="text-gray-300 hover:text-white transition-colors">Browse</Link>
            <Link href="/my-profile" className="text-[#E50914] font-medium">Profile</Link>
          </nav>
        </div>
      </div>
    </header>
  );
};

const LoadingSpinner = ({ size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12'
  };
  return (
    <div className={`animate-spin rounded-full border-2 border-gray-300 border-t-[#E50914] ${sizeClasses[size]}`} />
  );
};

const Skeleton = ({ className }) => (
  <div className={`animate-pulse rounded-md bg-gray-700/50 ${className}`} />
);

const StatsCard = ({ icon: Icon, label, value, change, trend }) => (
  <div className="bg-[#18181B] border border-gray-700/30 rounded-xl p-6 hover:border-gray-600/50 transition-all duration-300">
    <div className="flex items-center justify-between mb-4">
      <div className="p-3 bg-[#E50914]/20 rounded-lg">
        <Icon className="w-6 h-6 text-[#E50914]" />
      </div>
      {trend && (
        <div className={`flex items-center gap-1 text-sm ${
          trend === 'up' ? 'text-green-400' : 'text-red-400'
        }`}>
          <TrendingUp className={`w-4 h-4 ${trend === 'down' ? 'rotate-180' : ''}`} />
          {change}
        </div>
      )}
    </div>
    <div className="text-2xl font-bold text-white mb-1">{value}</div>
    <div className="text-sm text-gray-400">{label}</div>
  </div>
);

const AnimeCard = ({ anime, onRemove, showRemove = false }) => {
  const router = useRouter();
  const [imageError, setImageError] = useState(false);

  return (
    <div className="group relative bg-[#18181B] rounded-xl overflow-hidden border border-gray-700/30 hover:border-gray-600/50 transition-all duration-300 hover:shadow-xl hover:shadow-black/20 transform hover:-translate-y-1">
      {/* Content */}
      <div className="aspect-[3/4] relative overflow-hidden">
        <Image
          src={imageError ? 'https://pub-7d8e69bbfabf406e86f8395cb88ece9e.r2.dev/869510ab-8dfd-45ce-8ad5-b9a3c68a7847.jpeg' : anime.image_url}
          alt={anime.title}
          layout="fill"
          className="object-cover transition-transform duration-500 group-hover:scale-110"
          onError={() => setImageError(true)}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        {/* The remove button is no longer here */}
        {anime.status && (
          <div className="absolute top-3 left-3">
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
              anime.status.toLowerCase().includes('airing')
                ? 'bg-green-600/90 text-white'
                : anime.status.toLowerCase().includes('finished')
                ? 'bg-blue-600/90 text-white'
                : 'bg-gray-600/90 text-white'
            }`}>
              {anime.status}
            </span>
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-bold text-white text-sm leading-tight mb-2 line-clamp-2 group-hover:text-[#E50914] transition-colors">
          {anime.title || anime.title_english || 'Unknown Title'}
        </h3>
        <div className="flex items-center justify-between mb-2">
          <span className="px-2 py-1 bg-gray-700/50 rounded text-xs text-gray-300">
            {anime.type || 'Unknown'} • {anime.episodes || '?'} eps
          </span>
          {anime.score && (
            <div className="flex items-center gap-1">
              <Star className="w-3 h-3 text-yellow-500" />
              <span className="text-yellow-500 font-semibold text-xs">{anime.score}</span>
            </div>
          )}
        </div>
        <div className="flex items-center justify-between text-xs text-gray-500">
          {anime.aired_from_year && <span>{anime.aired_from_year}</span>}
          {anime.studio && <span className="truncate">{anime.studio}</span>}
        </div>
      </div>

      {/* This overlay provides the navigation click. It sits on top of the content. */}
      <div
        className="absolute inset-0 cursor-pointer"
        onClick={() => router.push(`/anime-detail?id=${anime._id}`)}
      />

      {/* The remove button is now a sibling to the overlay. Because it comes after it in the DOM and has a z-index, it will be stacked on top. */}
      {showRemove && onRemove && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove(anime._id);
          }}
          className="absolute top-3 right-3 p-2 bg-red-600/80 backdrop-blur-sm rounded-full hover:bg-red-700/90 transition-colors opacity-0 group-hover:opacity-100 z-10"
          title="Remove from list"
        >
          <X className="w-4 h-4 text-white" />
        </button>
      )}
    </div>
  );
};

const ActivityFeed = ({ activities, loading }) => {
  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="bg-[#18181B] rounded-xl p-6 border border-gray-700/30">
            <div className="flex gap-4">
              <Skeleton className="w-10 h-10 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-4 w-3/4 mb-2" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!activities?.length) {
    return (
      <div className="text-center py-16 bg-[#18181B] rounded-xl border border-gray-700/30">
        <Activity className="w-16 h-16 text-gray-600 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-white mb-2">No Activity Yet</h3>
        <p className="text-gray-400">Start exploring and commenting to see your activity here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {activities.map((activity) => (
        <div key={activity._id} className="bg-[#18181B] rounded-xl p-6 border border-gray-700/30 hover:border-gray-600/50 transition-colors">
          <div className="flex items-start gap-4">
            <div className="p-2 bg-[#E50914]/20 rounded-lg">
              <MessageCircle className="w-5 h-5 text-[#E50914]" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="font-semibold text-white">You commented on</span>
                <Link
                  href={`/anime-detail?id=${activity.animeId?._id}`}
                  className="text-[#E50914] hover:text-red-400 font-medium"
                >
                  {activity.animeId?.title}
                </Link>
              </div>
              <p className="text-gray-300 mb-3 line-clamp-3">{activity.content}</p>
              <div className="flex items-center gap-4 text-sm text-gray-400">
                <div className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {formatTimeAgo(activity.createdAt)}
                </div>
                <div className="flex items-center gap-1">
                  <Heart className="w-4 h-4" />
                  {activity.likes?.length || 0} likes
                </div>
                <div className="flex items-center gap-1">
                  <MessageCircle className="w-4 h-4" />
                  {activity.replies?.length || 0} replies
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

const ChangeProfileImageModal = ({ isOpen, onClose, onImageSelect, currentImage }) => {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedImage, setSelectedImage] = useState(currentImage);

  useEffect(() => {
    const fetchImages = async () => {
      try {
        setLoading(true);
        const token = useProfileStore.getState().token;
        const response = await fetch(`${API_BASE_URL}/user/profile-images`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (!response.ok) {
          throw new Error('Failed to fetch profile images');
        }
        const data = await response.json();
        setImages(data.images);
      } catch (err) {
        console.error('Error fetching images:', err);
        setError('Failed to load images. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    if (isOpen) {
      fetchImages();
    }
  }, [isOpen]);

  const handleSave = () => {
    if (selectedImage) {
      onImageSelect(selectedImage);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-[#18181B] rounded-xl border border-gray-700/50 max-w-2xl w-full p-6 shadow-xl relative" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-4 right-4 p-2 bg-gray-800/50 rounded-full hover:bg-gray-700/50 transition-colors">
          <X className="w-5 h-5 text-gray-400" />
        </button>
        <h3 className="text-xl font-bold text-white mb-6">Choose a new Profile Image</h3>
        {loading ? (
          <div className="flex justify-center items-center h-48">
            <LoadingSpinner size="lg" />
          </div>
        ) : error ? (
          <div className="text-center text-red-400 py-12">
            {error}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-7 gap-4 max-h-80 overflow-y-auto custom-scrollbar">
              {images.map((img, index) => (
                <div
                  key={index}
                  className={`relative w-full aspect-square rounded-full overflow-hidden cursor-pointer transition-transform duration-200 hover:scale-105 ${selectedImage === img ? 'ring-4 ring-[#E50914]' : ''}`}
                  onClick={() => setSelectedImage(img)}
                >
                  <Image src={img} alt={`Profile avatar ${index + 1}`} layout="fill" objectFit="cover" />
                </div>
              ))}
            </div>
            <div className="mt-6 text-right">
              <button
                onClick={handleSave}
                className="px-6 py-2 bg-[#E50914] hover:bg-red-700 text-white font-semibold rounded-lg transition-colors disabled:opacity-50"
                disabled={!selectedImage || selectedImage === currentImage}
              >
                Save Changes
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// --- Helper Functions ---

const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

const formatTimeAgo = (dateString) => {
  if (!dateString) return 'N/A';
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now - date;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  return `${Math.floor(diffDays / 30)} months ago`;
};

const getUserDisplayTag = (user) => {
  if (!user) return { text: 'MEMBER', color: 'bg-gray-600' };
  if (user.role === 'admin') {
    return { text: 'ADMIN', color: 'bg-red-600' };
  }
  if (user.badges && user.badges.length > 0) {
    const latestBadge = user.badges[user.badges.length - 1];
    const badgeColors = {
      'Angelfish': 'bg-blue-500',
      'Crab': 'bg-orange-500',
      'Starfish': 'bg-yellow-500',
      'Dolphin': 'bg-teal-500',
    };
    return {
      text: latestBadge.toUpperCase(),
      color: badgeColors[latestBadge] || 'bg-gray-600'
    };
  }
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  if (user.createdAt && new Date(user.createdAt) > thirtyDaysAgo) {
    return { text: 'NEW MEMBER', color: 'bg-green-600' };
  }
  return { text: 'MEMBER', color: 'bg-gray-600' };
};

const getBadgeColor = (badgeName) => {
  const colors = {
    'New': 'bg-green-500',
    'Angelfish': 'bg-blue-500',
    'Crab': 'bg-orange-500',
    'Starfish': 'bg-yellow-500',
    'Dolphin': 'bg-teal-500',
    'Whale': 'bg-purple-500'
  };
  return colors[badgeName] || 'bg-gray-500';
};

// --- Main UserProfile Component ---

const UserProfile = () => {
  const { isLoggedIn, user, watchlist, favorites, fetchUserData, toggleFavorites, toggleWatchlist } = useProfileStore();
  const [activeTab, setActiveTab] = useState('overview');
  
  // State for data that can be loaded asynchronously
  const [recentActivities, setRecentActivities] = useState([]);
  const [rewardHistory, setRewardHistory] = useState([]);

  // Loading states for individual sections
  const [isProfileLoading, setIsProfileLoading] = useState(true);
  const [isActivityLoading, setIsActivityLoading] = useState(true);
  const [isRewardsLoading, setIsRewardsLoading] = useState(true);

  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [filteredFavorites, setFilteredFavorites] = useState([]);
  const [filteredWatchlist, setFilteredWatchlist] = useState([]);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);

  // API request helper
  const apiRequest = useCallback(async (endpoint, options = {}) => {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        'Authorization': `Bearer ${useProfileStore.getState().token}`,
        'Content-Type': 'application/json'
      },
      ...options
    });
    if (!response.ok) throw new Error(`API Error: ${response.status}`);
    return response.json();
  }, []);

  // Handle profile image update
  const handleImageSelect = useCallback(async (newImage) => {
      try {
          const response = await apiRequest('/user/profile-image', {
              method: 'PUT',
              body: JSON.stringify({ profileImage: newImage })
          });
          if (response.success) {
              useProfileStore.getState().setUser(response.user);
          }
      } catch (err) {
          console.error('Failed to update profile image:', err);
      }
  }, [apiRequest]);

  

  // EFFECT 1: Fetch core user data first. This will set the main loading state.
  useEffect(() => {
    const fetchCoreData = async () => {
      if (!isLoggedIn) {
        setIsProfileLoading(false);
        return;
      }
      try {
        setIsProfileLoading(true);
        setError(null);
        await fetchUserData(); // This fetches the main user profile, favorites, watchlist
      } catch (err) {
        console.error('Error fetching core user data:', err);
        setError('Failed to fetch user data. Please try again.');
      } finally {
        setIsProfileLoading(false);
      }
    };
    fetchCoreData();
  }, [isLoggedIn, fetchUserData]);

  // EFFECT 2: Fetch recent activity data after the core user profile is available
  useEffect(() => {
    const fetchActivity = async () => {
      if (!user) return; // Wait for the user object to be populated
      try {
        setIsActivityLoading(true);
        const activityResponse = await apiRequest('/user/activity');
        setRecentActivities(activityResponse.activity || []);
      } catch (err) {
        console.error('Error fetching activity:', err);
        // We can handle this gracefully without showing a full page error
        setRecentActivities([]);
      } finally {
        setIsActivityLoading(false);
      }
    };
    fetchActivity();
  }, [user, apiRequest]); // Trigger this effect when `user` changes

  // EFFECT 3: Fetch reward history after the core user profile is available
  useEffect(() => {
    const fetchRewards = async () => {
      if (!user) return; // Wait for the user object to be populated
      try {
        setIsRewardsLoading(true);
        const rewardResponse = await apiRequest('/user/reward-history');
        setRewardHistory(rewardResponse.rewardHistory || []);
      } catch (err) {
        console.error('Error fetching rewards:', err);
        setRewardHistory([]);
      } finally {
        setIsRewardsLoading(false);
      }
    };
    fetchRewards();
  }, [user, apiRequest]); // Trigger this effect when `user` changes


  // Filter favorites and watchlist based on search
  useEffect(() => {
    const filterAnime = (list) => {
      // FIX: First, filter out any null or undefined items from the list to prevent crashes.
      const validList = (list || []).filter(Boolean);
      
      if (!searchTerm) {
        return validList;
      }
      
      return validList.filter(anime =>
        anime.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        anime.title_english?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    };
    
    setFilteredFavorites(filterAnime(favorites));
    setFilteredWatchlist(filterAnime(watchlist));
  }, [favorites, watchlist, searchTerm]);

  const handleSearch = (term) => {
    setSearchTerm(term);
  };

  const handleRemoveFromFavorites = async (animeId) => {
    await toggleFavorites(animeId);
  };

  const handleRemoveFromWatchlist = async (animeId) => {
    await toggleWatchlist(animeId);
  };

  // Not logged in state
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] text-white">
        <Header />
        <div className="flex items-center justify-center min-h-[80vh]">
          <div className="text-center">
            <User className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h1 className="text-3xl font-bold mb-4">Please Login</h1>
            <p className="text-gray-400 mb-8">You need to be signed in to view your profile.</p>
          </div>
        </div>
      </div>
    );
  }

  // Initial loading state (only for core profile data)
  if (isProfileLoading || !user) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center">
        <div className="flex items-center gap-3">
          <LoadingSpinner size="lg" />
          <span className="text-gray-400 text-lg">Loading profile...</span>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Something went wrong</h2>
          <p className="text-gray-400 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-[#E50914] hover:bg-red-700 text-white px-6 py-2 rounded-lg transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const displayTag = getUserDisplayTag(user);
  const xpForNextLevel = 1000 * (user.level || 1);
  const progressToNextLevel = Math.min(100, ((user.xp || 0) / xpForNextLevel) * 100);

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #2d2d2d; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #555; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #777; }
        .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .line-clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
      `}</style>

      <Header onSearch={handleSearch} searchTerm={searchTerm} setSearchTerm={setSearchTerm} />

      {/* Enhanced Profile Hero Section */}
      <div className="bg-gradient-to-r from-[#E50914]/20 via-black/50 to-black border-b border-gray-800">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col lg:flex-row items-center lg:items-start gap-8">
            {/* Profile Picture */}
            <div className="relative">
              <div className="w-32 h-32 lg:w-40 lg:h-40 rounded-full bg-gradient-to-br from-[#E50914] to-red-800 flex items-center justify-center text-4xl font-bold border-4 border-gray-700/50">
                {user?.profileImage ? (
                  <Image src={user.profileImage} alt="Profile" width={160} height={160} className="w-full h-full rounded-full object-cover" />
                ) : (
                  user?.username?.charAt(0)?.toUpperCase() || '?'
                )}
              </div>
              <button
                className="absolute bottom-2 right-2 bg-[#E50914] hover:bg-red-700 p-3 rounded-full transition-colors shadow-lg"
                onClick={() => setIsImageModalOpen(true)}
              >
                <Camera className="w-5 h-5" />
              </button>
            </div>
            {/* User Info */}
            <div className="flex-1 text-center lg:text-left">
              <div className="flex flex-col lg:flex-row items-center gap-4 mb-4">
                <h1 className="text-3xl lg:text-4xl font-bold text-white">{user.username}</h1>
                <div className="flex items-center gap-3">
                  <span className={`px-4 py-2 rounded-full text-sm font-semibold ${displayTag.color}`}>
                    {displayTag.text}
                  </span>
                  <button className="p-2 hover:bg-gray-700/50 rounded-lg transition-colors">
                    <Edit3 className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap justify-center lg:justify-start items-center gap-6 text-gray-400 mb-6">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  <span>Joined {formatDate(user.createdAt)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5" />
                  <span>Level {user.level || 1}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Star className="w-5 h-5" />
                  <span>{user.xp || 0} XP</span>
                </div>
              </div>
              {/* XP Progress Bar */}
              <div className="mb-6">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-gray-400">Progress to Level {(user.level || 1) + 1}</span>
                  <span className="text-sm text-white font-semibold">{user.xp || 0}/{xpForNextLevel} XP</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-3">
                  <div
                    className="bg-gradient-to-r from-[#E50914] to-red-600 h-3 rounded-full transition-all duration-700 ease-out"
                    style={{ width: `${progressToNextLevel}%` }}
                  />
                </div>
              </div>
              {/* Enhanced Stats Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatsCard
                  icon={MessageCircle}
                  label="Comments"
                  value={user.totalComments || 0}
                  trend="up"
                  change="+12%"
                />
                <StatsCard
                  icon={Heart}
                  label="Favorites"
                  value={favorites?.length || 0}
                />
                <StatsCard
                  icon={Bookmark}
                  label="Watchlist"
                  value={watchlist?.length || 0}
                />
                <StatsCard
                  icon={Award}
                  label="Badges"
                  value={user.badges?.length || 0}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Navigation Tabs */}
      <div className="border-b border-gray-800 sticky top-16 bg-[#0B0B0B]/95 backdrop-blur-sm z-40">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex gap-1 overflow-x-auto custom-scrollbar">
            {[
              { id: 'overview', label: 'Overview', icon: User },
              { id: 'collection', label: 'My Collection', icon: Bookmark },
              { id: 'activity', label: 'Activity', icon: Activity },
              { id: 'achievements', label: 'Achievements', icon: Award },
              { id: 'settings', label: 'Settings', icon: Settings }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 py-4 px-6 border-b-2 font-medium text-sm transition-all duration-200 whitespace-nowrap ${
                  activeTab === id
                    ? 'border-[#E50914] text-[#E50914] bg-[#E50914]/10'
                    : 'border-transparent text-gray-400 hover:text-gray-300 hover:bg-gray-800/30'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </nav>
        </div>
      </div>
      {/* Tab Content */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-8">
              {/* Recent Activity */}
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                    <Activity className="w-6 h-6 text-[#E50914]" />
                    Recent Activity
                  </h2>
                  <Link href="#" className="text-[#E50914] hover:text-red-400 text-sm font-medium">
                    View All
                  </Link>
                </div>
                <ActivityFeed activities={recentActivities.slice(0, 5)} loading={isActivityLoading} />
              </div>
            </div>
            {/* Sidebar */}
            <div className="space-y-6">
              {/* Quick Stats */}
              <div className="bg-[#18181B] rounded-xl border border-gray-700/30 p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Quick Stats</h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Total XP</span>
                    <span className="text-[#E50914] font-semibold">{user.xp || 0}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Current Level</span>
                    <span className="text-white font-semibold">{user.level || 1}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Total Anime</span>
                    <span className="text-white font-semibold">{(favorites?.length || 0) + (watchlist?.length || 0)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Member Since</span>
                    <span className="text-white font-semibold">{formatDate(user.createdAt)}</span>
                  </div>
                </div>
              </div>
              {/* Badges */}
              <div className="bg-[#18181B] rounded-xl border border-gray-700/30 p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Badges</h3>
                {user.badges && user.badges.length > 0 ? (
                  <div className="flex flex-wrap gap-3">
                    {user.badges.map((badge, index) => (
                      <div key={index} className={`px-3 py-2 rounded-lg text-center ${getBadgeColor(badge)}`}>
                        <div className="text-xs font-semibold text-white">{badge}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-400 text-sm">No badges earned yet. Keep engaging to unlock achievements!</p>
                )}
              </div>
              {/* Recent Rewards */}
              <div className="bg-[#18181B] rounded-xl border border-gray-700/30 p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Recent Rewards</h3>
                {isRewardsLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                    <Skeleton className="h-4 w-3/4" />
                  </div>
                ) : rewardHistory && rewardHistory.length > 0 ? (
                  <div className="space-y-3">
                    {rewardHistory.slice(0, 5).map((reward, index) => (
                      <div key={index} className="flex justify-between items-center py-2 border-b border-gray-700/30 last:border-b-0">
                        <span className="text-sm text-gray-400">{reward.reason}</span>
                        <span className="text-sm font-semibold text-green-400">+{reward.amount} XP</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-400 text-sm">No rewards yet. Start commenting and engaging!</p>
                )}
              </div>
            </div>
          </div>
        )}
        {/* Collection Tab */}
        {activeTab === 'collection' && (
          <div className="space-y-8">
            {/* Tab Controls */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <h2 className="text-2xl font-bold text-white">My Collection</h2>
                {(filteredFavorites.length > 0 || filteredWatchlist.length > 0) && (
                  <span className="px-3 py-1 bg-[#E50914]/20 text-[#E50914] text-sm rounded-full">
                    {filteredFavorites.length + filteredWatchlist.length} anime
                  </span>
                )}
              </div>
              <div className="flex items-center gap-4">
                {/* View Toggle */}
                <div className="flex items-center bg-gray-800/50 rounded-lg p-1 border border-gray-600">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 rounded-md transition-colors ${
                      viewMode === 'grid' ? 'bg-[#E50914] text-white' : 'text-gray-400 hover:text-gray-200'
                    }`}
                    title="Grid View"
                  >
                    <Grid className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 rounded-md transition-colors ${
                      viewMode === 'list' ? 'bg-[#E50914] text-white' : 'text-gray-400 hover:text-gray-200'
                    }`}
                    title="List View"
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
            {/* Collection Sections */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              {/* Favorites Section */}
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <Heart className="w-5 h-5 text-[#E50914]" />
                    Favorites ({filteredFavorites.length})
                  </h3>
                  <Link href="/Search" className="text-[#E50914] hover:text-red-400 text-sm font-medium">
                    Find More
                  </Link>
                </div>
                {filteredFavorites.length > 0 ? (
                  <div className={`grid gap-4 ${
                    viewMode === 'grid'
                      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3'
                      : 'grid-cols-1'
                  }`}>
                    {filteredFavorites.slice(0, 12).map(anime => (
                      <AnimeCard
                        key={anime._id}
                        anime={anime}
                        onRemove={handleRemoveFromFavorites}
                        showRemove={true}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-[#18181B] rounded-xl border border-gray-700/30">
                    <Heart className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">No Favorites Yet</h3>
                    <p className="text-gray-400 mb-4">Start adding anime to your favorites to see them here.</p>
                    <Link
                      href="/Search"
                      className="inline-flex items-center gap-2 px-6 py-3 bg-[#E50914] hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
                    >
                      <Search className="w-4 h-4" />
                      Browse Anime
                    </Link>
                  </div>
                )}
              </div>
              {/* Watchlist Section */}
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <Bookmark className="w-5 h-5 text-[#E50914]" />
                    Watchlist ({filteredWatchlist.length})
                  </h3>
                  <Link href="/Search" className="text-[#E50914] hover:text-red-400 text-sm font-medium">
                    Find More
                  </Link>
                </div>
                {filteredWatchlist.length > 0 ? (
                  <div className={`grid gap-4 ${
                    viewMode === 'grid'
                      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3'
                      : 'grid-cols-1'
                  }`}>
                    {filteredWatchlist.slice(0, 12).map(anime => (
                      <AnimeCard
                        key={anime._id}
                        anime={anime}
                        onRemove={handleRemoveFromWatchlist}
                        showRemove={true}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-[#18181B] rounded-xl border border-gray-700/30">
                    <Bookmark className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">No Watchlist Items</h3>
                    <p className="text-gray-400 mb-4">Add anime to your watchlist to keep track of what you want to watch.</p>
                    <Link
                      href="/Search"
                      className="inline-flex items-center gap-2 px-6 py-3 bg-[#E50914] hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
                    >
                      <Search className="w-4 h-4" />
                      Browse Anime
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        {/* Activity Tab */}
        {activeTab === 'activity' && (
          <div>
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                <Activity className="w-6 h-6 text-[#E50914]" />
                Activity History
              </h2>
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <Eye className="w-4 h-4" />
                {recentActivities.length} activities
              </div>
            </div>
            <ActivityFeed activities={recentActivities} loading={isActivityLoading} />
          </div>
        )}
        {/* Achievements Tab */}
        {activeTab === 'achievements' && (
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                <Award className="w-6 h-6 text-[#E50914]" />
                Achievements & Milestones
              </h2>
            </div>
            {/* Progress Overview */}
            <div className="bg-[#18181B] rounded-xl border border-gray-700/30 p-8">
              <h3 className="text-xl font-semibold text-white mb-6">Current Progress</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
                <div className="bg-[#E50914]/10 border border-[#E50914]/20 rounded-lg p-6">
                  <div className="text-3xl font-bold text-[#E50914] mb-2">{user.xp || 0}</div>
                  <div className="text-sm text-gray-400">Total XP Earned</div>
                </div>
                <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-6">
                  <div className="text-3xl font-bold text-yellow-500 mb-2">{user.level || 1}</div>
                  <div className="text-sm text-gray-400">Current Level</div>
                </div>
                <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-6">
                  <div className="text-3xl font-bold text-purple-500 mb-2">{user.badges?.length || 0}</div>
                  <div className="text-sm text-gray-400">Badges Earned</div>
                </div>
              </div>
            </div>
            {/* Achievement Milestones */}
            <div>
              <h3 className="text-xl font-semibold text-white mb-6">Achievement Milestones</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  { name: 'New', threshold: 0, requirement: "Welcome to sakuraTV!", color: 'bg-green-600', icon: '🎉' },
                  { name: 'Angelfish', threshold: 500, requirement: 'Earn 500 XP', color: 'bg-blue-500', icon: '🐠' },
                  { name: 'Crab', threshold: 1500, requirement: 'Earn 1,500 XP', color: 'bg-orange-500', icon: '🦀' },
                  { name: 'Starfish', threshold: 3000, requirement: 'Earn 3,000 XP', color: 'bg-yellow-500', icon: '⭐' },
                  { name: 'Dolphin', threshold: 5000, requirement: 'Earn 5,000 XP', color: 'bg-teal-500', icon: '🐬' },
                  { name: 'Whale', threshold: 10000, requirement: 'Earn 10,000 XP', color: 'bg-purple-500', icon: '🐋' }
                ].map((milestone) => {
                  const isEarned = user.badges?.includes(milestone.name);
                  const progress = milestone.threshold > 0 ? Math.min(100, ((user.xp || 0) / milestone.threshold) * 100) : 100;
                  return (
                    <div
                      key={milestone.name}
                      className={`border rounded-xl p-6 text-center transition-all duration-300 ${
                        isEarned
                          ? 'bg-gradient-to-br from-green-900/20 to-green-800/10 border-green-700/50 shadow-lg shadow-green-900/20'
                          : 'bg-[#18181B] border-gray-700/30 hover:border-gray-600/50'
                      }`}
                    >
                      <div className="text-4xl mb-3">{milestone.icon}</div>
                      <h4 className="font-bold text-lg text-white mb-2">{milestone.name}</h4>
                      <p className="text-sm text-gray-400 mb-4">{milestone.requirement}</p>
                      {isEarned ? (
                        <div className="bg-green-600 text-white px-4 py-2 rounded-full text-sm font-semibold">
                          Earned ✓
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="bg-gray-700 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full transition-all duration-500 ${milestone.color}`}
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <div className="text-xs text-gray-400">
                            {user.xp || 0}/{milestone.threshold} XP
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div className="max-w-2xl space-y-8">
            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
              <Settings className="w-6 h-6 text-[#E50914]" />
              Profile Settings
            </h2>
            <div className="bg-[#18181B] rounded-xl border border-gray-700/30 p-8">
              <h3 className="text-lg font-semibold text-white mb-6">Account Information</h3>
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Username</label>
                  <input
                    type="text"
                    value={user?.username || ''}
                    className="w-full bg-gray-800/50 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#E50914] focus:border-transparent text-white"
                    readOnly
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Email</label>
                  <input
                    type="email"
                    value={user?.email || ''}
                    className="w-full bg-gray-800/50 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#E50914] focus:border-transparent text-white"
                    readOnly
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Member Since</label>
                  <input
                    type="text"
                    value={formatDate(user?.createdAt)}
                    className="w-full bg-gray-800/50 border border-gray-600 rounded-lg px-4 py-3 text-white"
                    readOnly
                  />
                </div>
              </div>
              <div className="mt-8 pt-6 border-t border-gray-700/50">
                <h4 className="text-lg font-semibold text-white mb-4">Preferences</h4>
                <div className="space-y-4">
                  <label className="flex items-center gap-3">
                    <input type="checkbox" className="w-4 h-4 text-[#E50914] bg-gray-800 border-gray-600 rounded focus:ring-[#E50914]" />
                    <span className="text-gray-300">Email notifications for new replies</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input type="checkbox" className="w-4 h-4 text-[#E50914] bg-gray-800 border-gray-600 rounded focus:ring-[#E50914]" />
                    <span className="text-gray-300">Weekly anime recommendations</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input type="checkbox" className="w-4 h-4 text-[#E50914] bg-gray-800 border-gray-600 rounded focus:ring-[#E50914]" defaultChecked />
                    <span className="text-gray-300">Show profile publicly</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      <ChangeProfileImageModal
        isOpen={isImageModalOpen}
        onClose={() => setIsImageModalOpen(false)}
        onImageSelect={handleImageSelect}
        currentImage={user?.profileImage}
      />
    </div>
  );
};
 
export default UserProfile;
