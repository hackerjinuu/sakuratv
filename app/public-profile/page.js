'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Header from '@/components/Header';
import { getAuthToken } from '@/lib/profileStore';
import { ApiService } from '@/components/public-profile/shared';
import { Toast } from '@/components/public-profile/Toast';
import { Skeleton } from '@/components/public-profile/Skeleton';
import { UserProfileCard } from '@/components/public-profile/UserProfileCard';
import { ActivitySkeleton } from '@/components/public-profile/ActivitySkeleton';
import { ActivityItem } from '@/components/public-profile/ActivityItem';
import { EmptyState } from '@/components/public-profile/EmptyState';
import { SkeletonCard } from '@/components/public-profile/SkeletonCard';
import { LazyAnimeCard } from '@/components/public-profile/LazyAnimeCard';
import { MobileAnimePopup } from '@/components/public-profile/MobileAnimePopup';
import { usePageMeta } from '@/lib/usePageMeta';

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
    usePageMeta(userProfile?.username && `${userProfile.username}'s profile`, userProfile?.username && `${userProfile.username}'s anime lists and activity on sakuraTV.`);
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
