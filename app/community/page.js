'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
    Crown, Shield, Star, Award, TrendingUp, User, Settings,
    LogOut, Loader2, BarChart, MessageSquare, Users, Activity,
    Heart, Bookmark, Eye, ChevronRight, Search, AlertTriangle
} from 'lucide-react';
// Import the shared apiRequest function from the store
import { useProfileStore, apiRequest } from '@/lib/profileStore';
import Login from '../login/page';

// --- UI Components ---

// Corrected Header Component to match the home page layout
const Header = () => {
  return (
    <header className="bg-black/50 backdrop-blur-sm sticky top-0 z-50 border-b border-gray-800">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        <div className="flex items-center gap-8">
          <Link href="/" className="text-2xl font-bold text-[#E50914] hover:text-red-400 transition-colors">
            sakuraTV
          </Link>
          {/* Main navigation links */}
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/" className="text-gray-300 hover:text-white transition-colors">Home</Link>
            <Link href="/anime-list" className="text-gray-300 hover:text-white transition-colors">Browse</Link>
            <Link href="/my-profile" className="text-gray-300 hover:text-white transition-colors">Profile</Link>
          </nav>
        </div>

        {/* Action links/icons on the right */}
        <div className="flex items-center gap-4">
          {/* Active "Community" link with the correct styling */}
          <Link href="/community" className="text-[#E50914] font-medium">
            Community
          </Link>
          <Link href="/anime-list" className="text-gray-400 hover:text-white p-2 rounded-md hover:bg-gray-700/50 transition-colors">
            <Search className="w-5 h-5" />
          </Link>
          <Login />
        </div>
      </div>
    </header>
  );
};

