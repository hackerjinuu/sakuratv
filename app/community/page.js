"use client";
import React, { useState, useEffect, useCallback, useRef, useMemo, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import {
  Clock, Heart, Calendar, Megaphone, Search, Star, Menu, X,
  TrendingUp, Users, MessageSquare, Award, ThumbsUp, Share2,
  Filter, ChevronDown, ChevronRight, Eye, User, Zap, Trophy,
  BarChart3, Activity, Flame, Sparkles, RefreshCw, Plus
} from 'lucide-react';
import Header from '@/components/Header';
import { ErrorComponent, NotFoundComponent } from '@/components/StatusComponents';

// --- UI Components ---

const Skeleton = ({ className }) => (
    <div className={`animate-pulse rounded-md bg-gradient-to-r from-gray-700/30 via-gray-600/30 to-gray-700/30 bg-[length:200%_100%] ${className}`} />
);

const EnhancedSkeleton = ({ className, variant = 'default' }) => {
    const variants = {
        card: 'rounded-xl border border-gray-700/30',
        text: 'rounded-md',
        circle: 'rounded-full',
        button: 'rounded-lg'
    };
    return <Skeleton className={`${variants[variant]} ${className}`} />;
};

const NewsPageSkeleton = () => (
    <div className="bg-[#0B0B0B] text-gray-300 font-sans min-h-screen">
        <Header />
        <main className="container mx-auto px-6 py-8">
            <EnhancedSkeleton className="h-12 w-1/2 mb-8" variant="text" />
            <div className="flex gap-4 mb-8 overflow-x-auto no-scrollbar">
                {[...Array(5)].map((_, i) => (
                    <EnhancedSkeleton key={i} className="h-10 w-24 flex-shrink-0" variant="button" />
                ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-8 space-y-8">
                    <EnhancedSkeleton className="h-96 w-full rounded-xl" variant="card" />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <EnhancedSkeleton className="h-72 w-full rounded-xl" variant="card" />
                        <EnhancedSkeleton className="h-72 w-full rounded-xl" variant="card" />
                    </div>
                </div>
                <div className="lg:col-span-4 space-y-6">
                    <EnhancedSkeleton className="h-8 w-3/4 mb-6" variant="text" />
                    <EnhancedSkeleton className="h-48 w-full rounded-xl" variant="card" />
                    <EnhancedSkeleton className="h-64 w-full rounded-xl" variant="card" />
                    <EnhancedSkeleton className="h-56 w-full rounded-xl" variant="card" />
                </div>
            </div>
        </main>
    </div>
);


const NewsArticleCard = ({ article }) => (
  <div className="bg-[#18181B] rounded-lg overflow-hidden shadow-lg hover:shadow-red-500/20 transition-shadow duration-300 group border border-gray-800">
    <div className="overflow-hidden relative h-48">
        <Image 
          src={article.imageUrl} 
          alt={article.title} 
          fill
          style={{ objectFit: 'cover' }}
          className="group-hover:scale-105 transition-transform duration-300" 
        />
    </div>
    <div className="p-5">
      <p className="text-[#E50914] text-sm font-semibold mb-2">{article.category}</p>
      <h3 className="text-lg font-bold text-gray-100 mb-3 group-hover:text-[#E50914] transition-colors duration-300">{article.title}</h3>
      <div className="flex items-center text-xs text-gray-400">
        <Clock className="h-4 w-4 mr-1.5" />
        <span>{new Date(article.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
      </div>
    </div>
  </div>
);

const SidebarWidget = ({ title, children, icon, className = "" }) => (
  <div className={`bg-gradient-to-br from-[#18181B] to-[#1a1a1d] p-6 rounded-xl shadow-xl mb-6 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-300 ${className}`}>
    <h3 className="text-xl font-bold text-gray-100 border-b-2 border-gray-700/50 pb-4 mb-6 flex items-center gap-3">
      <div className="p-2 bg-[#E50914]/20 rounded-lg border border-[#E50914]/30">
        {icon}
      </div>
      {title}
    </h3>
    {children}
  </div>
);

const TabButton = ({ active, onClick, icon, label, count }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-4 py-3 rounded-xl font-medium transition-all duration-300 whitespace-nowrap ${
      active
        ? 'bg-[#E50914] text-white shadow-lg shadow-red-500/25 transform scale-105'
        : 'bg-gray-800/80 text-gray-300 hover:bg-gray-700/80 hover:text-white border border-gray-600/50'
    }`}
  >
    {icon}
    <span>{label}</span>
    {count !== undefined && (
      <span className={`px-2 py-0.5 rounded-full text-xs ${
        active ? 'bg-white/20 text-white' : 'bg-[#E50914]/20 text-[#E50914]'
      }`}>
        {count}
      </span>
    )}
  </button>
);

const SearchAndFilter = ({ searchTerm, onSearchChange, filterOptions, activeFilter, onFilterChange }) => (
  <div className="flex flex-col sm:flex-row gap-4 mb-8">
    <div className="relative flex-1">
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
      <input
        type="text"
        placeholder="Search community content..."
        value={searchTerm}
        onChange={(e) => onSearchChange(e.target.value)}
        className="w-full pl-10 pr-4 py-3 bg-gray-800/80 border border-gray-600/50 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#E50914] focus:border-transparent transition-all"
      />
    </div>
    <div className="relative">
      <select
        value={activeFilter}
        onChange={(e) => onFilterChange(e.target.value)}
        className="appearance-none bg-gray-800/80 border border-gray-600/50 rounded-xl px-4 py-3 pr-10 text-white focus:outline-none focus:ring-2 focus:ring-[#E50914] focus:border-transparent transition-all cursor-pointer"
      >
        {filterOptions.map(option => (
          <option key={option.value} value={option.value} className="bg-gray-800 text-white">
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
    </div>
  </div>
);

const AnimeTooltip = ({ activeAnime, isMobileView, onClose }) => {
    const tooltipRef = useRef(null);

    useEffect(() => {
        if (!isMobileView || !activeAnime) return;
        const listener = (event) => {
            if (tooltipRef.current && !tooltipRef.current.contains(event.target)) onClose();
        };
        const timerId = setTimeout(() => {
            document.addEventListener('mousedown', listener);
            document.addEventListener('touchstart', listener);
        }, 0);
        return () => {
            clearTimeout(timerId);
            document.removeEventListener('mousedown', listener);
            document.removeEventListener('touchstart', listener);
        };
    }, [isMobileView, onClose, activeAnime]);

    if (!activeAnime) return null;

    const { anime, rect } = activeAnime;
    const style = {};
    let animationName = '', arrowClasses = '';

    if (isMobileView) {
        animationName = 'slideInUp';
    } else {
        const tooltipWidth = 340;
        const viewportPadding = 20;
        const showOnRight = window.innerWidth - rect.right - viewportPadding > tooltipWidth;
        style.top = `${rect.top + rect.height / 2}px`;
        style.width = `${tooltipWidth}px`;
        style.transform = 'translateY(-50%)';
        if (showOnRight) {
            style.left = `${rect.right + 12}px`;
            animationName = 'fadeInRight';
            arrowClasses = 'absolute left-[-5px] top-1/2 -translate-y-1/2 rotate-45 border-b border-l';
        } else {
            style.left = `${rect.left - tooltipWidth - 12}px`;
            animationName = 'fadeInLeft';
            arrowClasses = 'absolute right-[-5px] top-1/2 -translate-y-1/2 rotate-45 border-t border-r';
        }
    }

    return (
        <>
            {isMobileView && <div className="fixed inset-0 bg-black/60 z-40" onClick={onClose} />}
            <div
                ref={tooltipRef}
                className={isMobileView ? 'fixed bottom-4 left-0 right-0 mx-auto w-[90vw] max-w-md z-50 bg-[#1f1f23] p-5 rounded-lg shadow-2xl border border-gray-700/50' : 'fixed z-50 bg-[#1f1f23] p-4 rounded-lg shadow-2xl border border-gray-700/50'}
                style={isMobileView ? { animation: `${animationName} 0.3s ease-out forwards` } : { ...style, animation: `${animationName} 0.2s ease-out forwards` }}
            >
                <h4 className="font-bold text-gray-100 leading-tight mb-2 text-base">{anime.title}</h4>
                <p className={`text-xs text-gray-300 mb-3 leading-relaxed ${isMobileView ? 'max-h-24 overflow-y-auto pr-2' : ''}`} style={{ wordBreak: 'break-word' }}>
                    {anime.synopsis || 'No synopsis available.'}
                </p>
                <div className="text-xs space-y-1 border-t border-gray-700 pt-3 mt-3">
                    <p><span className="font-semibold text-gray-400">Source:</span> <span className="text-gray-200">{anime.source}</span></p>
                    <p><span className="font-semibold text-gray-400">Genres:</span> <span className="text-gray-200">{anime.genres}</span></p>
                </div>
                {!isMobileView && <div className={`w-3 h-3 bg-[#1f1f23] border-gray-700/50 transform ${arrowClasses}`}></div>}
            </div>
        </>
    );
};

// --- New Community Components ---

const RecentReviews = ({ reviews, loading }) => {
    if (loading) {
        return (
            <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                    <div key={i} className="bg-gradient-to-br from-[#18181B] to-[#1a1a1d] p-6 rounded-xl border border-gray-700/50">
                        <div className="flex items-start gap-4">
                            <EnhancedSkeleton className="w-12 h-12 rounded-full" variant="circle" />
                            <div className="flex-1 space-y-3">
                                <EnhancedSkeleton className="h-4 w-1/3" variant="text" />
                                <EnhancedSkeleton className="h-4 w-2/3" variant="text" />
                                <EnhancedSkeleton className="h-16 w-full" variant="text" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {reviews.map((review) => (
                <div key={review._id} className="bg-gradient-to-br from-[#18181B] to-[#1a1a1d] p-6 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-all duration-300 group">
                    <div className="flex items-start gap-4">
                        <Image
                            src={review.userId?.profileImage || 'https://placehold.co/48x48/E50914/white?text=U'}
                            alt={review.userId?.username || 'User'}
                            width={48}
                            height={48}
                            className="rounded-full border-2 border-[#E50914]/30"
                        />
                        <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                                <span className="font-semibold text-white">{review.userId?.username || 'Anonymous'}</span>
                                <div className="flex items-center gap-1">
                                    {[...Array(5)].map((_, i) => (
                                        <Star
                                            key={i}
                                            className={`w-4 h-4 ${i < review.rating ? 'text-yellow-400 fill-current' : 'text-gray-600'}`}
                                        />
                                    ))}
                                </div>
                            </div>
                            <p className="text-gray-300 text-sm mb-3 line-clamp-3">{review.reviewText}</p>
                            <div className="flex items-center justify-between text-xs text-gray-400">
                                <span>{new Date(review.createdAt).toLocaleDateString()}</span>
                                <div className="flex items-center gap-4">
                                    <button className="flex items-center gap-1 hover:text-[#E50914] transition-colors">
                                        <ThumbsUp className="w-4 h-4" />
                                        <span>0</span>
                                    </button>
                                    <button className="flex items-center gap-1 hover:text-[#E50914] transition-colors">
                                        <Share2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

const CommunityPolls = ({ polls, loading, onVote }) => {
    if (loading) {
        return (
            <div className="space-y-4">
                {[...Array(2)].map((_, i) => (
                    <div key={i} className="bg-gradient-to-br from-[#18181B] to-[#1a1a1d] p-6 rounded-xl border border-gray-700/50">
                        <EnhancedSkeleton className="h-6 w-3/4 mb-4" variant="text" />
                        <div className="space-y-3">
                            {[...Array(3)].map((_, j) => (
                                <EnhancedSkeleton key={j} className="h-10 w-full" variant="button" />
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {polls.map((poll) => (
                <div key={poll.id} className="bg-gradient-to-br from-[#18181B] to-[#1a1a1d] p-6 rounded-xl border border-gray-700/50">
                    <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                        <BarChart3 className="w-5 h-5 text-[#E50914]" />
                        {poll.question}
                    </h4>
                    <div className="space-y-3">
                        {poll.options.map((option, index) => (
                            <button
                                key={index}
                                onClick={() => onVote(poll.id, index)}
                                className="w-full p-3 bg-gray-800/50 hover:bg-gray-700/50 rounded-lg text-left text-gray-300 hover:text-white transition-all duration-200 border border-gray-600/30 hover:border-gray-500/50"
                            >
                                <div className="flex items-center justify-between">
                                    <span>{option.text}</span>
                                    <span className="text-sm text-gray-400">{option.votes} votes</span>
                                </div>
                                <div className="w-full bg-gray-700/50 rounded-full h-2 mt-2">
                                    <div
                                        className="bg-[#E50914] h-2 rounded-full transition-all duration-500"
                                        style={{ width: `${(option.votes / poll.totalVotes) * 100}%` }}
                                    />
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
};

const FeaturedMembers = ({ members, loading }) => {
    if (loading) {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[...Array(4)].map((_, i) => (
                    <div key={i} className="bg-gradient-to-br from-[#18181B] to-[#1a1a1d] p-4 rounded-xl border border-gray-700/50">
                        <div className="flex items-center gap-3">
                            <EnhancedSkeleton className="w-12 h-12 rounded-full" variant="circle" />
                            <div className="flex-1 space-y-2">
                                <EnhancedSkeleton className="h-4 w-2/3" variant="text" />
                                <EnhancedSkeleton className="h-3 w-1/2" variant="text" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {members.map((member) => (
                <div key={member.id} className="bg-gradient-to-br from-[#18181B] to-[#1a1a1d] p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-all duration-300 group cursor-pointer">
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <Image
                                src={member.avatar}
                                alt={member.name}
                                width={48}
                                height={48}
                                className="rounded-full border-2 border-[#E50914]/30 group-hover:border-[#E50914]/50 transition-colors"
                            />
                            {member.badge && (
                                <div className="absolute -top-1 -right-1 w-5 h-5 bg-[#E50914] rounded-full flex items-center justify-center">
                                    <Award className="w-3 h-3 text-white" />
                                </div>
                            )}
                        </div>
                        <div className="flex-1">
                            <h4 className="font-semibold text-white group-hover:text-[#E50914] transition-colors">{member.name}</h4>
                            <p className="text-sm text-gray-400">{member.title}</p>
                            <div className="flex items-center gap-2 mt-1">
                                <div className="flex items-center gap-1 text-xs text-yellow-400">
                                    <Flame className="w-3 h-3" />
                                    <span>{member.xp} XP</span>
                                </div>
                                <span className="text-xs text-gray-500">•</span>
                                <span className="text-xs text-gray-500">{member.posts} posts</span>
                            </div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

const TrendingDiscussions = ({ discussions, loading }) => {
    if (loading) {
        return (
            <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                    <div key={i} className="bg-gradient-to-br from-[#18181B] to-[#1a1a1d] p-6 rounded-xl border border-gray-700/50">
                        <div className="flex items-start gap-4">
                            <EnhancedSkeleton className="w-10 h-10 rounded-full" variant="circle" />
                            <div className="flex-1 space-y-3">
                                <EnhancedSkeleton className="h-4 w-1/2" variant="text" />
                                <EnhancedSkeleton className="h-4 w-3/4" variant="text" />
                                <EnhancedSkeleton className="h-12 w-full" variant="text" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {discussions.map((discussion) => (
                <div key={discussion.id} className="bg-gradient-to-br from-[#18181B] to-[#1a1a1d] p-6 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-all duration-300 group cursor-pointer">
                    <div className="flex items-start gap-4">
                        <div className="relative">
                            <Image
                                src={discussion.author.avatar}
                                alt={discussion.author.name}
                                width={40}
                                height={40}
                                className="rounded-full border border-gray-600"
                            />
                            {discussion.trending && (
                                <div className="absolute -top-1 -right-1 w-4 h-4 bg-orange-500 rounded-full flex items-center justify-center">
                                    <Flame className="w-2.5 h-2.5 text-white" />
                                </div>
                            )}
                        </div>
                        <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                                <span className="font-semibold text-white group-hover:text-[#E50914] transition-colors">{discussion.author.name}</span>
                                <span className="text-xs text-gray-400">in {discussion.category}</span>
                                {discussion.trending && (
                                    <span className="px-2 py-0.5 bg-orange-500/20 text-orange-400 text-xs rounded-full border border-orange-500/30">
                                        Trending
                                    </span>
                                )}
                            </div>
                            <h4 className="font-medium text-gray-200 mb-2 group-hover:text-white transition-colors">{discussion.title}</h4>
                            <p className="text-sm text-gray-400 line-clamp-2 mb-3">{discussion.preview}</p>
                            <div className="flex items-center justify-between text-xs text-gray-500">
                                <div className="flex items-center gap-4">
                                    <span>{discussion.timeAgo}</span>
                                    <div className="flex items-center gap-1">
                                        <MessageSquare className="w-3 h-3" />
                                        <span>{discussion.replies}</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <Eye className="w-3 h-3" />
                                        <span>{discussion.views}</span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button className="flex items-center gap-1 hover:text-[#E50914] transition-colors">
                                        <ThumbsUp className="w-3 h-3" />
                                        <span>{discussion.likes}</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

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
            const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://sakuratv-backend.onrender.com//api';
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
            const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://sakuratv-backend.onrender.com//api';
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

    if (!mainArticle && articles.length === 0) {
        return (
             <div className="bg-[#0B0B0B] min-h-screen flex items-center justify-center p-4">
                <NotFoundComponent 
                    title="No News Found"
                    message="There are no news articles available at the moment. Please check back later."
                    actionText="Try Again"
                    onAction={fetchCommunityData}
                />
            </div>
        )
    }

  // Tab configuration
  const tabs = [
    { id: 'news', label: 'Latest News', icon: <Megaphone className="w-4 h-4" />, count: articles.length },
    { id: 'reviews', label: 'Recent Reviews', icon: <Star className="w-4 h-4" />, count: recentReviews.length },
    { id: 'polls', label: 'Community Polls', icon: <BarChart3 className="w-4 h-4" />, count: communityPolls.length },
    { id: 'members', label: 'Featured Members', icon: <Users className="w-4 h-4" />, count: featuredMembers.length },
    { id: 'discussions', label: 'Trending Discussions', icon: <MessageSquare className="w-4 h-4" />, count: trendingDiscussions.length }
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
                <div className="relative rounded-xl overflow-hidden mb-8 shadow-2xl group h-96 border border-gray-700/50">
                  <Image src={mainArticle.imageUrl} alt={mainArticle.title} fill style={{objectFit: 'cover'}} />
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

