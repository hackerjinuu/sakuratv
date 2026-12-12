'use client';
// Moved verbatim from app/my-profile/page.js.
import { X, Star, Play } from 'lucide-react';
import { CustomImage } from './CustomImage';
import { formatScore } from '@/lib/utils';

const AnimeCard = ({ anime, onRemove, onPlay }) => {
  return (
    <div className="group relative bg-[#18181B] rounded-lg overflow-hidden border border-transparent hover:border-gray-700 transition-all duration-300">
      <div className="aspect-[2/3] relative poster-skeleton">
        <CustomImage
          src={anime.image_url}
          alt={anime.title_english || anime.title || 'Anime cover'}
          width={400}
          height={600}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
         <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <button 
                onClick={() => onPlay && onPlay(anime)}
                className="p-3 bg-[#E50914]/80 backdrop-blur-sm rounded-full text-white transform scale-75 group-hover:scale-100 transition-transform">
                <Play className="w-6 h-6" />
            </button>
        </div>
      </div>
      <div className="p-3">
        <h3 className="font-semibold text-white truncate group-hover:text-[#E50914] transition-colors">{anime.title_english || anime.title}</h3>
        <div className="flex justify-between items-center gap-2 text-xs text-gray-400 mt-1">
          <span>{anime.type}</span>
          <div className="flex items-center gap-1 shrink-0">
              <Star className="w-3 h-3 text-yellow-500" />
              <span>{formatScore(anime.score)}</span>
            </div>
        </div>
      </div>
      {onRemove && (
        <button 
          onClick={() => onRemove(anime._id)}
          className="absolute top-2 right-2 p-1.5 bg-black/60 backdrop-blur-sm rounded-full text-gray-300 hover:bg-[#E50914] hover:text-white transition-all opacity-0 group-hover:opacity-100 transform scale-75 group-hover:scale-100"
          aria-label={`Remove ${anime.title_english}`}
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export { AnimeCard };
