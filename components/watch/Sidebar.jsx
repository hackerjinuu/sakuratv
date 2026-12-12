'use client';
// Moved verbatim from app/watch/page.js.
import React, { useState } from 'react';
import Image from 'next/image';
import { Star, Bookmark, Heart, MoreHorizontal } from 'lucide-react';
import { VotingSection } from './VotingSection';
import { formatScore } from '@/lib/utils';

const Sidebar = React.memo(({ animeDetails, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite, onAnimeClick, onAuthRequired }) => {
    const [isExpanded, setIsExpanded] = useState(false);
  
    return (
      <aside className="flex flex-col gap-y-6">
          <div className="order-1 lg:order-2">
            <VotingSection animeDetails={animeDetails} onAuthRequired={onAuthRequired} />
          </div>
          
          <div className="bg-[#18181B] border border-gray-800 rounded-lg p-4 order-2 lg:order-1">
              <h3 className="text-lg font-semibold mb-4 text-white">Related Anime</h3>
              <div className="space-y-2">
                  {animeDetails.relatedByGenre?.length > 0 ? (
                    animeDetails.relatedByGenre.slice(0, 7).map((anime) => (
                      <div key={anime._id} onClick={() => onAnimeClick(anime)} className="flex items-center gap-3 group hover:bg-gray-700/50 p-1.5 rounded-lg transition-colors cursor-pointer">
                        <div className="w-12 h-16 bg-gray-700 rounded flex-shrink-0 relative overflow-hidden">
                          <Image src={anime.image_url} alt={anime.title_english || anime.title} fill style={{objectFit: 'cover'}} sizes="48px" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-medium text-white line-clamp-2 group-hover:text-[#E50914] transition-colors">{anime.title_english || anime.title}</h4>
                          <div className="flex items-center gap-2 text-xs text-gray-400 mt-1">{anime.type && <span>{anime.type}</span>}{anime.episodes && <><span>•</span><span>{anime.episodes} EP</span></>}</div>
                        </div>
                      </div>
                    ))
                  ) : <p className="text-gray-400 text-sm p-2">No related anime found.</p>}
              </div>
          </div>
  
          {/* --- Anime Details Section --- */}
          <div className="bg-[#18181B] border border-gray-800 rounded-lg p-4 text-white order-3">
              <div className="mx-auto h-[463px] w-full flex-shrink-0">
                  <div className="aspect-[2/3] relative rounded-xl overflow-hidden shadow-lg shadow-black/30 poster-skeleton">
                      <Image src={animeDetails.image_url} alt="Anime Poster" className="object-cover" fill sizes="(max-width: 1024px) 100vw, 240px" priority />
                  </div>
              </div>
              <div className="flex-1 mt-4">
                  <p className="text-sm translate-y-3 text-red-400 font-semibold mb-1 capitalize">{animeDetails.type} • {animeDetails.aired_from_year}</p>
                  <h1 className="text-2xl font-bold mb-3">{animeDetails.title_english || animeDetails.title}</h1>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-4 text-sm text-gray-300">
                      {animeDetails.score && (
                          <div className="flex items-center gap-1.5 font-semibold text-yellow-400">
                          <Star className="w-5 h-5 fill-current" /><span>{formatScore(animeDetails.score)}</span>
                          </div>
                      )}
                      {animeDetails.rating && <span className="bg-gray-700/80 px-2.5 py-1 rounded-full">{animeDetails.rating}</span>}
                      <span className="bg-gray-700/80 px-2.5 py-1 rounded-full">{animeDetails.episodes_list?.length || '?'} EP</span>
                      <span className="bg-gray-700/80 px-2.5 py-1 rounded-full">{animeDetails.duration || '24m'}</span>
                  </div>
                  <p className={`text-sm text-gray-300 transition-all duration-300 ${!isExpanded ? 'line-clamp-3' : ''}`}>
                  {animeDetails.background || animeDetails.synopsis || 'No synopsis available.'}
                  </p>
                  <button onClick={() => setIsExpanded(!isExpanded)} className="text-sm text-blue-400 hover:underline mt-1">{isExpanded ? 'Show less' : 'Show more'}</button>
                  
                  <div className="flex items-center flex-wrap gap-3 mt-6">
                      <button onClick={onToggleWatchlist} className={`flex-1 sm:flex-none px-4 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors border text-sm ${isWatchlisted ? 'bg-red-600/30 text-red-400 border-red-500/50' : 'bg-gray-800/80 hover:bg-gray-700/80 text-white border-gray-600'}`}>
                          <Bookmark className={`w-5 h-5 transition-all ${isWatchlisted ? 'fill-current' : ''}`} /><span>{isWatchlisted ? 'In Watchlist' : 'Add to Watchlist'}</span>
                      </button>
                      <button onClick={onToggleFavorite} className={`p-2.5 rounded-lg font-medium flex items-center gap-2 transition-colors border ${isFavorited ? 'bg-red-600/30 text-red-400 border-red-500/50' : 'bg-gray-800/80 hover:bg-gray-700/80 text-white border-gray-600'}`} aria-label={isFavorited ? "Remove from favorites" : "Add to favorites"}>
                          <Heart className={`w-5 h-5 transition-all ${isFavorited ? 'fill-current' : ''}`} />
                      </button>
                      <button className="bg-gray-800/80 hover:bg-gray-700/80 text-white p-2.5 rounded-lg border border-gray-600"><MoreHorizontal size={20}/></button>
                  </div>
              </div>
          </div>
  
      </aside>
    );
  });
Sidebar.displayName = 'Sidebar';

export { Sidebar };
