import React, { useState, useRef, useEffect, Suspense } from 'react';
import { Play, Star, Bookmark, Heart } from 'lucide-react';

// A simple SVG star icon component
const StarIcon = ({ className, filled = true }) => (
  <svg className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 20 20">
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
  </svg>
);

// Skeleton loader for the hover popup
const Skeleton = ({ className }) => (
    <div className={`animate-pulse rounded-md bg-gray-700/50 ${className}`} />
);

// The popup that appears when hovering over the card on desktop
const AnimeHoverPopup = ({ anime, onAnimeClick, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
    if (!anime) return null;

    const synopsis = anime.background || 'No synopsis available.';

    return (
        <div className="w-full min-h-60 rounded-xl bg-[#1c1c1f] border border-gray-700 shadow-2xl p-4 text-white flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div>
                <h3 className="font-bold text-lg line-clamp-2 mb-2">{anime.title_english || anime.title}</h3>

                <div className="flex items-center gap-2 text-xs text-gray-400 mb-3 flex-wrap">
                    {anime.score && (
                        <div className="flex items-center gap-1 text-yellow-400 font-semibold">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            <span>{anime.score}</span>
                        </div>
                    )}
                    {anime.score && <span className="text-gray-600">•</span>}
                    <span>{anime.type}</span>
                    <span className="text-gray-600">•</span>
                    <span>{anime.episodes || '?'} Ep</span>
                    {anime.status && <><span className="text-gray-600">•</span><span className="capitalize">{anime.status.replace(/_/g, ' ')}</span></>}
                </div>

                <p className="text-sm text-gray-300 line-clamp-4 mb-4">
                    {synopsis}
                </p>

                {Array.isArray(anime.genre) && anime.genre.length > 0 && (
                     <div className="flex flex-wrap gap-1.5 mb-4">
                        {anime.genre.slice(0, 3).map(g => (
                            <span key={g} className="text-xs bg-gray-700/50 px-2 py-1 rounded-full">{g}</span>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex items-center gap-2 mt-auto">
                <button
                    onClick={() => onAnimeClick(anime)}
                    className="flex-1 bg-[#E50914] hover:bg-red-700 text-white px-4 py-2 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors text-sm"
                >
                    <Play className="w-4 h-4" />
                    Watch Now
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); onToggleWatchlist(anime._id); }}
                  className={`p-2 rounded-lg transition-colors ${isWatchlisted ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`}
                  title={isWatchlisted ? "In Watchlist" : "Add to Watchlist"}
                  aria-pressed={isWatchlisted}
                >
                    <Bookmark className={`w-5 h-5 ${isWatchlisted ? 'fill-current' : ''}`} />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); onToggleFavorite(anime._id); }}
                  className={`p-2 rounded-lg transition-colors ${isFavorited ? 'bg-red-600/30 text-red-400' : 'bg-gray-800/80 hover:bg-gray-700/80'} border border-gray-600`}
                  title={isFavorited ? "Favorited" : "Add to Favorites"}
                  aria-pressed={isFavorited}
                >
                    <Heart className={`w-5 h-5 ${isFavorited ? 'fill-current' : ''}`} />
                </button>
            </div>
        </div>
    );
};