const RewardBadge = ({ title, icon, requirement, isCompleted = false, progress = 0, index, totalMilestones }) => (
    <div className="flex flex-col items-center text-center relative">
        {index < totalMilestones - 1 && (
            <div className="absolute top-8 left-1/2 w-full h-0.5 bg-gray-600 z-0">
                <div
                    className="h-full bg-gradient-to-r from-red-600 to-red-500 transition-all duration-500"
                    style={{ width: isCompleted ? '100%' : `${progress}%` }}
                ></div>
            </div>
        )}
        <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-2 border-2 transition-all duration-300 relative z-10 ${
            isCompleted
                ? 'bg-red-600 border-red-500 text-white shadow-lg shadow-red-500/50'
                : progress > 0
                    ? 'bg-red-700 border-red-600 text-white shadow-md shadow-red-600/30'
                    : 'bg-gray-800 border-gray-600 text-gray-400'
        }`}>
            <span className="text-2xl">{icon}</span>
            {isCompleted && (
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-black flex items-center justify-center">
                    <span className="text-xs">✓</span>
                </div>
            )}
        </div>
        <p className="text-sm font-medium text-white mb-1">{title}</p>
        <div className="text-xs text-gray-400">
            <span>{requirement}</span>
        </div>
        {isCompleted && (
            <div className="mt-1 px-2 py-0.5 bg-green-900/50 text-green-300 text-xs rounded-full border border-green-600/50">
                Achieved!
            </div>
        )}
    </div>
);

const ActivityItem = ({ activity }) => (
    <div className="flex items-start gap-3 p-4 bg-black/40 rounded-2xl border border-red-900/30 hover:border-red-800/50 transition-colors">
        <MessageSquare className="w-5 h-5 text-red-400 mt-1 flex-shrink-0" />
        <div className="flex-1 min-w-0">
            <p className="text-sm text-gray-400 mb-2">
                <Link href={`/my-profile`} className="text-white font-semibold hover:text-red-400 transition-colors">{activity.userId?.username || 'A user'}</Link> commented on <Link href={`/anime-detail?id=${activity.animeId?._id}`} className="text-white font-semibold hover:text-red-400 transition-colors">{activity.animeId?.title || 'an anime'}</Link>
            </p>
            <div className="text-sm text-gray-200 p-3 bg-black/30 border-l-2 border-red-500 rounded-r-lg italic">
                &quot;{activity.content}&quot;
            </div>
            <p className="text-xs text-gray-500 mt-2">
                {new Date(activity.createdAt).toLocaleString()}
            </p>
        </div>
    </div>
);


// --- Main Page Component ---

const CommunityProfilePage = () => {
    const { user: storeUser, isLoggedIn, favorites, watchlist } = useProfileStore();
    const [profileData, setProfileData] = useState(null);
    const [activities, setActivities] = useState([]);
    const [watchlistDetails, setWatchlistDetails] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!isLoggedIn || !storeUser?.id) {
            setIsLoading(false);
            return;
        }

        const fetchData = async () => {
            setIsLoading(true);
            setError(null);
            try {
                // Fetch REAL data using the shared apiRequest function.
                const [profileResult, activityResult, watchlistResult] = await Promise.all([
                    apiRequest(`/user/${storeUser.id}/milestone-progress`),
                    apiRequest(`/community/activity`), // CORRECTED: Fetching global community activity
                    apiRequest('/user/watchlist')
                ]);

                // Update the component's state with the real data from the API
                setProfileData(profileResult);
                setActivities(activityResult.activity || []);
                setWatchlistDetails(watchlistResult.watchlist || []);

            } catch (err) {
                console.error("Error fetching community page data:", err);
                setError(err.message || "An unexpected error occurred while loading the profile.");
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [isLoggedIn, storeUser?.id]);

    // Loading State
    if (isLoading) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center">
                <Loader2 className="w-16 h-16 text-red-500 animate-spin" />
            </div>
        );
    }

    // Not Logged In State
    if (!isLoggedIn) {
        return (
            <div className="min-h-screen bg-black text-white">
                <Header />
                <div className="container mx-auto text-center py-20">
                    <h1 className="text-4xl font-bold mb-4">Join the Community</h1>
                    <p className="text-gray-400 mb-8">Log in to view your profile and track your progress.</p>
                    <div className="flex justify-center">
                       <Login />
                    </div>
                </div>
            </div>
        );
    }

    // Error State
    if (error || !profileData) {
        return (
            <div className="min-h-screen bg-black text-white">
                <Header />
                <div className="flex items-center justify-center text-center h-[calc(100vh-4rem)]">
                    <div>
                        <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                        <h2 className="text-2xl font-bold mb-2">Failed to Load Profile</h2>
                        <p className="text-gray-400 max-w-md">{error || 'An unknown error occurred.'}</p>
                    </div>
                </div>
            </div>
        );
    }

    const { user, milestones, earnedBadges, nextMilestone, progressToNext } = profileData;

    const stats = [
        { icon: MessageSquare, label: 'Comments', value: user.totalComments || 0, color: 'blue' },
        { icon: MessageSquare, label: 'Replies', value: user.totalReplies || 0, color: 'green' },
        { icon: Heart, label: 'Favorites', value: favorites.length, color: 'red' },
        { icon: Bookmark, label: 'Watchlist', value: watchlist.length, color: 'purple' }
    ];

    const userInitial = storeUser.username ? storeUser.username[0].toUpperCase() : 'U';

    return (
        <div className="min-h-screen bg-black text-white overflow-x-hidden">
            <Header />
            <div className="relative">
                <div className="relative min-h-screen">
                    {/* Background Image and Overlays */}
                    <div
                        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
                        style={{
                            backgroundImage: `url(${storeUser.profileImage || `https://pub-7d8e69bbfabf406e86f8395cb88ece9e.r2.dev/869510ab-8dfd-45ce-8ad5-b9a3c68a7847.jpeg`})`
                        }}
                    >
                        <div className="absolute inset-0 bg-black/85"></div>
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent"></div>
                        <div className="absolute inset-0 bg-gradient-radial from-red-900/20 via-transparent to-black/60"></div>
                    </div>

                    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                        {/* Profile Header Section */}
                        <div className="text-center mb-16">
                            <h1 className="text-5xl md:text-7xl font-bold mb-8 bg-gradient-to-r from-white via-red-200 to-white bg-clip-text text-transparent">
                                Hi! I&apos;m<br />
                                <span className="text-red-400">{user.username}</span>
                            </h1>
                            <div className="flex justify-center items-center gap-16 mb-12">
                                <div className="text-center">
                                    <div className="relative mb-6">
                                        <Image
                                            src={storeUser.profileImage || `https://pub-7d8e69bbfabf406e86f8395cb88ece9e.r2.dev/869510ab-8dfd-45ce-8ad5-b9a3c68a7847.jpeg`}
                                            alt={user.username || 'User profile picture'}
                                            width={80}
                                            height={80}
                                            className="w-20 h-20 rounded-full border-3 border-red-600/50 object-cover mx-auto shadow-xl shadow-red-900/50"
                                        />
                                    </div>
                                    <p className="text-white font-semibold text-lg mb-2">{user.username}</p>
                                    {/* UPDATED: Special badge for admins */}
                                    {storeUser?.role === 'admin' ? (
                                        <div className="inline-flex items-center gap-1 bg-red-600/80 text-white px-2 py-0.5 rounded-full text-xs font-bold mb-1">
                                            <Shield size={12} />
                                            <span>ADMIN</span>
                                        </div>
                                    ) : user.nameTag && (
                                        <p className="text-red-300 text-sm mb-1">{user.nameTag}</p>
                                    )}
                                    <p className="text-gray-300 text-sm">XP: <span className="font-semibold">{user.xp}</span></p>
                                    <p className="text-gray-500 text-xs mt-2">Joined: {new Date(user.joinedDate).toLocaleDateString()}</p>
                                </div>
                            </div>

                            {/* Milestones/Badges Section */}
                            <div className="mb-16">
                                <div className="flex justify-center items-center space-x-4 sm:space-x-8 max-w-4xl mx-auto overflow-x-auto pb-4">
                                    {milestones.map((milestone, index) => (
                                        <RewardBadge
                                            key={milestone.name}
                                            title={milestone.name}
                                            icon={milestone.icon}
                                            requirement={milestone.requirement}
                                            isCompleted={earnedBadges.includes(milestone.name)}
                                            progress={nextMilestone?.name === milestone.name ? progressToNext : 0}
                                            index={index}
                                            totalMilestones={milestones.length}
                                        />
                                    ))}
                                </div>
                            </div>

                            {/* Stats Section */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 mb-12 max-w-3xl mx-auto">
                                {stats.map(({ icon: Icon, label, value, color }) => (
                                    <div key={label} className={`text-center p-4 sm:p-6 bg-black/40 rounded-2xl border border-red-900/30 backdrop-blur-sm hover:bg-black/60 transition-all duration-300`}>
                                        <Icon className={`w-6 h-6 sm:w-8 sm:h-8 text-${color}-400 mx-auto mb-3`} />
                                        <p className="text-xl sm:text-2xl font-bold text-white mb-1">{value}</p>
                                        <p className="text-xs sm:text-sm text-gray-400">{label}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Main Content Grid */}
                        <div className="grid lg:grid-cols-3 gap-12">
                            {/* Watchlist Section */}
                            <div className="lg:col-span-2">
                                <h2 className="text-3xl font-bold text-white mb-8">Watch List</h2>
                                <div className="bg-black/50 rounded-3xl p-6 sm:p-8 border border-red-900/30 min-h-[300px] backdrop-blur-sm">
                                    {watchlistDetails.length > 0 ? (
                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                                            {watchlistDetails.slice(0, 8).map(item => (
                                                <Link href={`/anime-detail?id=${item.animeId?._id}`} key={item.animeId?._id} className="group">
                                                    <Image
                                                        src={item.animeId?.image_url || 'https://pub-7d8e69bbfabf406e86f8395cb88ece9e.r2.dev/869510ab-8dfd-45ce-8ad5-b9a3c68a7847.jpeg'}
                                                        alt={item.animeId?.title || 'Anime poster'}
                                                        width={200}
                                                        height={300}
                                                        className="w-full aspect-[2/3] object-cover rounded-lg border-2 border-transparent group-hover:border-red-500 transition-all duration-300"
                                                    />
                                                    <p className="text-xs text-center mt-2 text-gray-300 group-hover:text-white truncate">{item.animeId?.title}</p>
                                                </Link>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-center h-full">
                                            <p className="text-gray-400 text-xl">Watch List is empty.</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Activities Section */}
                            <div className="lg:col-span-1">
                                <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                                    <Activity className="text-red-400" />
                                    Latest Activities
                                </h2>
                                <div className="space-y-4">
                                    {activities.length > 0 ? (
                                        activities.slice(0, 5).map(activity => <ActivityItem key={activity._id} activity={activity} />)
                                    ) : (
                                        <div className="flex items-center justify-center p-6 bg-black/40 rounded-2xl border border-red-900/30">
                                            <p className="text-gray-400">No recent activity.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CommunityProfilePage;
