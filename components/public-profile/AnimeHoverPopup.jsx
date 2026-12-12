'use client';
// Moved verbatim from app/public-profile/page.js.
import { useState, useEffect } from 'react';
import { Heart, Bookmark, Play, Star } from 'lucide-react';
import { ApiService } from './shared';
import { Skeleton } from './Skeleton';
import { formatScore } from '@/lib/utils';

const AnimeHoverPopup = ({ anime: initialAnime, onAnimeClick, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
    const [details, setDetails] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchDetails = async () => {
            if (!initialAnime?._id) return;
            setIsLoading(true);
            try {
                const fullDetails = await ApiService.getAnimeDetails(initialAnime._id);
                const genreString = fullDetails.genres || '';
                const genreArray = genreString.split(',').map(g => g.trim()).filter(Boolean);
                setDetails({ ...initialAnime, ...fullDetails, genre: genreArray });
            } catch (error) {
                console.error("Failed to fetch full anime details:", error);
                setDetails(initialAnime); // Fallback to initial data
            } finally {
                setIsLoading(false);
            }
        };
        fetchDetails();
    }, [initialAnime]);

    const anime = details || initialAnime;
    const synopsis = anime.background || anime.synopsis || 'No synopsis available.';
    
    if (isLoading) {
        return <div className="w-full min-h-60 rounded-xl bg-[#1c1c1f] border border-gray-700 shadow-2xl p-4"><Skeleton className="h-40 w-full" /></div>
    }

    return (
        <div className="w-full min-h-60 rounded-xl bg-[#1c1c1f] border border-gray-700 shadow-2xl p-4 text-white flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div>
                <h3 className="font-bold text-lg line-clamp-2 mb-2">{anime.title_english || anime.title}</h3>
                <div className="flex items-center gap-2 text-xs text-gray-400 mb-3 flex-wrap">
                    {anime.score && (<div className="flex items-center gap-1 text-yellow-400 font-semibold"><Star className="w-3.5 h-3.5 fill-current" /><span>{formatScore(anime.score)}</span></div>)}
                    {anime.score && <span className="text-gray-600">•</span>}
                    <span>{anime.type}</span>
                    <span className="text-gray-600">•</span>
                    <span>{anime.episodes || '?'} Ep</span>
                    {anime.status && <><span className="text-gray-600">•</span><span className="capitalize">{anime.status.replace(/_/g, ' ')}</span></>}
                </div>
                <p className="text-sm text-gray-300 line-clamp-4 mb-4">{synopsis}</p>
                {Array.isArray(anime.genre) && anime.genre.length > 0 && (<div className="flex flex-wrap gap-1.5 mb-4">{anime.genre.slice(0, 3).map(g => (<span key={g} className="text-xs bg-gray-700/50 px-2 py-1 rounded-full">{g}</span>))}</div>)}
            </div>
            <div className="flex items-center gap-2 mt-auto">
                <button onClick={() => onAnimeClick(anime)} className="flex-1 bg-[#E50914] hover:bg-red-700 text-white px-4 py-2 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors text-sm"><Play className="w-4 h-4" />Watch Now</button>
                <button onClick={(e) => { e.stopPropagation(); onToggleWatchlist(anime._id); }} className={`p-2 rounded-lg transition-colors ${isWatchlisted ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`} title={isWatchlisted ? "In Watchlist" : "Add to Watchlist"}><Bookmark className={`w-5 h-5 ${isWatchlisted ? 'fill-current' : ''}`} /></button>
                <button onClick={(e) => { e.stopPropagation(); onToggleFavorite(anime._id); }} className={`p-2 rounded-lg transition-colors ${isFavorited ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`} title={isFavorited ? "Favorited" : "Add to Favorites"}><Heart className={`w-5 h-5 ${isFavorited ? 'fill-current' : ''}`} /></button>
            </div>
        </div>
    );
};

export { AnimeHoverPopup };
