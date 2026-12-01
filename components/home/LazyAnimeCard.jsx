'use client';
// Moved verbatim from app/page.js.
import { useState, useEffect, useRef } from 'react';
import { AnimeCard } from './AnimeCard';
import { SkeletonCard } from './SkeletonCard';

const LazyAnimeCard = ({ anime, onAnimeClick, isWatchlisted, isFavorited, onToggleWatchlist, onToggleFavorite }) => {
  const [isVisible, setIsVisible] = useState(false);
  const placeholderRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            obs.unobserve(entry.target);
          }
        });
      },
      {
        // --- PERFORMANCE: Increased rootMargin for smoother pre-loading ---
        rootMargin: '0px 0px 400px 0px',
      }
    );

    const currentRef = placeholderRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, []);

  return isVisible ? (
    <AnimeCard
      anime={anime}
      onAnimeClick={onAnimeClick}
      isWatchlisted={isWatchlisted}
      isFavorited={isFavorited}
      onToggleWatchlist={onToggleWatchlist}
      onToggleFavorite={onToggleFavorite}
       />
  ) : (
    <div ref={placeholderRef}>
      <SkeletonCard />
    </div>
  );
};

export { LazyAnimeCard };
