'use client';
import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import {
Play, Star, Bookmark, Heart, Trophy, Film, Tv, Tag
} from 'lucide-react';
import { useProfileStore } from '@/lib/profileStore';
import Header from '@/components/Header';
import { ErrorComponent, NotFoundComponent } from '@/components/StatusComponents';

// --- API Service ---
class AnimeDetailsApiService {
static baseUrl = (() => {
    const configured = process.env.NEXT_PUBLIC_API_URL;
    const fallback = 'http://localhost:3001/api';
    try {
        const url = new URL(configured || fallback);
        if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('Invalid protocol');
        return url.toString().replace(/\/$/, '');
    } catch {
        return fallback;
    }
})();

static async request(endpoint, { timeoutMs = 10000 } = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(new Error('Request timed out')), timeoutMs);
    try {
    const response = await fetch(url, { signal: controller.signal, headers: { 'Accept': 'application/json' } });
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return await response.json();
    } catch (error) {
    console.error('API request failed:', error);
    throw new Error(`Failed to fetch data from ${url}.`);
    } finally {
    clearTimeout(timeoutId);
    }
}

static getAnimeDetails(id) {
    if (!id) throw new Error('Anime ID is required.');
    const safeId = encodeURIComponent(String(id));
    return this.request(`/anime/${safeId}`);
}

static async searchAnime(query, filters = {}) {
    const params = new URLSearchParams({
    q: query || '',
    page: String(filters.page || 1),
    limit: String(filters.limit || 20)
    });
    const data = await this.request(`/anime/search?${params.toString()}`);
    return data.results || data || [];
}
}

// (Removed unused custom hooks for safety and clarity)


// --- UI Components ---

const Skeleton = ({ className }) => (
<div className={`animate-pulse rounded-md bg-gray-700/50 ${className}`} />
);

const PageSkeleton = () => (
    <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
        <Header />
        <section className="relative min-h-[50vh] md:min-h-[400px] flex items-end p-4">
            <Skeleton className="absolute inset-0" />
            <div className="relative container mx-auto w-full pb-8 pt-24">
                <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-center md:items-end">
                    <Skeleton className="w-36 h-56 sm:w-48 sm:h-72 rounded-lg flex-shrink-0" />
                    <div className="flex-1 text-center md:text-left space-y-4 w-full">
                        <Skeleton className="h-10 w-3/4 mx-auto md:mx-0" />
                        <Skeleton className="h-6 w-2/3 mx-auto md:mx-0" />
                        <Skeleton className="h-4 w-full" />
                        <div className="flex gap-3 justify-center md:justify-start">
                            <Skeleton className="h-12 w-32" />
                            <Skeleton className="h-12 w-12" />
                        </div>
                    </div>
                </div>
            </div>
        </section>
        <main className="container mx-auto p-4 py-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6"><Skeleton className="h-64 w-full rounded-xl" /></div>
                <div className="space-y-6"><Skeleton className="h-64 w-full rounded-xl" /></div>
            </div>
        </main>
    </div>
);

const InfoCard = ({ title, icon, children }) => (
    <div className="bg-[#18181B] rounded-xl p-4 sm:p-6 border border-gray-700/50">
        <h2 className="text-xl sm:text-2xl font-bold text-white mb-4 flex items-center gap-3">
            {icon} {title}
        </h2>
        {children}
    </div>
);

const DetailItem = ({ label, value }) => (
    <div className="flex justify-between items-start py-2 border-b border-gray-700/30">
        <span className="text-gray-400 text-sm">{label}</span>
        <span className="text-white font-medium text-sm text-right">{value || 'N/A'}</span>
    </div>
);

