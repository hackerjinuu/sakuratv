'use client';
import { useState, useEffect, Suspense, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Play, Star, Bookmark, Heart, Trophy, Film, Tv, Tag, Plus, Calendar, Book, Clock, Building, Activity } from 'lucide-react';
import ShareButton from '@/components/ShareButton';
import { animeUrl } from '@/lib/share';
import { useProfileStore } from '@/lib/profileStore';
import Header from '@/components/Header';
import { ErrorComponent, NotFoundComponent } from '@/components/StatusComponents';
import { AnimeDetailsApiService } from '@/components/anime-detail/shared';
import { PageSkeleton } from '@/components/anime-detail/PageSkeleton';
import { InfoCard } from '@/components/anime-detail/InfoCard';
import { DetailItem } from '@/components/anime-detail/DetailItem';
import { SkeletonCard } from '@/components/anime-detail/SkeletonCard';
import { AnimeCard } from '@/components/anime-detail/AnimeCard';
import { MobileAnimePopup } from '@/components/anime-detail/MobileAnimePopup';
import { formatScore } from '@/lib/utils';
import { usePageMeta } from '@/lib/usePageMeta';

// --- Main Page Component ---
const AnimeDetailsPage = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const animeIdRaw = searchParams.get('id');
    const animeId = animeIdRaw ? String(animeIdRaw) : '';

    const [anime, setAnime] = useState(null);
    usePageMeta(anime && (anime.title_english || anime.title), anime?.background);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showFullDescription, setShowFullDescription] = useState(false);
    
    // Recommendations state
    const [recommendations, setRecommendations] = useState([]);
    const [recommendationsLoading, setRecommendationsLoading] = useState(true);
    const [selectedAnimeForMobile, setSelectedAnimeForMobile] = useState(null);

    const { watchlist, favorites, toggleWatchlist, toggleFavorites } = useProfileStore();
    // Build ID sets once per list change instead of scanning the arrays for every card on every render.
    const watchlistIds = useMemo(() => new Set(watchlist.map(a => String(a._id))), [watchlist]);
    const favoriteIds = useMemo(() => new Set(favorites.map(a => String(a._id))), [favorites]);
    const isInWatchlist = watchlistIds.has(String(animeId));
    const isInFavorites = favoriteIds.has(String(animeId));
    
    const loadAnimeDetails = useCallback(async () => {
        if (!animeId) {
            setError("No Anime ID provided.");
            setLoading(false);
            return;
        }
        setLoading(true);
        setError(null);
        let isActive = true;
        try {
            const animeData = await AnimeDetailsApiService.getAnimeDetails(animeId);
            animeData.genre = Array.isArray(animeData.genres) ? animeData.genres : (animeData.genres?.split(',').map(g => g.trim()) || []);
            if (!isActive) return;
            setAnime(animeData);
        } catch (err) {
            if (!isActive) return;
            setError('Failed to load anime details. Please try again.');
        } finally {
            if (!isActive) return;
            setLoading(false);
        }
        return () => { isActive = false; };
    }, [animeId]);

    useEffect(() => {
        let isActive = true;
        const fetchRecommendations = async () => {
            if (!anime || !anime.genre || anime.genre.length === 0) {
                if(isActive) {
                    setRecommendations([]);
                    setRecommendationsLoading(false);
                }
                return;
            }
            
            if(isActive) setRecommendationsLoading(true);
            try {
                // Use first 2 genres for broader but relevant results
                const searchGenres = anime.genre.slice(0, 2); 
                // Fetch 21 to have a buffer in case the current anime is in results
                const relatedData = await AnimeDetailsApiService.searchAnime('', { genres: searchGenres, limit: 21 });
                
                if (isActive) {
                    // Exclude the current anime from the recommendations list
                    const filtered = relatedData.filter(item => String(item._id) !== String(anime._id));
                    setRecommendations(filtered.slice(0, 20)); // Ensure we have at most 20 items
                }
            } catch (err) {
                console.error("Failed to fetch recommendations:", err);
                if (isActive) setRecommendations([]);
            } finally {
                if (isActive) setRecommendationsLoading(false);
            }
        };

        fetchRecommendations();

        return () => {
            isActive = false;
        };
    }, [anime]);

    // Handle anime click for navigation
    const handleAnimeClick = useCallback((clickedAnime) => {
        const isMobile = window.innerWidth < 1024;
        if (isMobile && clickedAnime?._id) {
            setSelectedAnimeForMobile(clickedAnime);
        } else if (clickedAnime?._id) {
            router.push(`/anime-detail?id=${clickedAnime._id}`);
        }
    }, [router]);

    useEffect(() => {
        const cleanup = loadAnimeDetails();
        return () => {
            if (typeof cleanup === 'function') cleanup();
        };
    }, [loadAnimeDetails]);

    const handleWatchNow = () => {
        if (!anime) return;
        const firstEpisode = anime.episodes_list?.[0]?.episode_number || 1;
        const safeEpisode = Number.isFinite(Number(firstEpisode)) ? Number(firstEpisode) : 1;
        router.push(`/watch?id=${encodeURIComponent(animeId)}&ep=${safeEpisode}`);
    };

    if (loading) return <PageSkeleton />;

    if (error) {
        return (
            <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center p-4">
               <ErrorComponent message={error} onRetry={loadAnimeDetails} />
            </div>
        );
    }
    
    if (!anime) {
        return (
            <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center p-4">
                <NotFoundComponent 
                    title="Anime Not Found" 
                    message="We couldn't find details for this anime. It might have been removed or the ID is incorrect."
                    actionText="Go Back"
                    onAction={() => router.back()}
                />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
            <style jsx global>{`
                .line-clamp-1 { display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
                .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
                .line-clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
                .line-clamp-4 { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
                @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
                .animate-fade-in { animation: fade-in 0.3s ease-out forwards; }
                @keyframes slide-up-fade { from { opacity: 0; transform: translateY(40px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
                @media (max-width: 640px) { @keyframes slide-up-fade { from { opacity: 0; transform: translateY(100%); } to { opacity: 1; transform: translateY(0); } } }
                .animate-slide-up-fade { animation: slide-up-fade 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                
                /* Enhanced mobile touch interactions */
                @media (max-width: 768px) {
                    .touch-target { min-height: 44px; min-width: 44px; }
                    .mobile-text-sm { font-size: 0.875rem; line-height: 1.25rem; }
                    .mobile-text-base { font-size: 1rem; line-height: 1.5rem; }
                    .mobile-text-lg { font-size: 1.125rem; line-height: 1.75rem; }
                    .mobile-text-xl { font-size: 1.25rem; line-height: 1.75rem; }
                    .mobile-text-2xl { font-size: 1.5rem; line-height: 2rem; }
                    .mobile-text-3xl { font-size: 1.875rem; line-height: 2.25rem; }
                    .mobile-p-2 { padding: 0.5rem; }
                    .mobile-p-3 { padding: 0.75rem; }
                    .mobile-p-4 { padding: 1rem; }
                    .mobile-p-6 { padding: 1.5rem; }
                    .mobile-gap-2 { gap: 0.5rem; }
                    .mobile-gap-3 { gap: 0.75rem; }
                    .mobile-gap-4 { gap: 1rem; }
                    .mobile-gap-6 { gap: 1.5rem; }
                }
                
                /* Smooth scrolling for mobile */
                @media (max-width: 768px) {
                    html { scroll-behavior: smooth; }
                    .mobile-scroll-snap { scroll-snap-type: y mandatory; }
                    .mobile-scroll-snap > * { scroll-snap-align: start; }
                }
                
                /* Better focus states for accessibility */
                .focus-visible:focus-visible { 
                    outline: 2px solid #E50914; 
                    outline-offset: 2px; 
                }
                
                /* Improved button hover states for touch devices */
                @media (hover: none) {
                    .hover\:bg-red-700:hover { background-color: #b91c1c; }
                    .hover\:bg-gray-700\/80:hover { background-color: rgba(55, 65, 81, 0.8); }
                    .hover\:text-white:hover { color: white; }
                    .hover\:scale-105:hover { transform: scale(1.05); }
                }
            `}</style>
            <Header />

            {/* Hero Section */}
<section className="relative min-h-[60vh] md:min-h-[70vh] flex items-end overflow-hidden">
  {/* Background Image */}
  <div className="absolute inset-0">
    <Image
      src={anime.image_url || 'https://placehold.co/1920x1080?text=Anime'}
      alt={anime.title}
      fill sizes="100vw"
      className="object-cover scale-110 blur-sm"
      priority
      onError={(e) => e.currentTarget.src = 'https://placehold.co/1920x1080?text=Anime'}
    />
  </div>
  
  {/* Gradient Overlays */}
  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/0 to-[#0B0B0B]/20" />
  <div className="absolute inset-0 bg-gradient-to-r from-[#0B0B0B]/0 via-transparent to-[#0B0B0B]/0" />

  {/* Hero Content */}
  <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 w-full pb-8 pt-12">
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-center lg:items-end">
      {/* Anime Poster */}
      <div className="w-32 sm:w-40 md:w-48 lg:w-56 flex-shrink-0 relative group">
        <div className="relative overflow-hidden rounded-xl shadow-2xl border border-gray-700/50 group-hover:border-[#E50914]/50 transition-all duration-300">
          <Image
            src={anime.image_url || 'https://placehold.co/224x336?text=Image'}
            alt={anime.title}
            width={224}
            height={336}
            className="w-full h-auto object-cover transition-transform duration-500 group-hover:scale-105"
            priority
            onError={(e) => e.currentTarget.src = 'https://placehold.co/224x336?text=Image'}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        </div>
        
        {/* Status Badge */}
        {anime.status && (
          <div className="absolute -top-2 -right-2">
            <span className={`px-2 py-1 text-xs font-bold rounded-full backdrop-blur-sm border ${
              anime.status.toLowerCase().includes('airing') 
                ? 'bg-green-600/90 border-green-500 text-white' 
                : anime.status.toLowerCase().includes('finished') 
                ? 'bg-blue-600/90 border-blue-500 text-white' 
                : 'bg-gray-600/90 border-gray-500 text-white'
            }`}>
              {anime.status.replace(/_/g, ' ')}
            </span>
          </div>
        )}
      </div>

      {/* Anime Info */}
      <div className="flex-1 text-center lg:text-left space-y-4">
        {/* Title */}
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white leading-tight">
            {anime.title_english || anime.title}
          </h1>
          {anime.title_japanese && anime.title_japanese !== anime.title_english && (
            <p className="text-sm sm:text-base md:text-lg text-gray-400 font-medium">
              {anime.title_japanese}
            </p>
          )}
        </div>

        {/* Meta Information */}
        <div className="flex flex-wrap justify-center lg:justify-start items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-1.5 bg-gray-900/80 backdrop-blur-sm px-3 py-1.5 rounded-full border border-gray-700/50">
            <Star className="w-4 h-4 text-yellow-400 fill-current" />
            <span className="font-semibold text-yellow-400 text-sm">{formatScore(anime.score)}</span>
          </div>
          
          <div className="flex items-center gap-1.5 bg-gray-900/80 backdrop-blur-sm px-3 py-1.5 rounded-full border border-gray-700/50">
            <Film className="w-3.5 h-3.5 text-gray-300" />
            <span className="text-gray-300 font-medium text-sm">{anime.aired_from_year || 'N/A'}</span>
          </div>
          
          <div className="flex items-center gap-1.5 bg-gray-900/80 backdrop-blur-sm px-3 py-1.5 rounded-full border border-gray-700/50">
            <Tv className="w-3.5 h-3.5 text-gray-300" />
            <span className="text-gray-300 font-medium text-sm capitalize">{anime.type || 'TV'}</span>
          </div>
          
          <div className="flex items-center gap-1.5 bg-gray-900/80 backdrop-blur-sm px-3 py-1.5 rounded-full border border-gray-700/50">
            <span className="text-gray-300 font-medium text-sm">{anime.episodes || '?'} Episodes</span>
          </div>
        </div>

        {/* Genres */}
        {anime.genre && anime.genre.length > 0 && (
          <div className="flex flex-wrap justify-center lg:justify-start gap-2">
            {anime.genre.slice(0, 4).map((genre, index) => (
              <Link key={index} href={`/search?genre=${encodeURIComponent(genre)}`} className="bg-gray-900/80 text-gray-100 px-2.5 py-1 rounded-full text-xs font-medium border border-gray-600 hover:border-[#E50914] hover:text-white backdrop-blur-sm transition-colors">
                {genre}
              </Link>
            ))}
          </div>
        )}

        {/* Description */}
        <div className="max-w-3xl mx-auto lg:mx-0">
          <p className={`text-gray-300 text-sm sm:text-base leading-relaxed ${!showFullDescription ? 'line-clamp-3' : ''}`}>
            {anime.background || 'No background information available.'}
          </p>
          
          {/* Show More / Less Button */}
          {anime.background && anime.background.length > 200 && (
            <button
              onClick={() => setShowFullDescription(!showFullDescription)}
              className="text-white hover:text-red-300 text-sm font-semibold mt-2 underline underline-offset-4 decoration-[#E50914] transition-colors flex items-center gap-1"
              aria-expanded={showFullDescription}
            >
              {showFullDescription ? 'Show Less' : 'Read More'}
              <span className="text-xs">{showFullDescription ? '↑' : '↓'}</span>
            </button>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap justify-center lg:justify-start items-center gap-3 pt-2">
          <button
            onClick={handleWatchNow}
            className="bg-[#E50914] hover:bg-red-700 text-white px-6 py-3 rounded-lg font-semibold flex items-center gap-2 transition-all duration-200 text-sm shadow-lg hover:shadow-red-500/25 transform hover:scale-105"
          >
            <Play className="w-5 h-5" />
            Watch Now
          </button>
          
          <button
            onClick={() => toggleWatchlist(anime._id)}
            className={`p-3 rounded-lg transition-all duration-200 border backdrop-blur-sm ${
              isInWatchlist 
                ? 'bg-blue-600/80 border-blue-500 text-white shadow-lg hover:shadow-blue-500/25' 
                : 'bg-gray-800/80 border-gray-600 text-gray-300 hover:bg-gray-700/80 hover:border-gray-500'
            }`}
            title={isInWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
          >
            <Bookmark className={`w-5 h-5 ${isInWatchlist ? 'fill-current' : ''}`} />
          </button>
          
          <button
            onClick={() => toggleFavorites(anime._id)}
            className={`p-3 rounded-lg transition-all duration-200 border backdrop-blur-sm ${
              isInFavorites 
                ? 'bg-red-600/80 border-red-500 text-white shadow-lg hover:shadow-red-500/25' 
                : 'bg-gray-800/80 border-gray-600 text-gray-300 hover:bg-gray-700/80 hover:border-gray-500'
            }`}
            title={isInFavorites ? 'In Favorites' : 'Add to Favorites'}
          >
            <Heart className={`w-5 h-5 ${isInFavorites ? 'fill-current' : ''}`} />
          </button>
          
          <ShareButton
            url={() => animeUrl(anime._id)}
            title={anime.title_english || anime.title}
            text={`Watch ${anime.title_english || anime.title} on sakuraTV`}
            className="p-3 rounded-lg transition-all duration-200 border border-gray-600 bg-gray-800/80 text-gray-300 hover:bg-gray-700/80 hover:border-gray-500 backdrop-blur-sm"
          />
        </div>
      </div>
    </div>
  </div>
</section>

            


            {/* Main Content */}
            <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                        {/* The synopsis is shown once, at the top (with Read More). */}
                        <InfoCard title="Details" icon={<Tv className="w-5 h-5 text-[#E50914]" />}>
                            <div className="space-y-1">
                                <DetailItem 
                                    label="Japanese Title" 
                                    value={anime.title_japanese} 
                                    icon={<Tag className="w-3.5 h-3.5" />}
                                />
                                <DetailItem 
                                    label="Aired" 
                                    value={anime.aired_string} 
                                    icon={<Calendar className="w-3.5 h-3.5" />}
                                />
                                <DetailItem 
                                    label="Type" 
                                    value={anime.type} 
                                    icon={<Tv className="w-3.5 h-3.5" />}
                                />
                                <DetailItem 
                                    label="Premiered" 
                                    value={anime.premiered} 
                                    icon={<Calendar className="w-3.5 h-3.5" />}
                                />
                                <DetailItem 
                                    label="Episodes" 
                                    value={anime.episodes} 
                                    icon={<Film className="w-3.5 h-3.5" />}
                                />
                                <DetailItem 
                                    label="Source" 
                                    value={anime.source} 
                                    icon={<Book className="w-3.5 h-3.5" />}
                                />
                                <DetailItem 
                                    label="Duration" 
                                    value={anime.duration} 
                                    icon={<Clock className="w-3.5 h-3.5" />}
                                />
                                <DetailItem 
                                    label="Studios" 
                                    value={anime.studio} 
                                    icon={<Building className="w-3.5 h-3.5" />}
                                />
                                <DetailItem 
                                    label="Status" 
                                    value={anime.status} 
                                    icon={<Activity className="w-3.5 h-3.5" />}
                                />
                                <DetailItem 
                                    label="Rating" 
                                    value={anime.rating} 
                                    icon={<Star className="w-3.5 h-3.5" />}
                                />
                            </div>
                        </InfoCard>
                        
                        {anime.genre.length > 0 && (
                            <InfoCard title="Genres" icon={<Tag className="w-5 h-5 text-[#E50914]" />}>
                                <div className="flex flex-wrap gap-2">
                                    {anime.genre.map((g, index) => g && (
                                        <Link key={index} href={`/search?genre=${encodeURIComponent(g)}`} className="bg-gray-800 text-gray-100 px-3 py-1.5 rounded-full text-xs font-medium border border-gray-600 hover:border-[#E50914] hover:text-white transition-colors">
                                            {g}
                                        </Link>
                                    ))}
                                </div>
                            </InfoCard>
                        )}
                        
                        {/* Character Section */}
                        {anime.characters && anime.characters.length > 0 && (
                            <InfoCard title="Characters" icon={<Star className="w-5 h-5 text-[#E50914]" />}>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {anime.characters.slice(0, 6).map((character, index) => (
                                        <div key={index} className="group bg-gray-900/30 rounded-lg p-3 border border-gray-700/30 hover:border-gray-600/50 transition-all duration-300">
                                            <div className="flex items-center gap-3">
                                                <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-700 flex-shrink-0">
                                                    <Image
                                                        src={character.image_url || 'https://placehold.co/48x48?text=Character'}
                                                        alt={character.name}
                                                        width={48}
                                                        height={48}
                                                        className="w-full h-full object-cover"
                                                        onError={(e) => e.currentTarget.src = 'https://placehold.co/48x48?text=Character'}
                                                    />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="font-semibold text-white text-sm group-hover:text-[#E50914] transition-colors line-clamp-1">
                                                        {character.name}
                                                    </h4>
                                                    <p className="text-gray-400 text-xs line-clamp-1">
                                                        {character.role || 'Character'}
                                                    </p>
                                                    {character.description && (
                                                        <p className="text-gray-500 text-xs line-clamp-1 mt-1">
                                                            {character.description}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                {anime.characters.length > 6 && (
                                    <div className="text-center mt-3">
                                        <button className="text-[#E50914] hover:text-red-400 text-xs font-medium transition-colors">
                                            View All Characters ({anime.characters.length})
                                        </button>
                                    </div>
                                )}
                            </InfoCard>
                        )}
                    </div>

                    <div className="space-y-4">
                        <InfoCard title="Statistics" icon={<Trophy className="w-5 h-5 text-[#E50914]" />}>
                            <div className="space-y-3">
                                <div className="bg-gradient-to-r from-yellow-500/20 to-yellow-600/10 p-3 rounded-lg border border-yellow-500/30">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Star className="w-4 h-4 text-yellow-400 fill-current" />
                                            <span className="text-gray-300 font-medium text-sm">Score</span>
                                        </div>
                                        <span className="text-xl font-bold text-yellow-400">{formatScore(anime.score)}</span>
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-2">
                                    <div className="bg-gray-900/50 p-2.5 rounded-lg text-center border border-gray-700/30 hover:border-gray-600/50 transition-colors">
                                        <div className="text-base font-bold text-white mb-1">#{anime.rank || 'N/A'}</div>
                                        <div className="text-gray-400 text-xs">Rank</div>
                                    </div>
                                    <div className="bg-gray-900/50 p-2.5 rounded-lg text-center border border-gray-700/30 hover:border-gray-600/50 transition-colors">
                                        <div className="text-base font-bold text-white mb-1">#{anime.popularity || 'N/A'}</div>
                                        <div className="text-gray-400 text-xs">Popularity</div>
                                    </div>
                                </div>
                                
                                <div className="bg-gradient-to-r from-blue-500/20 to-blue-600/10 p-3 rounded-lg border border-blue-500/30">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Heart className="w-4 h-4 text-blue-400" />
                                            <span className="text-gray-300 font-medium text-sm">Members</span>
                                        </div>
                                        <span className="text-lg font-bold text-blue-400">
                                            {anime.members ? `${(anime.members / 1000).toFixed(1)}K` : 'N/A'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </InfoCard>
                        
                        {/* Quick Actions */}
                        <InfoCard title="Quick Actions" icon={<Plus className="w-5 h-5 text-[#E50914]" />}>
                            <div className="space-y-2">
                                <button 
                                    onClick={handleWatchNow}
                                    className="w-full bg-[#E50914] hover:bg-red-700 text-white py-2.5 px-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors text-sm"
                                >
                                    <Play className="w-4 h-4" />
                                    Watch Now
                                </button>
                                
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        onClick={() => toggleWatchlist(anime._id)}
                                        className={`py-2 px-2 rounded-lg font-medium flex items-center justify-center gap-1.5 transition-colors text-xs ${
                                            isInWatchlist 
                                                ? 'bg-blue-600/80 text-white border border-blue-500' 
                                                : 'bg-gray-800/80 text-gray-300 border border-gray-600 hover:bg-gray-700/80'
                                        }`}
                                    >
                                        <Bookmark className={`w-3.5 h-3.5 ${isInWatchlist ? 'fill-current' : ''}`} />
                                        {isInWatchlist ? 'Watching' : 'Watchlist'}
                                    </button>
                                    
                                    <button
                                        onClick={() => toggleFavorites(anime._id)}
                                        className={`py-2 px-2 rounded-lg font-medium flex items-center justify-center gap-1.5 transition-colors text-xs ${
                                            isInFavorites 
                                                ? 'bg-red-600/80 text-white border border-red-500' 
                                                : 'bg-gray-800/80 text-gray-300 border border-gray-600 hover:bg-gray-700/80'
                                        }`}
                                    >
                                        <Heart className={`w-3.5 h-3.5 ${isInFavorites ? 'fill-current' : ''}`} />
                                        {isInFavorites ? 'Liked' : 'Like'}
                                    </button>
                                </div>
                            </div>
                        </InfoCard>
                    </div>
                </div>
            </main>


            {/* Recommendations Section */}
            {(recommendations.length > 0 || recommendationsLoading) && (
                <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <div className="mb-6">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                            <div>
                                <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2 flex items-center gap-2">
                                    <Trophy className="w-6 h-6 text-[#E50914]" />
                                    More Like This
                                </h2>
                                <p className="text-gray-400 text-sm sm:text-base">Discover similar anime you might enjoy</p>
                            </div>
                            
                            {recommendations.length > 0 && !recommendationsLoading && (
                                <div className="flex items-center gap-2 text-xs text-gray-400">
                                    <span>Based on genres:</span>
                                    <div className="flex gap-1">
                                        {anime.genre.slice(0, 2).map((genre, index) => (
                                            <span key={index} className="bg-[#E50914]/20 text-[#E50914] px-2 py-1 rounded-full text-xs">
                                                {genre}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                    
                    {recommendationsLoading ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
                            {[...Array(10)].map((_, i) => <SkeletonCard key={i} />)}
                        </div>
                    ) : (
                        <>
                           {recommendations.length > 0 ? (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
                                        {recommendations.map((recommendedAnime) => (
                                            <AnimeCard
                                                key={recommendedAnime._id}
                                                anime={recommendedAnime}
                                                onAnimeClick={handleAnimeClick}
                                                isWatchlisted={watchlistIds.has(String(recommendedAnime._id))}
                                                isFavorited={favoriteIds.has(String(recommendedAnime._id))}
                                                onToggleWatchlist={toggleWatchlist}
                                                onToggleFavorite={toggleFavorites}
                                            />
                                        ))}
                                    </div>
                                    
                                    {/* View More Recommendations */}
                                    <div className="text-center">
                                        <button className="bg-gradient-to-r from-[#E50914] to-red-600 hover:from-red-600 hover:to-red-700 text-white px-6 py-2.5 rounded-lg font-semibold transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-red-500/25 text-sm">
                                            Discover More Anime
                                        </button>
                                    </div>
                                </div>
                           ) : (
                                <div className="text-center py-8">
                                    <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700/50 max-w-sm mx-auto">
                                        <Trophy className="w-10 h-10 text-gray-500 mx-auto mb-3" />
                                        <h3 className="text-lg font-semibold text-white mb-2">No Recommendations Found</h3>
                                        <p className="text-gray-400 mb-4 text-sm">We couldn&apos;t find similar anime based on this title&apos;s genres.</p>
                                        <button
                                            onClick={() => router.push('/search')}
                                            className="bg-[#E50914] hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors text-sm"
                                        >
                                            Browse All Anime
                                        </button>
                                    </div>
                                </div>
                           )}
                        </>
                    )}
                </section>
            )}

            {/* Mobile Popup */}
            {selectedAnimeForMobile && (
                <MobileAnimePopup
                    anime={selectedAnimeForMobile}
                    onClose={() => setSelectedAnimeForMobile(null)}
                    onWatchNow={() => {
                        if (selectedAnimeForMobile?._id) {
                            router.push(`/anime-detail?id=${selectedAnimeForMobile._id}`);
                        }
                        setSelectedAnimeForMobile(null);
                    }}
                    isWatchlisted={watchlistIds.has(String(selectedAnimeForMobile._id))}
                    isFavorited={favoriteIds.has(String(selectedAnimeForMobile._id))}
                    onToggleWatchlist={toggleWatchlist}
                    onToggleFavorite={toggleFavorites}
                />
            )}
        </div>
    );
};

const AnimeDetailsPageWithSuspense = () => (
    <Suspense fallback={<PageSkeleton />}>
        <AnimeDetailsPage />
    </Suspense>
);

export default AnimeDetailsPageWithSuspense;