// The main AnimeCard component
const AnimeCard = ({ anime, onAnimeClick, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [popupStyle, setPopupStyle] = useState({});

  const showTimeoutRef = useRef(null);
  const hideTimeoutRef = useRef(null);
  const cardRef = useRef(null);

  const {
    image_url,
    title,
    title_english,
    type,
    episodes,
    score,
    aired_from_year,
    genre,
    status
  } = anime;

  const handleImageError = () => {
    setImageError(true);
  };

  const handleMouseEnter = () => {
    if (window.innerWidth < 1024) return;

    clearTimeout(hideTimeoutRef.current);

    showTimeoutRef.current = setTimeout(() => {
        if (cardRef.current) {
            const rect = cardRef.current.getBoundingClientRect();
            const popupWidth = 288;
            const popupMargin = 16;
            const spaceRight = window.innerWidth - rect.right;

            const style = { top: '-2rem', transformOrigin: 'left center' };

            if (spaceRight > popupWidth + popupMargin) {
                style.left = `calc(100% + ${popupMargin}px)`;
            } else {
                style.right = `calc(100% + ${popupMargin}px)`;
                style.transformOrigin = 'right center';
            }

            setPopupStyle(style);
        }
        setIsHovered(true);
    }, 300);
  };

  const handleMouseLeave = () => {
    clearTimeout(showTimeoutRef.current);

    hideTimeoutRef.current = setTimeout(() => {
        setIsHovered(false);
    }, 200);
  };

  return (
    <div
        className="relative"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
    >
      <div ref={cardRef} className="group bg-[#18181B] rounded-xl overflow-hidden border border-gray-700/30 hover:border-gray-600/50 transition-all duration-300 hover:shadow-xl hover:shadow-black/20 transform hover:-translate-y-1 h-full flex flex-col">
        <div className="aspect-[2/3] relative overflow-hidden poster-skeleton">
          <img
            src={imageError ? 'https://placehold.co/400x600/1a1a1a/666666?text=No+Image' : image_url}
            alt={title_english || title || 'Anime cover image'}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            onError={handleImageError}
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
            <button
              onClick={(e) => { e.stopPropagation(); onAnimeClick(anime); }}
              className="bg-[#E50914]/90 backdrop-blur-sm hover:bg-[#E50914] text-white p-4 rounded-full transition-all duration-300 transform scale-0 group-hover:scale-100"
              aria-label={`Watch ${title_english || title}`}
            >
              <Play className="w-6 h-6" />
            </button>
          </div>
          {status && (
            <div className="absolute top-3 left-3">
              <span className={`px-2 py-1 text-xs font-medium rounded-full backdrop-blur-sm ${
                status.toLowerCase().includes('airing')
                  ? 'bg-green-600/90 text-white'
                  : status.toLowerCase().includes('finished')
                  ? 'bg-blue-600/90 text-white'
                  : 'bg-gray-600/90 text-white'
              }`}>
                {status}
              </span>
            </div>
          )}
          <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <span className="bg-black/80 backdrop-blur-sm text-white px-2 py-1 rounded-full text-xs font-medium">
              {episodes || '?'} EP
            </span>
          </div>
        </div>

        <div className="p-4 flex flex-col flex-1">
          <div className='flex-grow'>
            <h3 className="font-bold text-white text-lg leading-tight mb-2 line-clamp-2 group-hover:text-[#E50914] transition-colors">
              {title_english || title || 'Unknown Title'}
            </h3>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <span className="px-2 py-1 bg-gray-700/50 rounded text-xs">{type || 'Unknown'}</span>
                <span>{aired_from_year || 'N/A'}</span>
              </div>
              {score && (
                <div className="flex items-center gap-1">
                  <StarIcon className="w-4 h-4 text-yellow-500" />
                  <span className="text-yellow-500 font-semibold text-sm">{score}</span>
                </div>
              )}
            </div>
          </div>
          {Array.isArray(genre) && genre.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {genre.slice(0, 3).map((g, idx) => (
                <span key={idx} className="px-2 py-1 bg-gray-700/30 text-gray-300 text-xs rounded truncate">
                  {g}
                </span>
              ))}
              {genre.length > 3 && (
                <span className="px-2 py-1 bg-gray-700/30 text-gray-400 text-xs rounded">
                  +{genre.length - 3}
                </span>
              )}
            </div>
          )}
        </div>
        <div
          className="absolute inset-0 cursor-pointer"
          onClick={() => onAnimeClick(anime)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              onAnimeClick(anime);
            }
          }}
          aria-label={`View details for ${title_english || title}`}
        />
      </div>

      <div
        className={`absolute w-72 z-50 transition-all duration-200 ease-out hidden lg:block ${isHovered ? 'scale-105 opacity-100' : 'scale-100 opacity-0 pointer-events-none'}`}
        style={popupStyle}
      >
        {isHovered && <AnimeHoverPopup
          anime={anime}
          onAnimeClick={onAnimeClick}
          isWatchlisted={isWatchlisted}
          isFavorited={isFavorited}
          onToggleWatchlist={onToggleWatchlist}
          onToggleFavorite={onToggleFavorite}
          />}
      </div>
    </div>
  );
};

// Main App component to demonstrate the AnimeCard
export default function App() {
    // Mock data for a single anime
    const mockAnime = {
        _id: '1',
        image_url: 'https://cdn.myanimelist.net/images/anime/1223/122344.jpg',
        title: 'Jujutsu Kaisen',
        title_english: 'Jujutsu Kaisen',
        type: 'TV',
        episodes: 24,
        score: 8.6,
        aired_from_year: 2020,
        genre: ['Action', 'Supernatural', 'School', 'Shounen', 'Fantasy', 'Demons'],
        status: 'Finished Airing',
        background: 'Yuji Itadori, a kind-hearted teenager, joins his school\'s Occult Club for fun, but discovers that its members are actual sorcerers who can manipulate the energy between beings for their own use.'
    };

    const [watchlist, setWatchlist] = useState(new Set());
    const [favorites, setFavorites] = useState(new Set());

    const handleToggleWatchlist = (animeId) => {
        setWatchlist(prev => {
            const newWatchlist = new Set(prev);
            if (newWatchlist.has(animeId)) {
                newWatchlist.delete(animeId);
                console.log(`Removed ${animeId} from watchlist`);
            } else {
                newWatchlist.add(animeId);
                console.log(`Added ${animeId} to watchlist`);
            }
            return newWatchlist;
        });
    };

    const handleToggleFavorite = (animeId) => {
        setFavorites(prev => {
            const newFavorites = new Set(prev);
            if (newFavorites.has(animeId)) {
                newFavorites.delete(animeId);
                console.log(`Removed ${animeId} from favorites`);
            } else {
                newFavorites.add(animeId);
                console.log(`Added ${animeId} to favorites`);
            }
            return newFavorites;
        });
    };

    const handleAnimeClick = (anime) => {
        alert(`Navigating to details for: ${anime.title_english}`);
    };

    return (
        <div className="bg-[#0B0B0B] min-h-screen p-4 sm:p-8 flex items-start justify-center font-sans">
             <style>{`
                body {
                    font-family: 'Inter', sans-serif;
                }
                .line-clamp-1 { display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
                .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
                .line-clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
                .line-clamp-4 { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
             `}</style>
            <div className="w-full max-w-[16rem] sm:max-w-xs">
                 <h1 className="text-2xl font-bold text-white text-center mb-6">Anime Card Demo</h1>
                <AnimeCard
                    anime={mockAnime}
                    onAnimeClick={handleAnimeClick}
                    isWatchlisted={watchlist.has(mockAnime._id)}
                    isFavorited={favorites.has(mockAnime._id)}
                    onToggleWatchlist={handleToggleWatchlist}
                    onToggleFavorite={handleToggleFavorite}
                />
            </div>
        </div>
    );
}