// --- Main Page Component ---
const AnimeDetailsPage = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const animeIdRaw = searchParams.get('id');
    const animeId = animeIdRaw ? String(animeIdRaw) : '';

    const [anime, setAnime] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showFullDescription, setShowFullDescription] = useState(false);
    const [imageSrc, setImageSrc] = useState('');

    const { watchlist, favorites, toggleWatchlist, toggleFavorites } = useProfileStore();
    const isInWatchlist = watchlist.some(a => String(a._id) === animeId);
    const isInFavorites = favorites.some(a => String(a._id) === animeId);
    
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
            animeData.genre = Array.isArray(animeData.genre) ? animeData.genre : (animeData.genre?.split(',').map(g => g.trim()) || []);
            if (!isActive) return;
            setAnime(animeData);
            const candidate = animeData.image_url || '';
            setImageSrc(candidate || 'https://placehold.co/600x900?text=Anime');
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
        const cleanup = loadAnimeDetails();
        return () => {
            if (typeof cleanup === 'function') cleanup();
        };
    }, [loadAnimeDetails]);

    const handleWatchNow = () => {
        if (!anime) return;
        const firstEpisode = anime.episodes_list?.[0]?.episode_number || 1;
        const safeEpisode = Number.isFinite(Number(firstEpisode)) ? Number(firstEpisode) : 1;
        router.push(`/watch?id=${encodeURIComponent(animeId)}&episode=${safeEpisode}`);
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
    
    const description = anime.background || 'No background information available.';

    return (
        <div className="min-h-screen bg-[#0B0B0B] text-gray-300">
            <style jsx global>{`.line-clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }`}</style>
            <Header />

            {/* Hero Section */}
<<<<<<< HEAD
            <section className="relative min-h-[70vh] md:min-h-[500px] flex items-end">
                <div className="absolute inset-0">
                    <Image src={imageSrc || 'https://placehold.co/1200x600?text=Anime'} alt={anime.title || 'Anime'} fill style={{ objectFit: "cover" }} className="opacity-30" priority onError={() => setImageSrc('https://placehold.co/1200x600?text=Anime')} />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/80 to-transparent" />
                </div>
                <div className="relative container mx-auto px-4 w-full pb-8 pt-24">
                    <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-center lg:items-end">
                        <div className="w-40 sm:w-56 flex-shrink-0">
                            <Image src={imageSrc || 'https://placehold.co/600x900?text=Anime'} alt={anime.title || 'Anime'} width={224} height={336} className="w-full h-auto object-cover rounded-xl shadow-2xl border border-gray-700" onError={() => setImageSrc('https://placehold.co/600x900?text=Anime')} />
                        </div>
                        <div className="flex-1 text-center lg:text-left">
                            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-3 text-white">
                                {anime.title_english || anime.title}
                            </h1>
                            <div className="flex flex-wrap justify-center lg:justify-start items-center gap-x-3 gap-y-2 mb-4 text-gray-300 text-sm">
                                <div className="flex items-center gap-1.5"><Star className="w-4 h-4 text-yellow-400 fill-current" /><span className="font-semibold">{anime.score || 'N/A'}</span></div>
                                <span className="text-gray-500">•</span><span>{anime.aired_from_year || 'N/A'}</span>
                                <span className="text-gray-500">•</span><span className="capitalize">{anime.type || 'TV'}</span>
                                <span className="text-gray-500">•</span><span>{anime.episodes || '?'} Ep</span>
                            </div>
                            <p className={`text-gray-400 text-sm leading-relaxed mb-4 max-w-3xl mx-auto lg:mx-0 ${!showFullDescription ? 'line-clamp-3' : ''}`}>
                                {description}
                            </p>
                            {description.length > 200 && (
                                <button onClick={() => setShowFullDescription(!showFullDescription)} className="text-[#E50914] hover:text-red-400 text-sm mb-5 transition-colors">
                                    {showFullDescription ? 'Show Less' : 'Read More'}
                                </button>
                            )}
                            <div className="flex flex-wrap justify-center lg:justify-start items-center gap-3">
                                <button onClick={handleWatchNow} className="bg-[#E50914] hover:bg-red-700 text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2 transition-colors text-base">
                                    <Play className="w-5 h-5" />Watch Now
                                </button>
                                <button onClick={() => animeId && toggleWatchlist(animeId)} className={`p-3 rounded-xl transition-colors border ${isInWatchlist ? 'bg-blue-600/80 border-blue-500' : 'bg-gray-800/80 border-gray-600'}`} title={isInWatchlist ? 'In Watchlist' : 'Add to Watchlist'}>
                                    <Bookmark className="w-5 h-5" />
                                </button>
                                <button onClick={() => animeId && toggleFavorites(animeId)} className={`p-3 rounded-xl transition-colors border ${isInFavorites ? 'bg-red-600/80 border-red-500' : 'bg-gray-800/80 border-gray-600'}`} title={isInFavorites ? 'In Favorites' : 'Add to Favorites'}>
                                    <Heart className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
=======
<section className="relative min-h-[70vh] md:min-h-[300px] flex items-end overflow-hidden">
  {/* Blurred Background Poster
  <div
    className="absolute inset-0 opacity-30"
    style={{
      backgroundImage: `url(${anime.image_url})`,
      backgroundPosition: 'center',
      backgroundSize: 'cover',
      backgroundRepeat: 'no-repeat',
      filter: 'blur(12px)',
      transform: 'scale(1.2)',
    }}
  /> */}

  {/* Gradient Overlay */}
  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/80 to-transparent" />

  {/* Hero Content */}
  <div className="relative container mx-auto px-4 w-full pb-8 pt-10">
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-center lg:items-end">
      {/* Anime Poster */}
      <div className="w-40 sm:w-56 flex-shrink-0">
        <Image
          src={anime.image_url}
          alt={anime.title}
          width={224}
          height={336}
          className="w-full h-auto object-cover rounded-xl shadow-2xl border border-gray-700"
          priority
        />
      </div>

      {/* Anime Info */}
      <div className="flex-1 text-center lg:text-left">
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-3 text-white">
          {anime.title_english || anime.title}
        </h1>

        <div className="flex flex-wrap justify-center lg:justify-start items-center gap-x-3 gap-y-2 mb-4 text-gray-300 text-sm">
          <div className="flex items-center gap-1.5">
            <Star className="w-4 h-4 text-yellow-400 fill-current" />
            <span className="font-semibold">{anime.score || 'N/A'}</span>
          </div>
          <span className="text-gray-500">•</span>
          <span>{anime.aired_from_year || 'N/A'}</span>
          <span className="text-gray-500">•</span>
          <span className="capitalize">{anime.type || 'TV'}</span>
          <span className="text-gray-500">•</span>
          <span>{anime.episodes || '?'} Ep</span>
        </div>

        {/* Description */}
        <p className={`text-gray-400 text-sm leading-relaxed mb-4 max-w-3xl mx-auto lg:mx-0 ${!showFullDescription ? 'line-clamp-3' : ''}`}>
          {anime.background || 'No background information available.'}
        </p>

        {/* Show More / Less Button */}
        {anime.background?.length > 200 && (
          <button
            onClick={() => setShowFullDescription(!showFullDescription)}
            className="text-[#E50914] hover:text-red-400 text-sm mb-5 transition-colors"
          >
            {showFullDescription ? 'Show Less' : 'Read More'}
          </button>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap justify-center lg:justify-start items-center gap-3">
          <button
            onClick={handleWatchNow}
            className="bg-[#E50914] hover:bg-red-700 text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2 transition-colors text-base"
          >
            <Play className="w-5 h-5" />Watch Now
          </button>
          <button
            onClick={() => toggleWatchlist(animeId)}
            className={`p-3 rounded-xl transition-colors border ${
              isInWatchlist ? 'bg-blue-600/80 border-blue-500' : 'bg-gray-800/80 border-gray-600'
            }`}
            title={isInWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
          >
            <Bookmark className="w-5 h-5" />
          </button>
          <button
            onClick={() => toggleFavorites(animeId)}
            className={`p-3 rounded-xl transition-colors border ${
              isInFavorites ? 'bg-red-600/80 border-red-500' : 'bg-gray-800/80 border-gray-600'
            }`}
            title={isInFavorites ? 'In Favorites' : 'Add to Favorites'}
          >
            <Heart className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  </div>
</section>

            
>>>>>>> c22105f727a7cc2c65d1d2cdf323d02ec97dd626

            {/* Main Content */}
            <main className="container mx-auto px-4 py-8 sm:py-12">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-8">
                        <InfoCard title="Synopsis" icon={<Film className="w-6 h-6 text-[#E50914]" />}>
                            <p className="text-gray-300 leading-relaxed text-sm sm:text-base">{anime.background || 'No synopsis available.'}</p>
                        </InfoCard>
                        <InfoCard title="Details" icon={<Tv className="w-6 h-6 text-[#E50914]" />}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
                                <DetailItem label="Japanese Title" value={anime.title_japanese} />
                                <DetailItem label="Aired" value={anime.aired_string} />
                                <DetailItem label="Type" value={anime.type} />
                                <DetailItem label="Premiered" value={anime.premiered} />
                                <DetailItem label="Episodes" value={anime.episodes} />
                                <DetailItem label="Source" value={anime.source} />
                                <DetailItem label="Duration" value={anime.duration} />
                                <DetailItem label="Studios" value={anime.studio} />
                                <DetailItem label="Status" value={anime.status} />
                                <DetailItem label="Rating" value={anime.rating} />
                            </div>
                        </InfoCard>
                        {anime.genre.length > 0 && (
                            <InfoCard title="Genres" icon={<Tag className="w-6 h-6 text-[#E50914]" />}>
                                <div className="flex flex-wrap gap-2">
                                    {anime.genre.map(g => g && <span key={g} className="bg-gray-800/50 px-3 py-1.5 rounded-full text-sm border border-gray-600">{g}</span>)}
                                </div>
                            </InfoCard>
                        )}
                    </div>

                    <div className="space-y-6">
                        <InfoCard title="Statistics" icon={<Trophy className="w-5 h-5 text-[#E50914]" />}>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div className="bg-gray-900/50 p-3 rounded-lg text-center border border-gray-700/30">
                                    <div className="flex items-center justify-center gap-1 font-bold text-lg text-yellow-400 mb-1"><Star className="w-4 h-4 fill-current"/>{anime.score || 'N/A'}</div>
                                    <div className="text-gray-400 text-xs">Score</div>
                                </div>
                                <div className="bg-gray-900/50 p-3 rounded-lg text-center border border-gray-700/30">
                                    <div className="font-bold text-lg text-white mb-1">#{anime.rank || 'N/A'}</div>
                                    <div className="text-gray-400 text-xs">Rank</div>
                                </div>
                                <div className="bg-gray-900/50 p-3 rounded-lg text-center border border-gray-700/30">
                                    <div className="font-bold text-lg text-white mb-1">#{anime.popularity || 'N/A'}</div>
                                    <div className="text-gray-400 text-xs">Popularity</div>
                                </div>
                                <div className="bg-gray-900/50 p-3 rounded-lg text-center border border-gray-700/30">
                                    <div className="font-bold text-lg text-white mb-1">{anime.members ? `${(anime.members / 1000).toFixed(1)}K` : 'N/A'}</div>
                                    <div className="text-gray-400 text-xs">Members</div>
                                </div>
                            </div>
                        </InfoCard>
                    </div>
                </div>
            </main>
        </div>
    );
};

const AnimeDetailsPageWithSuspense = () => (
    <Suspense fallback={<PageSkeleton />}>
        <AnimeDetailsPage />
    </Suspense>
);

export default AnimeDetailsPageWithSuspense;
