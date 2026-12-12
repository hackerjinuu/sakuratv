"use client";
import { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import { Heart, Calendar, Megaphone, Star, Users, MessageSquare, User, BarChart3, Activity, Sparkles } from 'lucide-react';
import Header from '@/components/Header';
import { ErrorComponent } from '@/components/StatusComponents';
import { API_URL } from '@/lib/config';
import { NewsPageSkeleton } from '@/components/community/NewsPageSkeleton';
import { formatDate } from '@/components/community/shared';
import { NewsArticleCard } from '@/components/community/NewsArticleCard';
import { SidebarWidget } from '@/components/community/SidebarWidget';
import { RecentReviews } from '@/components/community/RecentReviews';
import { CommunityPolls } from '@/components/community/CommunityPolls';
import { FeaturedMembers } from '@/components/community/FeaturedMembers';
import { TrendingDiscussions } from '@/components/community/TrendingDiscussions';
import { TabButton } from '@/components/community/TabButton';
import { SearchAndFilter } from '@/components/community/SearchAndFilter';
import { AnimeTooltip } from '@/components/community/AnimeTooltip';

// --- Main Page Component ---
export default function AnimeNewsPage() {
    const [mainArticle, setMainArticle] = useState(null);
    const [articles, setArticles] = useState([]);
    const [topComment, setTopComment] = useState(null);
    const [upcomingAnime, setUpcomingAnime] = useState([]);
    const [siteUpdates, setSiteUpdates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeAnime, setActiveAnime] = useState(null);
    const [isMobileView, setIsMobileView] = useState(false);

    // New state for enhanced community features
    const [activeTab, setActiveTab] = useState('news');
    // Footer links open a tab directly: /community?tab=reviews
    useEffect(() => {
        const tab = new URLSearchParams(window.location.search).get('tab');
        if (['news', 'reviews', 'polls', 'members', 'discussions'].includes(tab)) setActiveTab(tab);
    }, []);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');
    const [recentReviews, setRecentReviews] = useState([]);
    const [reviewsLoading, setReviewsLoading] = useState(false);
    const [communityPolls, setCommunityPolls] = useState([]);
    const [pollsLoading, setPollsLoading] = useState(false);
    const [featuredMembers, setFeaturedMembers] = useState([]);
    const [membersLoading, setMembersLoading] = useState(false);
    const [trendingDiscussions, setTrendingDiscussions] = useState([]);
    const [discussionsLoading, setDiscussionsLoading] = useState(false);

    const usePrevious = (value) => {
        const ref = useRef();
        useEffect(() => { ref.current = value; });
        return ref.current;
    };
    const prevIsMobileView = usePrevious(isMobileView);

    useEffect(() => {
        const checkDevice = () => setIsMobileView(window.innerWidth < 1024);
        checkDevice();
        window.addEventListener('resize', checkDevice);
        return () => window.removeEventListener('resize', checkDevice);
    }, []);

    useEffect(() => {
        if (prevIsMobileView && !isMobileView && activeAnime) {
            setActiveAnime(null);
        }
    }, [isMobileView, prevIsMobileView, activeAnime]);

    const fetchCommunityData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch(`${API_URL}/community/dashboard`);
            if (!response.ok) {
                let errorMsg = `Network response was not ok, status: ${response.status}`;
                try {
                    const errorData = await response.json();
                    errorMsg = errorData.message || errorData.error || errorMsg;
                } catch (e) {
                    // Ignore if response body is not JSON
                }
                throw new Error(errorMsg);
            }

            const data = await response.json();

            if (data.success) {
                setMainArticle(data.news.mainArticle);
                setArticles(data.news.articles);
                setTopComment(data.topComment);
                setUpcomingAnime(data.upcomingAnime);
                setSiteUpdates(data.siteUpdates);
            } else {
                 throw new Error(data.message || "Failed to process community dashboard data");
            }

        } catch (err) {
            console.error("Failed to fetch community data:", err);
            setError(err.message || 'An unexpected error occurred while fetching data.');
        } finally {
            setLoading(false);
        }
    }, []);

    // New API functions for enhanced features
    const fetchRecentReviews = useCallback(async () => {
        setReviewsLoading(true);
        try {
            const response = await fetch(`${API_URL}/reviews/anime/recent?limit=10`);
            if (response.ok) {
                const data = await response.json();
                setRecentReviews(data.success ? data.reviews : []);
            }
        } catch (err) {
            console.error("Failed to fetch recent reviews:", err);
        } finally {
            setReviewsLoading(false);
        }
    }, []);

    const fetchCommunityPolls = useCallback(async () => {
        setPollsLoading(true);
        try {
            // Mock data for now - in real implementation, this would call an API
            setCommunityPolls([
                {
                    id: 1,
                    question: "What's your favorite anime genre?",
                    options: [
                        { text: "Action", votes: 45 },
                        { text: "Romance", votes: 32 },
                        { text: "Fantasy", votes: 28 },
                        { text: "Comedy", votes: 19 }
                    ],
                    totalVotes: 124
                },
                {
                    id: 2,
                    question: "Best anime of 2024 so far?",
                    options: [
                        { text: "Demon Slayer", votes: 67 },
                        { text: "Jujutsu Kaisen", votes: 54 },
                        { text: "Attack on Titan", votes: 41 },
                        { text: "One Piece", votes: 38 }
                    ],
                    totalVotes: 200
                }
            ]);
        } catch (err) {
            console.error("Failed to fetch community polls:", err);
        } finally {
            setPollsLoading(false);
        }
    }, []);

    const fetchFeaturedMembers = useCallback(async () => {
        setMembersLoading(true);
        try {
            // Mock data for now - in real implementation, this would call an API
            setFeaturedMembers([
                { id: 1, name: "AnimeFan2024", title: "Review Master", avatar: "https://placehold.co/48x48/E50914/white?text=AF", xp: 2500, posts: 156, badge: true },
                { id: 2, name: "OtakuSensei", title: "Discussion Leader", avatar: "https://placehold.co/48x48/FF6B6B/white?text=OS", xp: 3200, posts: 203, badge: true },
                { id: 3, name: "MangaLover", title: "Community Helper", avatar: "https://placehold.co/48x48/4ECDC4/white?text=ML", xp: 1800, posts: 89, badge: false },
                { id: 4, name: "AnimeCritic", title: "Quality Reviewer", avatar: "https://placehold.co/48x48/45B7D1/white?text=AC", xp: 4100, posts: 267, badge: true }
            ]);
        } catch (err) {
            console.error("Failed to fetch featured members:", err);
        } finally {
            setMembersLoading(false);
        }
    }, []);

    const fetchTrendingDiscussions = useCallback(async () => {
        setDiscussionsLoading(true);
        try {
            // Mock data for now - in real implementation, this would call an API
            setTrendingDiscussions([
                {
                    id: 1,
                    title: "Best anime openings of all time",
                    author: { name: "MusicLover", avatar: "https://placehold.co/40x40/9B59B6/white?text=ML" },
                    category: "Music",
                    preview: "What are your favorite anime opening songs? Let's discuss the ones that give you chills...",
                    timeAgo: "2 hours ago",
                    replies: 47,
                    views: 1234,
                    likes: 89,
                    trending: true
                },
                {
                    id: 2,
                    title: "Character development in One Piece",
                    author: { name: "StoryTeller", avatar: "https://placehold.co/40x40/E74C3C/white?text=ST" },
                    category: "Discussion",
                    preview: "How has Luffy's character evolved throughout the series? Share your thoughts...",
                    timeAgo: "4 hours ago",
                    replies: 32,
                    views: 987,
                    likes: 67,
                    trending: true
                },
                {
                    id: 3,
                    title: "Hidden gems you wish more people knew about",
                    author: { name: "AnimeHunter", avatar: "https://placehold.co/40x40/27AE60/white?text=AH" },
                    category: "Recommendations",
                    preview: "Share those underrated anime that deserve more attention...",
                    timeAgo: "6 hours ago",
                    replies: 28,
                    views: 756,
                    likes: 54,
                    trending: false
                }
            ]);
        } catch (err) {
            console.error("Failed to fetch trending discussions:", err);
        } finally {
            setDiscussionsLoading(false);
        }
    }, []);

    const handleVote = useCallback((pollId, optionIndex) => {
        setCommunityPolls(prev => prev.map(poll => {
            if (poll.id === pollId) {
                const newOptions = [...poll.options];
                newOptions[optionIndex].votes += 1;
                return {
                    ...poll,
                    options: newOptions,
                    totalVotes: poll.totalVotes + 1
                };
            }
            return poll;
        }));
    }, []);


    useEffect(() => {
        fetchCommunityData();
    }, [fetchCommunityData]);

    // Load data based on active tab
    useEffect(() => {
        if (activeTab === 'reviews' && recentReviews.length === 0) {
            fetchRecentReviews();
        } else if (activeTab === 'polls' && communityPolls.length === 0) {
            fetchCommunityPolls();
        } else if (activeTab === 'members' && featuredMembers.length === 0) {
            fetchFeaturedMembers();
        } else if (activeTab === 'discussions' && trendingDiscussions.length === 0) {
            fetchTrendingDiscussions();
        }
    }, [activeTab, recentReviews.length, communityPolls.length, featuredMembers.length, trendingDiscussions.length, fetchRecentReviews, fetchCommunityPolls, fetchFeaturedMembers, fetchTrendingDiscussions]);

    const handleMouseEnter = useCallback((e, anime) => {
        if (!isMobileView) setActiveAnime({ anime, rect: e.currentTarget.getBoundingClientRect() });
    }, [isMobileView]);

    const handleClick = useCallback((e, anime) => {
        if (!isMobileView) return;
        if (activeAnime && activeAnime.anime._id === anime._id) {
            setActiveAnime(null);
        } else {
            setActiveAnime({ anime, rect: e.currentTarget.getBoundingClientRect() });
        }
    }, [isMobileView, activeAnime]);

    const handleMouseLeave = useCallback(() => { if (!isMobileView) setActiveAnime(null); }, [isMobileView]);
    const closeTooltip = useCallback(() => { setActiveAnime(null); }, []);

    if (loading) return <NewsPageSkeleton />;
    
    if (error) {
        return (
            <div className="bg-[#0B0B0B] min-h-screen flex items-center justify-center p-4">
                <ErrorComponent message={error} onRetry={fetchCommunityData} />
            </div>
        );
    }

    // An empty news list no longer replaces the whole page: the news tab shows
    // an inline message and the other sections and tabs stay usable.

  // Tab configuration
  // Counts only show once a tab has something in it (tabs load when opened, so
  // a count of 0 before that was misleading).
  const tabs = [
    { id: 'news', label: 'Latest News', icon: <Megaphone className="w-4 h-4" />, count: articles.length || undefined },
    { id: 'reviews', label: 'Recent Reviews', icon: <Star className="w-4 h-4" />, count: recentReviews.length || undefined },
    { id: 'polls', label: 'Community Polls', icon: <BarChart3 className="w-4 h-4" />, count: communityPolls.length || undefined },
    { id: 'members', label: 'Featured Members', icon: <Users className="w-4 h-4" />, count: featuredMembers.length || undefined },
    { id: 'discussions', label: 'Trending Discussions', icon: <MessageSquare className="w-4 h-4" />, count: trendingDiscussions.length || undefined }
  ];

  const filterOptions = [
    { value: 'all', label: 'All Content' },
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'This Week' },
    { value: 'month', label: 'This Month' },
    { value: 'trending', label: 'Trending' }
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'news':
        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8">
              <h1 className="text-3xl md:text-4xl font-bold text-white mb-6 flex items-center gap-3">
                <Megaphone className="w-8 h-8 text-[#E50914]" />
                Latest Buzz
              </h1>
              {mainArticle ? (
                <div className="relative rounded-xl overflow-hidden mb-8 shadow-2xl group h-96 border border-gray-700/50 poster-skeleton">
                  <Image src={mainArticle.imageUrl} alt={mainArticle.title} fill sizes="(min-width: 1024px) 66vw, 100vw" style={{objectFit: 'cover'}} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent"></div>
                  <div className="absolute bottom-0 left-0 p-6 md:p-8">
                    <p className="text-[#E50914] text-md font-semibold mb-2">{mainArticle.category}</p>
                    <h2 className="text-2xl md:text-3xl font-bold text-white mb-3 group-hover:underline transition-all">{mainArticle.title}</h2>
                    <p className="text-gray-300 hidden md:block mb-4 max-w-2xl">{mainArticle.summary}</p>
                    <div className="text-sm text-gray-400 flex items-center gap-2">
                      <User className="w-4 h-4" />
                      <span className="font-semibold text-gray-200">{mainArticle.authorName}</span>
                      <span className="text-gray-600">•</span>
                      <span>{formatDate(mainArticle.createdAt)}</span>
                    </div>
                  </div>
                </div>
              ) : <div className="h-96 bg-gradient-to-br from-[#18181B] to-[#1a1a1d] rounded-xl flex items-center justify-center mb-8 border border-gray-700/50">No featured article available.</div> }

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {articles.map((article) => <NewsArticleCard key={article._id} article={article} />)}
              </div>
              {articles.length === 0 && (
                <div className="flex flex-col items-center gap-3 py-10 text-gray-400">
                  <p>No news articles right now. Please check back later.</p>
                  <button onClick={fetchCommunityData} className="px-4 py-2 bg-[#E50914] hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors">Try Again</button>
                </div>
              )}
            </div>

            <div className="lg:col-span-4">
              <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
                <Activity className="w-7 h-7 text-[#E50914]" />
                Community Hub
              </h2>
              <SidebarWidget title="Top Comment" icon={<Heart className="h-5 w-5 text-red-500" />}>
                {topComment ? (
                  <div>
                    <div className="flex items-start gap-3">
                      <Image src={topComment.avatarUrl || 'https://placehold.co/100x100/4a4a88/ffffff?text=U'} alt="User Avatar" width={48} height={48} className="rounded-full border-2 border-[#E50914]/30" />
                      <div className="flex-1">
                        <p className="text-sm text-gray-400 mb-2">
                          <span className="font-bold text-[#E50914]">{topComment.user}</span> on <a href="#" className="underline hover:text-white transition-colors">{`"${topComment.article}"`}</a>
                        </p>
                        <p className="text-gray-200 italic text-sm leading-relaxed">{`"${topComment.comment}"`}</p>
                      </div>
                    </div>
                    <div className="flex justify-between items-center mt-4 pt-3 border-t border-gray-700/50">
                      <p className="text-xs text-gray-500">{formatDate(topComment.createdAt)}</p>
                      <div className="flex items-center gap-1 text-red-500">
                        <Heart className="w-4 h-4 fill-current" />
                        <span className="font-bold">{topComment.likes}</span>
                      </div>
                    </div>
                  </div>
                ) : <p className="text-gray-400 text-sm">No top comment yet!</p>}
              </SidebarWidget>

              <SidebarWidget title="Upcoming Anime" icon={<Calendar className="h-5 w-5 text-[#E50914]" />}>
                <div className="space-y-3">
                  {upcomingAnime.map((anime) => (
                    <div key={anime._id} onMouseEnter={(e) => handleMouseEnter(e, anime)} onMouseLeave={handleMouseLeave} onClick={(e) => handleClick(e, anime)} className="group cursor-pointer">
                      <div className="flex items-start space-x-3 p-3 rounded-xl hover:bg-gray-700/30 transition-all duration-300 border border-transparent hover:border-gray-600/50">
                        <Image src={anime.imageUrl} alt={anime.title} width={64} height={96} className="object-cover rounded-lg flex-shrink-0 bg-gray-700 border border-gray-600/50" />
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-gray-100 leading-tight mb-1 line-clamp-2 group-hover:text-[#E50914] transition-colors">{anime.title}</h4>
                          {anime.studio && <p className="text-sm text-gray-400 mb-2">{anime.studio}</p>}
                          <div className="flex items-center gap-2">
                            <span className="text-xs bg-[#E50914]/20 text-[#E50914] font-semibold py-1 px-2 rounded-full border border-[#E50914]/30">{anime.releaseDate}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  {upcomingAnime.length === 0 && <p className="text-gray-400 text-sm">No upcoming anime news posted yet.</p>}
                </div>
              </SidebarWidget>

              <SidebarWidget title="Site Updates" icon={<Megaphone className="h-5 w-5 text-[#E50914]" />}>
                <ul className="space-y-4">
                  {siteUpdates.map((update) => (
                    <li key={update._id} className="border-l-2 border-[#E50914] pl-4 py-2 hover:bg-gray-800/30 rounded-r-lg transition-colors">
                      <p className="font-semibold text-[#E50914] text-sm">{update.version} <span className="text-gray-400 text-xs font-normal">- {new Date(update.date).toLocaleDateString()}</span></p>
                      <p className="text-gray-300 text-sm mt-1">{update.change}</p>
                    </li>
                  ))}
                </ul>
                {siteUpdates.length === 0 && <p className="text-gray-400 text-sm">No site updates yet.</p>}
              </SidebarWidget>
            </div>
          </div>
        );

      case 'reviews':
        return <RecentReviews reviews={recentReviews} loading={reviewsLoading} />;

      case 'polls':
        return <CommunityPolls polls={communityPolls} loading={pollsLoading} onVote={handleVote} />;

      case 'members':
        return <FeaturedMembers members={featuredMembers} loading={membersLoading} />;

      case 'discussions':
        return <TrendingDiscussions discussions={trendingDiscussions} loading={discussionsLoading} />;

      default:
        return null;
    }
  };

  return (
    <div className="bg-[#0B0B0B] text-gray-300 font-sans min-h-screen">
      <style jsx global>{`
        @keyframes fadeInRight { from { opacity: 0; transform: translateY(-50%) translateX(-10px); } to { opacity: 1; transform: translateY(-50%) translateX(0); } }
        @keyframes fadeInLeft { from { opacity: 0; transform: translateY(-50%) translateX(10px); } to { opacity: 1; transform: translateY(-50%) translateX(0); } }
        @keyframes slideInUp { from { opacity: 0; transform: translateY(100px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes tabSlide { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .tab-content-enter { animation: tabSlide 0.3s ease-out forwards; }
        .line-clamp-1 { display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
        .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .line-clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
        .line-clamp-4 { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
      `}</style>
      <Header />
      <main className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 flex items-center gap-4">
            <Sparkles className="w-10 h-10 text-[#E50914]" />
            Community Center
          </h1>
          <p className="text-gray-400 text-lg mb-6">Connect, discuss, and discover with fellow anime enthusiasts</p>

          {/* Tabbed Navigation */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
            {tabs.map((tab) => (
              <TabButton
                key={tab.id}
                active={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                icon={tab.icon}
                label={tab.label}
                count={tab.count}
              />
            ))}
          </div>
        </div>

        {/* Search and Filter - Only show for certain tabs */}
        {(activeTab === 'reviews' || activeTab === 'discussions') && (
          <SearchAndFilter
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            filterOptions={filterOptions}
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
          />
        )}

        {/* Tab Content */}
        <div className="tab-content-enter">
          {renderTabContent()}
        </div>
      </main>
      <AnimeTooltip activeAnime={activeAnime} isMobileView={isMobileView} onClose={closeTooltip} />
    </div>
  );
}
