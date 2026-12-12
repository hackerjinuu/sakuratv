'use client';
// Moved verbatim from app/anime-detail/page.js.
import { useState, useRef, useMemo } from 'react';
import Image from 'next/image';
import { Play, Star } from 'lucide-react';
import { LazyAnimeHoverPopup } from './LazyAnimeHoverPopup';
import { formatScore } from '@/lib/utils';

const AnimeCard = ({ anime, onAnimeClick, isFavorited, isWatchlisted, onToggleFavorite, onToggleWatchlist }) => {
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [popupStyle, setPopupStyle] = useState({});
  const hoverTimeoutRef = useRef(null);
  const cardRef = useRef(null);
  const { image_url, title, title_english, type, episodes, score, aired_from_year, genres, status } = anime;
  const genreArray = useMemo(() => (typeof genres === 'string' ? genres.split(',').map(g => g.trim()) : (genres || [])), [genres]);
  
  const handleMouseEnter = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) return;
    clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => {
        if (cardRef.current) {
            const rect = cardRef.current.getBoundingClientRect();
            const popupWidth = 288, popupMargin = 16, spaceRight = window.innerWidth - rect.right;
            const style = { top: '-2rem', transformOrigin: 'left center' };
            if (spaceRight > popupWidth + popupMargin) style.left = `calc(100% + ${popupMargin}px)`;
            else { style.right = `calc(100% + ${popupMargin}px)`; style.transformOrigin = 'right center'; }
            setPopupStyle(style);
        }
        setIsHovered(true);
    }, 200);
  };
  
  const handleMouseLeave = () => {
    clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => setIsHovered(false), 300);
  };
  
  return (
    <div className="relative">
      <div ref={cardRef} className="group bg-[#18181B] rounded-xl overflow-hidden border border-gray-700/30 hover:border-gray-600/50 transition-all duration-300 hover:shadow-xl hover:shadow-black/20 transform hover:-translate-y-1 h-full flex flex-col" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
        <div className="aspect-[2/3] relative overflow-hidden poster-skeleton">
          <Image src={imageError ? 'https://placehold.co/400x600/1a1a1a/666666?text=No+Image' : image_url} alt={title_english || title || 'Anime cover'} fill sizes="(min-width: 1280px) 16vw, (min-width: 768px) 25vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-110" onError={() => setImageError(true)} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
            <button onClick={(e) => { e.stopPropagation(); onAnimeClick(anime); }} className="bg-[#E50914]/90 backdrop-blur-sm hover:bg-[#E50914] text-white p-4 rounded-full transition-all transform scale-0 group-hover:scale-100" aria-label={`Watch ${title_english || title}`}><Play className="w-6 h-6" /></button>
          </div>
          {status && <div className="absolute top-3 left-3"><span className={`px-2 py-1 text-xs font-medium rounded-full backdrop-blur-sm ${status.toLowerCase().includes('airing') ? 'bg-green-600/90' : status.toLowerCase().includes('finished') ? 'bg-blue-600/90' : 'bg-gray-600/90'} text-white`}>{status}</span></div>}
          <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity"><span className="bg-black/80 backdrop-blur-sm text-white px-2 py-1 rounded-full text-xs font-medium">{episodes || '?'} EP</span></div>
        </div>
        <div className="p-4 flex flex-col flex-1">
          <div className="flex-grow"><h3 className="font-bold text-white text-lg leading-tight mb-2 line-clamp-2 group-hover:text-[#E50914] transition-colors">{title_english || title}</h3><div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 mb-3"><div className="flex items-center gap-2 text-sm text-gray-400"><span className="px-2 py-1 bg-gray-700/50 rounded text-xs">{type || 'N/A'}</span><span>{aired_from_year || 'N/A'}</span></div><div className="flex items-center gap-1 shrink-0"><Star className="w-4 h-4 text-yellow-500" /><span className="text-yellow-500 font-semibold text-sm">{formatScore(score)}</span></div></div></div>
        </div>
        <div className="absolute inset-0 cursor-pointer" onClick={() => onAnimeClick(anime)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onAnimeClick(anime); }} aria-label={`View details for ${title_english || title}`} />
      </div>
      <div className={`absolute w-72 z-50 transition-all duration-200 ease-out hidden lg:block ${isHovered ? 'scale-105 opacity-100' : 'scale-100 opacity-0 pointer-events-none'}`} style={popupStyle} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
        {isHovered && <LazyAnimeHoverPopup anime={{...anime, genre: genreArray}} onAnimeClick={onAnimeClick} isFavorited={isFavorited} isWatchlisted={isWatchlisted} onToggleFavorite={onToggleFavorite} onToggleWatchlist={onToggleWatchlist} />}
      </div>
    </div>
  );
};

export { AnimeCard };
