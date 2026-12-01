'use client';
// Moved verbatim from app/page.js.
import dynamic from 'next/dynamic';
import { AnimeHoverPopup } from './AnimeHoverPopup';
import { Skeleton } from './Skeleton';

const LazyAnimeHoverPopup = dynamic(() => Promise.resolve(AnimeHoverPopup), {
  loading: () => (
    <div className="w-full min-h-60 rounded-xl bg-[#1c1c1f] border border-gray-700 shadow-2xl p-4 flex flex-col">
      <Skeleton className="h-5 w-3/4 mb-3" />
      <Skeleton className="h-4 w-1/2 mb-4" />
      <Skeleton className="h-12 w-full mb-4" />
      <Skeleton className="h-4 w-1/4 mb-4" />
      <div className="flex gap-2 mt-auto">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-10" />
      </div>
    </div>
  ),
  ssr: false,
});

export { LazyAnimeHoverPopup };
