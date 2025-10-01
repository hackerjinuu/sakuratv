"use client";
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Clock, Heart, Calendar, Megaphone, Search, Star, Menu, X } from 'lucide-react';
import Header from '@/components/Header';
import { ErrorComponent, NotFoundComponent } from '@/components/StatusComponents';

// --- UI Components ---

const Skeleton = ({ className }) => (
    <div className={`animate-pulse rounded-md bg-gray-700/50 ${className}`} />
);

const NewsPageSkeleton = () => (
    <div className="bg-[#0B0B0B] text-gray-300 font-sans min-h-screen">
        <Header />
        <main className="container mx-auto px-6 py-8">
            <Skeleton className="h-10 w-1/3 mb-6" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-8 space-y-8">
                    <Skeleton className="h-96 w-full rounded-lg" />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Skeleton className="h-72 w-full rounded-lg" />
                        <Skeleton className="h-72 w-full rounded-lg" />
                    </div>
                </div>
                <div className="lg:col-span-4 space-y-6">
                    <Skeleton className="h-8 w-1/2 mb-6" />
                    <Skeleton className="h-48 w-full rounded-lg" />
                    <Skeleton className="h-64 w-full rounded-lg" />
                    <Skeleton className="h-56 w-full rounded-lg" />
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

const SidebarWidget = ({ title, children, icon }) => (
  <div className="bg-[#18181B] p-5 rounded-lg shadow-md mb-6 border border-gray-800">
    <h3 className="text-xl font-bold text-gray-100 border-b-2 border-gray-800 pb-3 mb-4 flex items-center">
      {icon}
      {title}
    </h3>
    {children}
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
            const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
            const response = await fetch(`${API_URL}/community/dashboard`);
            if (!response.ok) throw new Error(`Network response was not ok, status: ${response.status}`);
            
            const encodedResponse = await response.json();

            if (encodedResponse.status === true && typeof encodedResponse.data === 'string') {
                const decodedString = atob(encodedResponse.data);
                const data = JSON.parse(decodedString);

                if (data.success) {
                    setMainArticle(data.news.mainArticle);
                    setArticles(data.news.articles);
                    setTopComment(data.topComment);
                    setUpcomingAnime(data.upcomingAnime);
                    setSiteUpdates(data.siteUpdates);
                } else {
                     throw new Error(data.message || "Failed to process community dashboard data");
                }
            } else if(encodedResponse.status === false && typeof encodedResponse.data === 'string') {
                const errorMessage = atob(encodedResponse.data);
                throw new Error(errorMessage || 'An error occurred while fetching community data.');
            } else {
                throw new Error("Invalid data format received from server.");
            }
        } catch (err) {
            console.error("Failed to fetch community data:", err);
            setError(err.message || 'An unexpected error occurred while fetching data.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCommunityData();
    }, [fetchCommunityData]);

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

  return (
    <div className="bg-[#0B0B0B] text-gray-300 font-sans min-h-screen">
       <style jsx global>{`
            @keyframes fadeInRight { from { opacity: 0; transform: translateY(-50%) translateX(-10px); } to { opacity: 1; transform: translateY(-50%) translateX(0); } }
            @keyframes fadeInLeft { from { opacity: 0; transform: translateY(-50%) translateX(10px); } to { opacity: 1; transform: translateY(-50%) translateX(0); } }
            @keyframes slideInUp { from { opacity: 0; transform: translateY(100px); } to { opacity: 1; transform: translateY(0); } }
        `}</style>
      <Header />
      <main className="container mx-auto px-6 py-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-8">
                    <h1 className="text-3xl md:text-4xl font-bold text-white mb-6">Latest Buzz</h1>
                    {mainArticle ? (
                        <div className="relative rounded-lg overflow-hidden mb-8 shadow-2xl group h-96">
                            <Image src={mainArticle.imageUrl} alt={mainArticle.title} fill style={{objectFit: 'cover'}} />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent"></div>
                            <div className="absolute bottom-0 left-0 p-6 md:p-8">
                                <p className="text-[#E50914] text-md font-semibold mb-2">{mainArticle.category}</p>
                                <h2 className="text-2xl md:text-3xl font-bold text-white mb-3 group-hover:underline">{mainArticle.title}</h2>
                                <p className="text-gray-300 hidden md:block mb-4 max-w-2xl">{mainArticle.summary}</p>
                                <div className="text-sm text-gray-400">
                                By <span className="font-semibold text-gray-200">{mainArticle.authorName}</span> &bull; {formatDate(mainArticle.createdAt)}
                                </div>
                            </div>
                        </div>
                    ) : <div className="h-96 bg-[#18181B] rounded-lg flex items-center justify-center mb-8">No featured article available.</div> }

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {articles.map((article) => <NewsArticleCard key={article._id} article={article} />)}
                    </div>
                </div>

                <div className="lg:col-span-4">
                    <h2 className="text-3xl font-bold text-white mb-6">Community Hub</h2>
                    <SidebarWidget title="Top Comment" icon={<Heart className="h-5 w-5 text-red-500 mr-2" />}>
                    {topComment ? (
                        <div>
                            <div className="flex items-start">
                                <Image src={topComment.avatarUrl || 'https://placehold.co/100x100/4a4a88/ffffff?text=U'} alt="User Avatar" width={48} height={48} className="rounded-full mr-4" />
                                <div>
                                    <p className="text-sm text-gray-400 mb-2">
                                        <span className="font-bold text-[#E50914]">{topComment.user}</span> on <a href="#" className="underline hover:text-white">{`"${topComment.article}"`}</a>
                                    </p>
                                    <p className="text-gray-200 italic">{`"${topComment.comment}"`}</p>
                                </div>
                            </div>
                            <div className="flex justify-between items-center mt-3">
                               <p className="text-xs text-gray-500">{formatDate(topComment.createdAt)}</p>
                               <p className="text-sm font-bold text-red-500">{topComment.likes} Likes</p>
                            </div>
                        </div>
                    ) : <p>No top comment yet!</p>}
                    </SidebarWidget>

                    <SidebarWidget title="Upcoming Anime" icon={<Calendar className="h-5 w-5 mr-2 text-[#E50914]" />}>
                        <div className="space-y-1">
                            {upcomingAnime.map((anime) => (
                                <div key={anime._id} onMouseEnter={(e) => handleMouseEnter(e, anime)} onMouseLeave={handleMouseLeave} onClick={(e) => handleClick(e, anime)}>
                                    <div className="flex items-start space-x-3 p-2 rounded-lg hover:bg-gray-700/30 transition-colors cursor-pointer">
                                        <Image src={anime.imageUrl} alt={anime.title} width={64} height={96} className="object-cover rounded-md flex-shrink-0 bg-gray-700" />
                                        <div className="flex-1">
                                            <h4 className="font-bold text-gray-100 leading-tight mb-1 line-clamp-2">{anime.title}</h4>
                                            {anime.studio && <p className="text-sm text-gray-400 mb-1">{anime.studio}</p>}
                                            <p className="text-xs bg-gray-700/80 text-gray-200 font-semibold py-1 px-2 rounded-full inline-block mt-1">{anime.releaseDate}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {upcomingAnime.length === 0 && <p className="text-gray-400">No upcoming anime news posted yet.</p>}
                        </div>
                    </SidebarWidget>
                    
                    <SidebarWidget title="Site Updates" icon={<Megaphone className="h-6 w-6 mr-3 text-[#E50914]" />}>
                        <ul className="space-y-4">
                            {siteUpdates.map((update) => (
                                <li key={update._id} className="border-l-2 border-[#E50914] pl-3">
                                    <p className="font-semibold text-[#E50914]">{update.version} - <span className="text-gray-400 text-xs font-normal">{new Date(update.date).toLocaleDateString()}</span></p>
                                    <p className="text-gray-300 text-sm">{update.change}</p>
                                </li>
                            ))}
                        </ul>
                    </SidebarWidget>
                </div>
            </div>
      </main>
      <AnimeTooltip activeAnime={activeAnime} isMobileView={isMobileView} onClose={closeTooltip} />
    </div>
  );
}

