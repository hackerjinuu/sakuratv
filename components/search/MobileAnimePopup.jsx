'use client';
// Moved verbatim from app/search/page.js.
import { useState, useEffect, useMemo, useRef } from 'react';
import Image from 'next/image';
import { Star, Play, Plus, X } from 'lucide-react';
import ShareButton from '@/components/ShareButton';
import { animeUrl } from '@/lib/share';
import { useClickOutside } from './shared';
import { formatScore } from '@/lib/utils';

const MobileAnimePopup = ({ anime, onClose, onWatchNow }) => {
    const popupRef = useRef(null);
    const [imageError, setImageError] = useState(false);

    // FIX: Moved useMemo hook before the early return to follow Rules of Hooks.
    // Also added optional chaining to prevent errors if `anime` is null.
    const genreArray = useMemo(() => (
        anime?.genres && typeof anime.genres === 'string' 
        ? anime.genres.split(',').map(g => g.trim()) 
        : []
    ), [anime?.genres]);
    
    useClickOutside(popupRef, onClose);
    useEffect(() => {
        if (anime) { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = 'unset'; }; }
    }, [anime]);

    if (!anime) return null; // Early return

    const synopsis = anime.background || 'No synopsis available.';
    const imageUrl = imageError 
        ? 'https://placehold.co/400x256/1a1a1a/666666?text=Anime' 
        : anime.image_url || 'https://placehold.co/400x256/1a1a1a/666666?text=Anime';
        
    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
            <div ref={popupRef} className="w-full max-w-full sm:max-w-md bg-gradient-to-br from-[#1c1c1f] to-[#121212] border-t-2 sm:border-2 border-[#E50914]/50 rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col animate-slide-up-fade">
                <div className="relative h-48 sm:h-64 rounded-t-2xl overflow-hidden flex-shrink-0">
                    <Image 
                        src={imageUrl} 
                        alt={anime.title_english || anime.title} 
                        fill sizes="100vw"
                        className="object-cover" 
                        onError={() => setImageError(true)} 
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#18181B] via-[#18181B]/70 to-transparent" />
                    <button onClick={onClose} className="absolute top-4 right-4 bg-black/60 p-2 rounded-full text-white hover:bg-black/80 z-10"><X className="w-5 h-5" /></button>
                    <div className="absolute bottom-0 left-0 p-4 w-full"><h3 className="font-bold text-xl sm:text-2xl text-white line-clamp-2">{anime.title_english || anime.title}</h3></div>
                </div>
                <div className="p-4 flex-1 overflow-y-auto no-scrollbar"><div className="flex items-center gap-2 text-sm text-gray-400 mb-4 flex-wrap">{anime.score && <><div className="flex items-center gap-1 text-yellow-400 font-semibold"><Star className="w-4 h-4 fill-current" /><span>{formatScore(anime.score)}</span></div><span className="text-gray-600">•</span></>}<span className="bg-gray-700/50 px-2 py-0.5 rounded text-gray-300">{anime.type}</span><span className="text-gray-600">•</span><span>{anime.episodes || '?'} Ep</span>{anime.anime_genre && <><span className="text-gray-600">•</span><span>{anime.anime_genre}</span></>}
                {anime.status && <><span className="text-gray-600">•</span><span className="capitalize">{anime.status.replace(/_/g, ' ')}</span></>}</div>{Array.isArray(genreArray) && genreArray.length > 0 && <div className="flex flex-wrap gap-2 mb-4">{genreArray.map(g => <span key={g} className="text-xs bg-gray-700/50 px-2.5 py-1 rounded-full">{g}</span>)}</div>}<p className="text-sm sm:text-base text-gray-300">{synopsis}</p></div>
                <div className="flex items-center gap-3 p-4 border-t border-gray-700/50 flex-shrink-0 bg-[#1c1c1f]/50"><button onClick={onWatchNow} className="flex-1 bg-[#E50914] hover:bg-red-700 text-white px-4 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-transform hover:scale-105"><Play className="w-5 h-5" />Watch Now</button><button className="p-3 rounded-lg bg-gray-800/80 hover:bg-gray-700/80 border border-gray-600"><Plus className="w-6 h-6" /></button><ShareButton url={() => animeUrl(anime._id)} title={anime.title_english || anime.title} text={`Watch ${anime.title_english || anime.title} on sakuraTV`} className="p-3 rounded-lg bg-gray-800/80 hover:bg-gray-700/80 border border-gray-600" /></div>
            </div>
        </div>
    );
};

export { MobileAnimePopup };
