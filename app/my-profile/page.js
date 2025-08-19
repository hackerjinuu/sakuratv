"use client";
import React, { useState, useEffect } from 'react';
import {
  User, Calendar, Trophy, Star, MessageCircle, Award, Activity, Heart,
  Bookmark, Settings, Edit3, Camera, Search, Loader2, AlertCircle
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useProfileStore, apiRequest } from '@/lib/profileStore'; // Correct import
import { cn } from '@/lib/utils'; // Correct import
import Header from '@/components/Header'; // New shared Header component

// Helper functions (kept local as they are specific to this page)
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

const getBadgeColor = (badgeName) => {
  const colors = {
    'New': 'bg-green-500',
    'Angelfish': 'bg-blue-500',
    'Crab': 'bg-orange-500',
    'Starfish': 'bg-yellow-500',
    'Dolphin': 'bg-teal-500'
  };
  return colors[badgeName] || 'bg-gray-500';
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


// Main UserProfile Component
const UserProfile = () => {
  const { isLoggedIn, user, watchlist, favorites, fetchUserData } = useProfileStore();
  const [activeTab, setActiveTab] = useState('overview');
  const [recentActivities, setRecentActivities] = useState([]);
  const [rewardHistory, setRewardHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      // Don't fetch if not logged in
      if (!isLoggedIn) {
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        setError(null);
        
        // Use the centralized store function to get user data
        await fetchUserData();

        const [activityResponse, rewardResponse] = await Promise.all([
          apiRequest('/user/activity'),
          apiRequest('/user/reward-history')
        ]);
        
        setRecentActivities(activityResponse.activity || []);
        setRewardHistory(rewardResponse.rewardHistory || []);
      } catch (err) {
        console.error('Error fetching user data:', err);
        setError('Failed to fetch user data. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [isLoggedIn, fetchUserData]); // Depend on isLoggedIn and fetchUserData

  // Not logged in
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-black text-white">
        <Header />
        <div className="flex items-center justify-center min-h-[80vh]">
          <div className="text-center">
            <h1 className="text-3xl font-bold mb-4">Please Login</h1>
            <p className="text-gray-400 mb-8">You need to be signed in to view your profile.</p>
            {/* The Login button is now handled by the Header component */}
          </div>
        </div>
      </div>
    );
  }

  // Loading state
  if (loading || !user) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="animate-spin w-12 h-12 text-red-500" />
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Something went wrong</h2>
          <p className="text-gray-400 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-red-500 hover:bg-red-600 text-white px-6 py-2 rounded-lg transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }
  
  const displayTag = getUserDisplayTag(user);
  
  // XP to next level calculation (simplified for display)
  const xpForNextLevel = 1000 * (user.level || 1);
  const progressToNextLevel = Math.min(100, ((user.xp || 0) / xpForNextLevel) * 100);

  return (
    <div className="min-h-screen bg-black text-white">
      <Header />
      
      {/* Profile Header */}
      <div className="bg-gradient-to-r from-red-900/20 to-black border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
            {/* Profile Picture */}
            <div className="relative">
              <div className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-gradient-to-br from-red-600 to-red-800 flex items-center justify-center text-3xl font-bold">
                {user?.profileImage ? (
                  <img src={user.profileImage} alt="Profile" className="w-full h-full rounded-full object-cover" />
                ) : (
                  user?.username?.charAt(0)?.toUpperCase() || '?'
                )}
              </div>
              <button className="absolute bottom-0 right-0 bg-red-600 hover:bg-red-700 p-2 rounded-full transition-colors">
                <Camera className="w-4 h-4" />
              </button>
            </div>

            {/* User Info */}
            <div className="flex-1 text-center md:text-left">
              <div className="flex flex-col md:flex-row items-center gap-3 mb-3">
                <h1 className="text-2xl md:text-3xl font-bold">{user.username}</h1>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${displayTag.color}`}>
                  {displayTag.text}
                </span>
                <button className="p-2 hover:bg-red-900/30 rounded-lg transition-colors">
                  <Edit3 className="w-4 h-4" />
                </button>
              </div>
              
              <div className="flex flex-wrap justify-center md:justify-start items-center gap-4 text-gray-400 mb-4">
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span>Joined {formatDate(user.createdAt)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Trophy className="w-4 h-4" />
                  <span>Level {user.level || 1}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4" />
                  <span>{user.xp || 0} XP</span>
                </div>
              </div>
              
              {/* XP Progress Bar */}
              <div className="w-full bg-gray-700 rounded-full h-2.5 mb-2">
                  <div
                      className="bg-red-500 h-2.5 rounded-full transition-all duration-500 ease-in-out"
                      style={{ width: `${progressToNextLevel}%` }}
                  ></div>
              </div>
              <p className="text-xs text-gray-400 text-center md:text-left">
                  {user.xp || 0}/{xpForNextLevel} XP to Level {(user.level || 1) + 1}
              </p>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
                {[
                  { label: 'Comments', value: user.totalComments || 0 },
                  { label: 'Replies', value: user.totalReplies || 0 },
                  { label: 'Favorites', value: favorites?.length || 0 },
                  { label: 'Watchlist', value: watchlist?.length || 0 }
                ].map((stat, index) => (
                  <div key={index} className="bg-gray-900/50 border border-red-900/30 rounded-lg p-3 text-center">
                    <div className="text-lg font-bold text-red-400">{stat.value}</div>
                    <div className="text-xs text-gray-400">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4">
          <nav className="flex gap-8 overflow-x-auto">
            {[
              { id: 'overview', label: 'Overview', icon: User },
              { id: 'activity', label: 'Activity', icon: Activity },
              { id: 'collection', label: 'Collection', icon: Bookmark },
              { id: 'achievements', label: 'Achievements', icon: Award },
              { id: 'settings', label: 'Settings', icon: Settings }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 py-4 px-2 border-b-2 font-medium text-sm transition-colors whitespace-nowrap ${
                  activeTab === id
                    ? 'border-red-500 text-red-400'
                    : 'border-transparent text-gray-400 hover:text-gray-300'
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
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <div className="bg-gray-900 rounded-lg p-6">
                <h3 className="text-lg font-semibold mb-4">Recent Activity</h3>
                <div className="space-y-3">
                  {recentActivities.slice(0, 5).map((activity) => (
                    <div key={activity._id} className="flex items-start gap-3 p-3 bg-black/50 rounded-lg">
                      <MessageCircle className="w-5 h-5 text-red-400 mt-0.5" />
                      <div>
                        <p className="text-sm">
                          Commented on <span className="text-red-400">{activity.animeId?.title}</span>
                        </p>
                        <p className="text-xs text-gray-400 mt-1">{formatTimeAgo(activity.createdAt)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              {/* Badges */}
              <div className="bg-gray-900 rounded-lg p-6">
                <h3 className="text-lg font-semibold mb-4">Badges</h3>
                <div className="flex flex-wrap gap-3">
                  {user.badges?.map((badge, index) => (
                    <div key={index} className={`${getBadgeColor(badge)} rounded-lg p-3 text-center`}>
                      <div className="text-xs font-semibold">{badge}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Rewards */}
              <div className="bg-gray-900 rounded-lg p-6">
                <h3 className="text-lg font-semibold mb-4">Recent Rewards</h3>
                <div className="space-y-2">
                  {rewardHistory.slice(0, 5).map((reward, index) => (
                    <div key={index} className="flex justify-between items-center py-2">
                      <span className="text-sm text-gray-400">{reward.reason}</span>
                      <span className="text-sm font-semibold text-green-400">+{reward.amount} XP</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Activity Tab */}
        {activeTab === 'activity' && (
          <div>
            <h2 className="text-2xl font-bold mb-6">Activity History</h2>
            <div className="space-y-4">
              {recentActivities.map((activity) => (
                <div key={activity._id} className="bg-gray-900 rounded-lg p-6">
                  <div className="flex items-start gap-4">
                    <MessageCircle className="w-6 h-6 text-red-400 mt-1" />
                    <div>
                      <h3 className="font-semibold mb-2">Comment on {activity.animeId?.title}</h3>
                      <p className="text-gray-300 mb-3">{activity.content}</p>
                      <div className="flex items-center gap-4 text-sm text-gray-400">
                        <span>{formatTimeAgo(activity.createdAt)}</span>
                        <span>{activity.likes?.length || 0} likes</span>
                        <span>{activity.replies?.length || 0} replies</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Collection Tab */}
        {activeTab === 'collection' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Favorites */}
            <div>
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <Heart className="w-6 h-6 text-red-400" />
                Favorites ({favorites?.length || 0})
              </h2>
              <div className="grid grid-cols-2 gap-4">
                {favorites.slice(0, 8).map((anime) => (
                  <div key={anime._id} className="bg-gray-900 rounded-lg overflow-hidden hover:bg-gray-800 transition-colors">
                    <img
                      src={anime.image_url} 
                      alt={anime.title}
                      className="w-full h-48 object-cover"
                    />
                    <div className="p-3">
                      <h3 className="font-semibold text-sm truncate">{anime.title}</h3>
                      <p className="text-xs text-gray-400">{anime.type} • {anime.episodes} episodes</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Watchlist */}
            <div>
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <Bookmark className="w-6 h-6 text-red-400" />
                Watchlist ({watchlist?.length || 0})
              </h2>
              <div className="grid grid-cols-2 gap-4">
                {watchlist.slice(0, 8).map((anime) => (
                  <div key={anime._id} className="bg-gray-900 rounded-lg overflow-hidden hover:bg-gray-800 transition-colors">
                    <img 
                      src={anime.image_url} 
                      alt={anime.title}
                      className="w-full h-48 object-cover"
                    />
                    <div className="p-3">
                      <h3 className="font-semibold text-sm truncate">{anime.title}</h3>
                      <p className="text-xs text-gray-400">{anime.type} • {anime.episodes} episodes</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Achievements Tab */}
        {activeTab === 'achievements' && (
          <div>
            <h2 className="text-2xl font-bold mb-6">Achievements & Milestones</h2>
            
            <div className="bg-gray-900 rounded-lg p-6 mb-8">
              <h3 className="text-lg font-semibold mb-4">Current Progress</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                <div>
                  <div className="text-3xl font-bold text-red-400">{user.xp || 0}</div>
                  <div className="text-sm text-gray-400">Total XP</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-red-400">{user.level || 1}</div>
                  <div className="text-sm text-gray-400">Level</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-red-400">{user.badges?.length || 0}</div>
                  <div className="text-sm text-gray-400">Badges Earned</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { name: 'New', threshold: 0, requirement: "Let's Go", color: 'bg-green-600' },
                { name: 'Angelfish', threshold: 500, requirement: '500 XP', color: 'bg-blue-500' },
                { name: 'Crab', threshold: 1500, requirement: '1,500 XP', color: 'bg-orange-500' },
                { name: 'Starfish', threshold: 3000, requirement: '3,000 XP', color: 'bg-yellow-500' },
                { name: 'Dolphin', threshold: 5000, requirement: '5,000 XP', color: 'bg-teal-500' }
              ].map((milestone) => (
                <div 
                  key={milestone.name} 
                  className={cn("border rounded-lg p-6 text-center",
                    user.badges?.includes(milestone.name)
                      ? 'bg-green-900/20 border-green-700/50'
                      : 'bg-gray-900 border-gray-700'
                  )}
                >
                  <h3 className="font-bold text-lg mb-2">{milestone.name}</h3>
                  <p className="text-sm text-gray-400 mb-3">{milestone.requirement}</p>
                  
                  {user.badges?.includes(milestone.name) ? (
                    <div className="bg-green-600 text-white px-3 py-1 rounded-full text-xs font-semibold">
                      Earned ✓
                    </div>
                  ) : (
                    <div className="bg-gray-700 text-gray-300 px-3 py-1 rounded-full text-xs">
                      {milestone.threshold} XP Required
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold mb-6">Settings</h2>
            
            <div className="bg-gray-900 rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-4">Profile Settings</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Username</label>
                  <input 
                    type="text" 
                    value={user?.username || ''}
                    className="w-full bg-black border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-red-500"
                    readOnly
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Email</label>
                  <input 
                    type="email" 
                    value={user?.email || ''}
                    className="w-full bg-black border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-red-500"
                    readOnly
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserProfile;

