'use client';
// Moved verbatim from app/public-profile/page.js.
import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { Heart, Bookmark, Play, Star, X } from 'lucide-react';
import { ApiService, useClickOutside } from './shared';
import { Skeleton } from './Skeleton';
import { formatScore } from '@/lib/utils';

const MobileAnimePopup = ({ anime: initialAnime, onClose, onWatchNow, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
    const popupRef = useRef(null);
    const [details, setDetails] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useClickOutside(popupRef, onClose);

    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = 'unset'; };
    }, []);
    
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
                console.error("Failed to fetch full anime details for mobile popup:", error);
                setDetails(initialAnime);
            } finally {
                setIsLoading(false);
            }
        };
        fetchDetails();
    }, [initialAnime]);
    
    const anime = details || initialAnime;
    if (!anime) return null;

    const synopsis = anime.background || anime.synopsis || 'No synopsis available.';
    
    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
            <div ref={popupRef} className="w-full max-w-full sm:max-w-md bg-gradient-to-br from-[#1c1c1f] to-[#121212] border-t-2 sm:border-2 border-[#E50914]/50 rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col animate-slide-up-fade">
                <div className="relative h-48 sm:h-64 rounded-t-2xl overflow-hidden flex-shrink-0">
                    <Image src={anime.image_url || 'https://placehold.co/400x256'} alt={anime.title_english || anime.title} fill sizes="100vw" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#18181B] via-[#18181B]/70 to-transparent" />
                    <button onClick={onClose} className="absolute top-4 right-4 bg-black/60 p-2 rounded-full text-white z-10"><X className="w-5 h-5" /></button>
                    <div className="absolute bottom-0 left-0 p-4 w-full"><h3 className="font-bold text-xl sm:text-2xl text-white line-clamp-2">{anime.title_english || anime.title}</h3></div>
                </div>
                <div className="p-4 flex-1 overflow-y-auto">
                    {isLoading ? <Skeleton className="w-full h-24" /> : (
                        <>
                            <div className="flex items-center gap-2 text-sm text-gray-400 mb-4 flex-wrap">
                                {anime.score && <div className="flex items-center gap-1 text-yellow-400 font-semibold"><Star className="w-4 h-4 fill-current" /><span>{formatScore(anime.score)}</span></div>}
                                <span className="bg-gray-700/50 px-2 py-0.5 rounded text-gray-300">{anime.type}</span><span>{anime.episodes || '?'} Ep</span>
                            </div>
                            {Array.isArray(anime.genre) && anime.genre.length > 0 && (<div className="flex flex-wrap gap-2 mb-4">{anime.genre.map(g => (<span key={g} className="text-xs bg-gray-700/50 px-2.5 py-1 rounded-full">{g}</span>))}</div>)}
                            <p className="text-sm sm:text-base text-gray-300 line-clamp-5">{synopsis}</p>
                        </>
                    )}
                </div>
                <div className="flex items-center gap-3 p-4 border-t border-gray-700/50 flex-shrink-0 bg-[#1c1c1f]/50">
                    <button onClick={() => onWatchNow(anime)} className="flex-1 bg-[#E50914] hover:bg-red-700 text-white px-4 py-3 rounded-lg font-semibold flex items-center justify-center gap-2"><Play className="w-5 h-5" />Watch Now</button>
                    <button onClick={() => onToggleWatchlist(anime._id)} className={`p-3 rounded-lg transition-colors ${isWatchlisted ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`}><Bookmark className={`w-5 h-5 ${isWatchlisted ? 'fill-current' : ''}`} /></button>
                    <button onClick={() => onToggleFavorite(anime._id)} className={`p-3 rounded-lg transition-colors ${isFavorited ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`}><Heart className={`w-5 h-5 ${isFavorited ? 'fill-current' : ''}`} /></button>
                </div>
            </div>
        </div>
    );
};

export { MobileAnimePopup };
