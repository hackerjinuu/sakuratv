'use client';
// Moved verbatim from app/watch/page.js.
import React from 'react';
import { AnimeCard } from './AnimeCard';

const RecommendedSection = React.memo(({ recommendedAnime, watchlist, favorites, onToggleWatchlist, onToggleFavorite, onAnimeClick }) => {
    return (
        <div className="mt-8">
          <h2 className="text-2xl font-bold mb-4 text-white">Recommended for you</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {recommendedAnime.map((anime) => (<AnimeCard key={anime._id} anime={anime} onAnimeClick={onAnimeClick} isWatchlisted={watchlist.has(anime._id)} isFavorited={favorites.has(anime._id)} onToggleWatchlist={onToggleWatchlist} onToggleFavorite={onToggleFavorite} />))}
          </div>
        </div>
    );
});
RecommendedSection.displayName = 'RecommendedSection';

export { RecommendedSection };
