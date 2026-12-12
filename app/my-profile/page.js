"use client";
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { User, Video, Heart, History, Settings, X, Award, MessageSquare, LogOut, Home, ShieldCheck } from 'lucide-react';
import { ErrorComponent } from '@/components/StatusComponents';
import Header from '@/components/Header';
import { apiService, useAuth, useProfileStore } from '@/components/my-profile/shared';
import { LoginRedirect } from '@/components/my-profile/LoginRedirect';
import { ProfileHeader } from '@/components/my-profile/ProfileHeader';
import { RewardsSection } from '@/components/my-profile/RewardsSection';
import { ContentSection } from '@/components/my-profile/ContentSection';
import { EditProfileModal } from '@/components/my-profile/EditProfileModal';
import { SecuritySection } from '@/components/my-profile/SecuritySection';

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
        // Ends the session on the server (clears the cookies), then locally.
        await useProfileStore.getState().logout();
        window.location.href = '/';
    }, []);

    // The target section only exists once the async profile has rendered.
    const ready = !!profile && !isLoading;
    useEffect(() => {
        if (!ready) return;
        const id = window.location.hash.slice(1);
        if (['watchlist', 'favorites', 'recently-watched'].includes(id)) {
            document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
        }
    }, [ready]);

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
        { id: 'security', label: 'Security', icon: ShieldCheck },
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
                    <SecuritySection />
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
