'use client';
// Moved verbatim from app/anime-detail/page.js.
import { useEffect, useRef, useMemo } from 'react';
import Image from 'next/image';
import { Play, Star, Bookmark, Heart, X } from 'lucide-react';
import { useClickOutside } from './shared';
import { formatScore } from '@/lib/utils';

// Mobile popup component
const MobileAnimePopup = ({ anime, onClose, onWatchNow, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
    const popupRef = useRef(null);
    
    // FIX: Moved useMemo hook to the top level of the component.
    // It's now called on every render, before any potential early returns.
    const genreArray = useMemo(() => (
        anime?.genres && typeof anime.genres === 'string' 
        ? anime.genres.split(',').map(g => g.trim()) 
        : []
    ), [anime?.genres]);

    useClickOutside(popupRef, onClose);

    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, []);

    if (!anime) return null;

    const synopsis = anime.background || 'No synopsis available.';

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
            <div
                ref={popupRef}
                className="w-full max-w-full sm:max-w-md bg-gradient-to-br from-[#1c1c1f] to-[#121212] border-t-2 sm:border-2 border-[#E50914]/50 rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col animate-slide-up-fade"
            >
                <div className="relative h-48 sm:h-64 rounded-t-2xl overflow-hidden flex-shrink-0">
                    <Image
                        src={anime.image_url || 'https://placehold.co/400x256/1a1a1a/666666?text=Anime'}
                        alt={anime.title_english || anime.title}
                        fill sizes="100vw"
                        className="w-full h-full object-cover"
                        onError={(e) => { e.currentTarget.src = 'https://placehold.co/400x256/1a1a1a/666666?text=Anime'; }}
                    />
                    
                    <div className="absolute inset-0 bg-gradient-to-t from-[#18181B] via-[#18181B]/70 to-transparent" />
                    <button onClick={onClose} className="absolute top-4 right-4 bg-black/60 p-2 rounded-full text-white hover:bg-black/80 transition-colors z-10" aria-label="Close popup">
                        <X className="w-5 h-5" />
                    </button>
                    <div className="absolute bottom-0 left-0 p-4 w-full">
                         <h3 className="font-bold text-xl sm:text-2xl text-white line-clamp-2">{anime.title_english || anime.title}</h3>
                    </div>
                </div>
                <div className="p-4 flex-1 overflow-y-auto no-scrollbar">
                    <div className="flex items-center gap-2 text-sm text-gray-400 mb-4 flex-wrap">
                        {anime.score && (<div className="flex items-center gap-1 text-yellow-400 font-semibold"><Star className="w-4 h-4 fill-current" /><span>{formatScore(anime.score)}</span></div>)}
                        {anime.score && <span className="text-gray-600">•</span>}
                        <span className="bg-gray-700/50 px-2 py-0.5 rounded text-gray-300">{anime.type}</span>
                        <span className="text-gray-600">•</span>
                        <span>{anime.episodes || '?'} Ep</span>
                        {anime.status && <><span className="text-gray-600">•</span><span className="capitalize">{anime.status.replace(/_/g, ' ')}</span></>}
                    </div>

                    {Array.isArray(genreArray) && genreArray.length > 0 && (
                         <div className="flex flex-wrap gap-2 mb-4">
                            {genreArray.map(g => (<span key={g} className="text-xs bg-gray-700/50 px-2.5 py-1 rounded-full">{g}</span>))}
                        </div>
                    )}
                    <p className="text-sm sm:text-base text-gray-300">{synopsis}</p>
                </div>
                <div className="flex items-center gap-3 p-4 border-t border-gray-700/50 flex-shrink-0 bg-[#1c1c1f]/50">
                    <button onClick={onWatchNow} className="flex-1 bg-[#E50914] hover:bg-red-700 text-white px-4 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-transform duration-200 transform hover:scale-105"><Play className="w-5 h-5" />Watch Now</button>
                    <button onClick={() => onToggleWatchlist(anime._id)} className={`p-3 rounded-lg transition-colors ${isWatchlisted ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`} title={isWatchlisted ? "In Watchlist" : "Add to Watchlist"} aria-pressed={isWatchlisted}><Bookmark className={`w-5 h-5 ${isWatchlisted ? 'fill-current' : ''}`} /></button>
                    <button onClick={() => onToggleFavorite(anime._id)} className={`p-3 rounded-lg transition-colors ${isFavorited ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`} title={isFavorited ? "Favorited" : "Add to Favorites"} aria-pressed={isFavorited}><Heart className={`w-5 h-5 ${isFavorited ? 'fill-current' : ''}`} /></button>
                </div>
            </div>
        </div>
    );
};

export { MobileAnimePopup };
